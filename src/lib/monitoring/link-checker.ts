/**
 * Smart Link Checker
 *
 * Drop-in replacement for the naive checkLink() with:
 *  - 10 rotating real browser User-Agents
 *  - Realistic browser headers + Referer
 *  - 3-attempt retry strategy
 *  - 429 / Retry-After handling
 *  - Bot-block detection (Cloudflare, captcha, etc.)
 *  - Known platform whitelist (LinkedIn, Instagram, etc.) → unverified
 *  - Shopify-specific handling
 *  - Soft 404 detection
 *  - Domain-level concurrency limits (max 2 inflight per domain)
 *  - Random inter-request delays
 */

import axios from 'axios'
import type { LinkInfo, LinkCheckResult } from './index'

// ── User-Agent pool ───────────────────────────────────────────────────────────

const USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 Edg/121.0.0.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:122.0) Gecko/20100101 Firefox/122.0',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:123.0) Gecko/20100101 Firefox/123.0',
]

function randomUA(exclude?: string): string {
    const pool = exclude ? USER_AGENTS.filter(ua => ua !== exclude) : USER_AGENTS
    return pool[Math.floor(Math.random() * pool.length)]
}

// ── Known bot-blocking platforms ──────────────────────────────────────────────

const BOT_BLOCKING_DOMAINS = new Set([
    'facebook.com', 'www.facebook.com',
    'instagram.com', 'www.instagram.com',
    'linkedin.com', 'www.linkedin.com',
    'twitter.com', 'www.twitter.com', 'x.com', 'www.x.com',
    'tiktok.com', 'www.tiktok.com',
    'pinterest.com', 'www.pinterest.com',
    'youtube.com', 'www.youtube.com',
    'amazon.com', 'www.amazon.com',
    'cloudflare.com', 'www.cloudflare.com',
    'apple.com', 'www.apple.com',
    'google.com', 'www.google.com',
])

function isBotBlockingDomain(url: string): boolean {
    try {
        const host = new URL(url).hostname.toLowerCase()
        return BOT_BLOCKING_DOMAINS.has(host)
    } catch { return false }
}

function isShopify(url: string | undefined, siteType?: string): boolean {
    if (!url) return false
    if (siteType === 'shopify') return true
    return url.includes('.myshopify.com')
}

// ── Bot-block signal detection ────────────────────────────────────────────────

const BOT_BODY_SIGNALS = [
    'access denied', 'cloudflare', 'please verify you are human',
    'captcha', 'bot detection', 'ddos protection', 'ray id',
    'checking your browser', 'just a moment', 'enable javascript and cookies',
    'you have been blocked', 'pardon our interruption',
]

function detectBotBlock(body: string, headers: Record<string, string>): string | null {
    const lbody = (body || '').toLowerCase().slice(0, 4000)
    const lheaders = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)]))

    // Header signals
    if (lheaders['cf-ray']) return 'Cloudflare'
    if (lheaders['x-amz-cf-id']) return 'AWS CloudFront'

    // Body signals
    for (const signal of BOT_BODY_SIGNALS) {
        if (lbody.includes(signal)) {
            if (lbody.includes('cloudflare')) return 'Cloudflare'
            if (lbody.includes('captcha')) return 'CAPTCHA wall'
            return 'Bot protection'
        }
    }
    return null
}

// ── Soft 404 detection ────────────────────────────────────────────────────────

const SOFT_404_TITLE_PHRASES = [
    'page not found', '404', 'not found', "doesn't exist", 'does not exist',
    'no longer available', 'moved permanently', 'oops', "sorry, we couldn't find",
    'page unavailable', 'nothing here', 'content not found',
]

const SOFT_404_HEADING_PHRASES = [
    'page not found', '404 error', "this page doesn't exist",
    "we can't find that page", 'nothing here', "this page doesn't exist",
    "we couldn't find the page",
]

function detectSoft404(body: string, requestedUrl: string, finalUrl: string): boolean {
    const b = (body || '').toLowerCase()

    // 1. Body too short → probably error page
    if (body.length < 500) return true

    // 2. Check <title>
    const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    if (titleMatch) {
        const title = titleMatch[1].toLowerCase()
        if (SOFT_404_TITLE_PHRASES.some(p => title.includes(p))) return true
    }

    // 3. Check h1/h2
    const headingPattern = /<h[12][^>]*>([\s\S]*?)<\/h[12]>/gi
    let hMatch
    while ((hMatch = headingPattern.exec(body)) !== null) {
        const text = hMatch[1].replace(/<[^>]+>/g, '').toLowerCase()
        if (SOFT_404_HEADING_PHRASES.some(p => text.includes(p))) return true
    }

    // 4. Final URL redirect to home (different domain OR path = '/')
    try {
        const reqHost = new URL(requestedUrl).hostname
        const finalHost = new URL(finalUrl).hostname
        const finalPath = new URL(finalUrl).pathname
        if (reqHost !== finalHost) return true  // off-domain redirect = soft 404
        if (finalPath === '/' && requestedUrl !== finalUrl) {
            // Redirected to homepage — check if title suggests it's a home page redirect
            if (b.includes('home') || b.includes('welcome')) return true
        }
    } catch { /* ignore */ }

    return false
}

// ── Domain concurrency limiter ────────────────────────────────────────────────

const domainInflight = new Map<string, number>()
const MAX_PER_DOMAIN = 2

async function waitForDomainSlot(domain: string): Promise<void> {
    while ((domainInflight.get(domain) ?? 0) >= MAX_PER_DOMAIN) {
        await sleep(100)
    }
    domainInflight.set(domain, (domainInflight.get(domain) ?? 0) + 1)
}

function releaseDomainSlot(domain: string): void {
    const cur = domainInflight.get(domain) ?? 1
    if (cur <= 1) domainInflight.delete(domain)
    else domainInflight.set(domain, cur - 1)
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
}

function randomDelay(min: number, max: number): Promise<void> {
    return sleep(Math.floor(Math.random() * (max - min + 1)) + min)
}

function getRetryAfterMs(headers: Record<string, string>): number {
    const ra = headers['retry-after']
    if (!ra) return 10_000
    const secs = parseInt(ra, 10)
    if (!isNaN(secs)) return Math.min(secs * 1000, 30_000)
    const date = Date.parse(ra)
    if (!isNaN(date)) return Math.min(Math.max(date - Date.now(), 0), 30_000)
    return 10_000
}

function browserHeaders(ua: string, referer?: string): Record<string, string> {
    return {
        'User-Agent': ua,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Cache-Control': 'max-age=0',
        ...(referer ? { 'Referer': referer } : {}),
    }
}

function makeReferer(url: string): string {
    try {
        const u = new URL(url)
        return `${u.protocol}//${u.hostname}/`
    } catch { return '' }
}

// Statuses that are DEFINITIVELY broken — never retry
const DEFINITIVE_BROKEN = new Set([404, 410])
// Statuses that mean the link EXISTS but access is restricted
const DEFINITELY_EXISTS = new Set([401, 405, 406])

// ── Main Exported Function ────────────────────────────────────────────────────

export async function checkLinkSmart(
    link: LinkInfo,
    referer?: string
): Promise<LinkCheckResult> {
    const url = link.url
    const ref = referer || makeReferer(url)

    let domain = ''
    try { domain = new URL(url).hostname.toLowerCase() } catch {
        return { ...link, isValid: false, statusCode: null, errorType: 'invalid_url', errorMessage: 'Invalid URL' }
    }

    // ── Known bot-blocking platform → unverified immediately on 4xx ──
    const knownBocker = isBotBlockingDomain(url)
    const isShopifySite = isShopify(url)

    // Wait for domain concurrency slot + random delay
    await waitForDomainSlot(domain)
    try {
        // Random delay: same-domain links wait longer to avoid rate limiting
        // (minimal for first check; the crawl loop spaces them already)
        await randomDelay(200, 800)

        return await _attemptCheck(link, url, ref, domain, knownBocker, isShopifySite)
    } finally {
        releaseDomainSlot(domain)
    }
}

async function _attemptCheck(
    link: LinkInfo,
    url: string,
    referer: string,
    domain: string,
    knownBlocker: boolean,
    shopify: boolean,
): Promise<LinkCheckResult> {

    const ua1 = randomUA()
    const ua2 = randomUA(ua1)
    const ua3 = randomUA(ua2)

    // ── ATTEMPT 1: HEAD, UA1 ─────────────────────────────────────────────────
    let attempt1Status: number | null = null
    let attempt1Headers: Record<string, string> = {}
    let headFailed = false

    try {
        const res = await axios.head(url, {
            timeout: 10_000,
            validateStatus: () => true,
            headers: browserHeaders(ua1, referer),
            maxRedirects: 5,
        })
        attempt1Status = res.status
        attempt1Headers = Object.fromEntries(
            Object.entries(res.headers as Record<string, any>).map(([k, v]) => [k.toLowerCase(), String(v)])
        )

        if (DEFINITIVE_BROKEN.has(attempt1Status)) {
            return broken(link, attempt1Status, String(attempt1Status))
        }
        if (DEFINITELY_EXISTS.has(attempt1Status)) {
            return working(link, attempt1Status)
        }
        if (attempt1Status >= 200 && attempt1Status < 300) {
            // Success on HEAD — but HEAD can't do soft-404 check. Return working.
            return working(link, attempt1Status)
        }
        if (attempt1Status >= 300 && attempt1Status < 400) {
            return working(link, attempt1Status) // redirect = working
        }
        // 405 = HEAD not allowed → fall through to GET
        if (attempt1Status === 405) headFailed = true
    } catch {
        headFailed = true
    }

    // ── ATTEMPT 2: GET, UA2, with Referer ────────────────────────────────────
    // Triggered by: 429, 403, 5xx, timeout, HEAD-not-allowed
    const needsAttempt2 = headFailed || (attempt1Status !== null && (
        attempt1Status === 429 ||
        attempt1Status === 403 ||
        attempt1Status >= 500
    ))

    if (needsAttempt2) {
        // Respect Retry-After for 429
        if (attempt1Status === 429) {
            const waitMs = getRetryAfterMs(attempt1Headers)
            await sleep(waitMs)
        }
        // Shopify: extra delay before retry
        if (shopify) await randomDelay(3000, 5000)

        try {
            const res = await axios.get(url, {
                timeout: 12_000,
                validateStatus: () => true,
                headers: browserHeaders(ua2, referer),
                maxRedirects: 5,
                maxContentLength: 200 * 1024, // 200KB — enough for soft-404 check
                responseType: 'text',
            })
            const status2 = res.status
            const body2 = typeof res.data === 'string' ? res.data : ''
            const headers2 = Object.fromEntries(
                Object.entries(res.headers as Record<string, any>).map(([k, v]) => [k.toLowerCase(), String(v)])
            )
            const finalUrl2 = (res.request?.res?.responseUrl as string) || url

            if (DEFINITIVE_BROKEN.has(status2)) {
                return broken(link, status2, String(status2))
            }
            if (DEFINITELY_EXISTS.has(status2)) {
                return working(link, status2)
            }
            if (status2 >= 200 && status2 < 300) {
                // Check soft 404
                if (detectSoft404(body2, url, finalUrl2)) {
                    return {
                        ...link, isValid: false, statusCode: status2,
                        errorType: 'soft_404', errorMessage: 'Page appears to be a soft 404 (returns 200 but is an error page)',
                    }
                }
                return working(link, status2)
            }
            if (status2 >= 300 && status2 < 400) return working(link, status2)

            // 403 on attempt 2 — check for bot signals
            if (status2 === 403 || status2 === 429) {
                const botSignal = detectBotBlock(body2, headers2)
                if (botSignal || knownBlocker) {
                    return unverified(link, status2, botSignal || 'Bot protection')
                }
                // Not a known blocker and no bot signals — go to attempt 3
            }

            // 5xx on attempt 2 — go to attempt 3
        } catch {
            // Attempt 2 network failure — go to attempt 3
        }
    }

    // ── ATTEMPT 3: GET after 8s delay, UA3 ───────────────────────────────────
    await sleep(shopify ? 15_000 : 8_000)

    try {
        const res = await axios.get(url, {
            timeout: 15_000,
            validateStatus: () => true,
            headers: browserHeaders(ua3, referer),
            maxRedirects: 5,
            maxContentLength: 200 * 1024,
            responseType: 'text',
        })
        const status3 = res.status
        const body3 = typeof res.data === 'string' ? res.data : ''
        const headers3 = Object.fromEntries(
            Object.entries(res.headers as Record<string, any>).map(([k, v]) => [k.toLowerCase(), String(v)])
        )
        const finalUrl3 = (res.request?.res?.responseUrl as string) || url

        if (DEFINITIVE_BROKEN.has(status3)) {
            return broken(link, status3, String(status3))
        }
        if (DEFINITELY_EXISTS.has(status3)) return working(link, status3)
        if (status3 >= 200 && status3 < 300) {
            if (detectSoft404(body3, url, finalUrl3)) {
                return {
                    ...link, isValid: false, statusCode: status3,
                    errorType: 'soft_404', errorMessage: 'Page appears to be a soft 404',
                }
            }
            return working(link, status3)
        }
        if (status3 >= 300 && status3 < 400) return working(link, status3)

        // 429/403 after 3 attempts → unverified
        if (status3 === 429 || status3 === 403) {
            const botSignal = detectBotBlock(body3, headers3)
            const reason = botSignal || (knownBlocker ? 'Major platform — likely working' : 'Rate limited or bot blocked')
            return unverified(link, status3, reason)
        }

        // 5xx after 3 attempts → unverified (server error, may be temporary)
        if (status3 >= 500) {
            return {
                ...link, isValid: false, statusCode: status3,
                errorType: '500', errorMessage: `Server error (HTTP ${status3})`,
            }
        }

    } catch (err: any) {
        // All attempts exhausted — classify network error
        const code = err?.code
        if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
            return { ...link, isValid: false, statusCode: null, errorType: 'timeout', errorMessage: 'Request timed out after 3 attempts' }
        }
        if (code === 'ENOTFOUND') {
            return { ...link, isValid: false, statusCode: null, errorType: 'dns', errorMessage: 'DNS resolution failed' }
        }
        if (code === 'ECONNREFUSED') {
            return { ...link, isValid: false, statusCode: null, errorType: 'conn_refused', errorMessage: 'Connection refused' }
        }
        return { ...link, isValid: false, statusCode: null, errorType: 'unverified', errorMessage: 'Could not verify — all attempts failed' }
    }

    // Fallback unverified
    return unverified(link, attempt1Status, 'Could not verify after 3 attempts')
}

// ── Result constructors ───────────────────────────────────────────────────────

function working(link: LinkInfo, status: number): LinkCheckResult {
    return { ...link, isValid: true, statusCode: status, errorType: null, errorMessage: null }
}

function broken(link: LinkInfo, status: number, errorType: string): LinkCheckResult {
    return {
        ...link, isValid: false, statusCode: status,
        errorType, errorMessage: `HTTP ${status}`,
    }
}

function unverified(link: LinkInfo, status: number | null, reason: string): LinkCheckResult {
    return {
        ...link,
        // isValid: TRUE — unverified links do NOT count as broken
        isValid: true,
        statusCode: status,
        errorType: 'unverified',
        errorMessage: `Unverified — ${reason}`,
    }
}
