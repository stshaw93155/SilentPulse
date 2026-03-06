import axios from 'axios'
import * as cheerio from 'cheerio'
import { checkSsrfSafety } from '@/lib/security/ssrf-guard'

interface LinkCheckResult {
    url: string
    statusCode: number
    isWorking: boolean
    errorType: string | null
    errorMessage: string | null
    responseTime: number
    sourceUrl?: string
}

interface CrawlOptions {
    websiteId: string
    maxLinks?: number
    concurrency?: number
    onLinkDiscovered?: (url: string, totalFound: number) => void
    onLinkChecked?: (result: LinkCheckResult) => void
    onProgress?: (stats: ProgressStats) => void
}

interface ProgressStats {
    totalFound: number
    totalChecked: number
    workingLinks: number
    brokenLinks: number
    progress: number // 0-100
}

/**
 * Crawl website and check all links with real-time progress
 */
export async function crawlAndCheckLinks(
    baseUrl: string,
    options: CrawlOptions
): Promise<ProgressStats> {
    const {
        websiteId,
        maxLinks = 1000,
        concurrency = 50,
        onLinkDiscovered,
        onLinkChecked,
        onProgress
    } = options

    // SSRF guard: validate base URL before starting crawl
    const baseSsrf = await checkSsrfSafety(baseUrl)
    if (!baseSsrf.safe) {
        console.warn(`[CRAWLER] SSRF blocked for baseUrl: ${baseUrl} — ${baseSsrf.reason}`)
        throw new Error(`SSRF_BLOCKED: ${baseSsrf.reason}`)
    }

    const discovered = new Set<string>([baseUrl])
    const toCheck: string[] = [baseUrl]
    const checked = new Set<string>()

    let workingCount = 0
    let brokenCount = 0

    console.log(`🔍 Starting crawl for ${baseUrl}`)

    while (toCheck.length > 0 && discovered.size < maxLinks) {
        // Take batch for parallel checking
        const batch = toCheck.splice(0, concurrency)

        // Check all in batch concurrently
        const results = await Promise.allSettled(
            batch.map((url, i) => checkSingleLink(url, baseUrl, checked.size + i))
        )

        for (let i = 0; i < results.length; i++) {
            const url = batch[i]
            const result = results[i]

            if (checked.has(url)) continue
            checked.add(url)

            if (result.status === 'fulfilled') {
                const linkResult = result.value

                // Update counters
                if (linkResult.isWorking) {
                    workingCount++

                    // If successful, extract more links
                    if (linkResult.html) {
                        const newLinks = extractLinks(linkResult.html, baseUrl)
                        newLinks.forEach(link => {
                            if (!discovered.has(link) && discovered.size < maxLinks) {
                                discovered.add(link)
                                toCheck.push(link)

                                // Emit link discovered
                                if (onLinkDiscovered) {
                                    onLinkDiscovered(link, discovered.size)
                                }
                            }
                        })
                    }
                } else {
                    brokenCount++
                }

                // Emit link checked callback
                if (onLinkChecked) {
                    onLinkChecked(linkResult)
                }

                // Emit progress
                if (onProgress) {
                    const progress = Math.round((checked.size / discovered.size) * 100)
                    onProgress({
                        totalFound: discovered.size,
                        totalChecked: checked.size,
                        workingLinks: workingCount,
                        brokenLinks: brokenCount,
                        progress
                    })
                }
            }
        }

        // Small delay to avoid overwhelming the server
        await new Promise(resolve => setTimeout(resolve, 100))
    }

    console.log(`✅ Crawl complete: ${checked.size} links checked, ${brokenCount} broken`)

    return {
        totalFound: discovered.size,
        totalChecked: checked.size,
        workingLinks: workingCount,
        brokenLinks: brokenCount,
        progress: 100
    }
}

// ── Status code classification ───────────────────────────────────────────────
// Definitively broken: 404, 410 (Gone), and DNS/connection errors
const DEFINITIVE_BROKEN = new Set([404, 410])
// Ambiguous: might be bot-blocking, auth wall, or transient — needs a 2nd pass
const AMBIGUOUS_CODES = new Set([401, 403, 405, 429, 500, 502, 503, 504])

// Rotating set of realistic User-Agents so pass 2 looks like a different client
const USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
    'Mozilla/5.0 (X11; Linux x86_64; rv:124.0) Gecko/20100101 Firefox/124.0',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36 Edg/123.0.0.0',
]

// Full browser-identity headers for pass 2 (makes request look much more like a real browser)
function buildBrowserHeaders(referer: string, uaIndex: number): Record<string, string> {
    return {
        'User-Agent': USER_AGENTS[uaIndex % USER_AGENTS.length],
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referer': referer,
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'same-origin',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    }
}

// Soft-404 patterns: 200 response that's really a "not found" page
const SOFT_404_PATTERNS = [
    /\b404\b.*\bnot found\b/i,
    /page (could not be found|doesn'?t exist|was not found|is not available)/i,
    /the page you('re| are) looking for (doesn'?t|does not) exist/i,
    /sorry.*page.*not found/i,
    /oops.*page.*not found/i,
    /\bpage not found\b/i,
    /\bthis page (has been removed|no longer exists|is gone)\b/i,
    /\<title\>[^<]*404[^<]*\<\/title\>/i,
    /error 404/i,
]

function isSoft404(html: string): boolean {
    // Only check the first 8KB to keep it fast
    const sample = html.slice(0, 8192)
    return SOFT_404_PATTERNS.some(p => p.test(sample))
}

/**
 * Check a single link — 2-pass verification to eliminate false positives
 *
 * Pass 1: Standard GET with browser UA.
 *   - 2xx/3xx → working ✅
 *   - 404/410   → definitively broken ❌ (no retry needed)
 *   - 401/403/429/5xx → AMBIGUOUS → trigger pass 2
 *   - network error → AMBIGUOUS → trigger pass 2
 *   - 200 with soft-404 body → broken ❌
 *
 * Pass 2 (only for ambiguous results): 2-second delay, rotating UA, full browser headers
 *   - 2xx/3xx → false positive, mark working ✅
 *   - 401/403 on both passes → REQUIRES_AUTH (not a broken link, just protected) ✅
 *   - 429 on both passes → RATE_LIMITED (not broken, just throttled) ✅
 *   - 5xx on both passes → genuinely broken ❌
 *   - network error on both passes → genuinely broken ❌
 */
async function checkSingleLink(
    url: string,
    sourceUrl: string,
    uaIndex: number = 0
): Promise<LinkCheckResult & { html?: string }> {
    const startTime = Date.now()

    // ── Pass 1 ────────────────────────────────────────────────────────────────
    const pass1Headers = {
        'User-Agent': USER_AGENTS[uaIndex % USER_AGENTS.length],
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
    }

    let pass1Status = 0
    let pass1Html: string | undefined
    let pass1Error: any = null

    try {
        const response = await axios.get(url, {
            timeout: 15000,
            maxRedirects: 5,
            validateStatus: () => true,
            headers: pass1Headers,
        })
        pass1Status = response.status
        if (response.status >= 200 && response.status < 400 && response.headers['content-type']?.includes('text/html')) {
            pass1Html = response.data
        }
    } catch (err: any) {
        pass1Error = err
    }

    const responseTimeAfterPass1 = Date.now() - startTime

    // ── Definitively broken (no second pass needed) ───────────────────────────
    if (DEFINITIVE_BROKEN.has(pass1Status)) {
        return {
            url, statusCode: pass1Status, isWorking: false,
            errorType: getErrorType(pass1Status),
            errorMessage: getErrorMessage(pass1Status),
            responseTime: responseTimeAfterPass1, sourceUrl,
        }
    }

    // ── Clean success — also check for soft-404 ───────────────────────────────
    if (!pass1Error && pass1Status >= 200 && pass1Status < 400) {
        const soft404 = pass1Html ? isSoft404(pass1Html) : false
        return {
            url, statusCode: pass1Status,
            isWorking: !soft404,
            errorType: soft404 ? 'SOFT_404' : null,
            errorMessage: soft404 ? 'Page returned 200 but body indicates "not found"' : null,
            responseTime: responseTimeAfterPass1, sourceUrl,
            html: pass1Html,
        }
    }

    // ── Ambiguous: trigger pass 2 ─────────────────────────────────────────────
    // Small delay so rate-limited requests have a chance to clear
    await new Promise(resolve => setTimeout(resolve, 2000))

    const pass2Headers = buildBrowserHeaders(sourceUrl, uaIndex + 1)
    let pass2Status = 0
    let pass2Html: string | undefined
    let pass2Error: any = null

    try {
        const response = await axios.get(url, {
            timeout: 15000,
            maxRedirects: 5,
            validateStatus: () => true,
            headers: pass2Headers,
        })
        pass2Status = response.status
        if (response.status >= 200 && response.status < 400 && response.headers['content-type']?.includes('text/html')) {
            pass2Html = response.data
        }
    } catch (err: any) {
        pass2Error = err

        // Both passes errored — try HEAD as last resort
        try {
            const headResp = await axios.head(url, {
                timeout: 8000, maxRedirects: 5, validateStatus: () => true,
                headers: pass2Headers,
            })
            if (headResp.status >= 200 && headResp.status < 400) {
                // HEAD works → false positive, mark working
                return {
                    url, statusCode: headResp.status, isWorking: true,
                    errorType: null, errorMessage: null,
                    responseTime: Date.now() - startTime, sourceUrl,
                }
            }
            pass2Status = headResp.status
        } catch { /* all three attempts failed — truly broken */ }
    }

    const totalResponseTime = Date.now() - startTime

    // ── Evaluate pass 2 result ────────────────────────────────────────────────

    // Pass 2 succeeded
    if (!pass2Error && pass2Status >= 200 && pass2Status < 400) {
        const soft404 = pass2Html ? isSoft404(pass2Html) : false
        return {
            url, statusCode: pass2Status,
            isWorking: !soft404,
            errorType: soft404 ? 'SOFT_404' : null,
            errorMessage: soft404 ? 'Page returned 200 but body indicates "not found"' : null,
            responseTime: totalResponseTime, sourceUrl,
            html: pass2Html,
        }
    }

    // Both passes returned 401/403 → the page exists but requires auth
    if ((pass1Status === 401 || pass1Status === 403) && (pass2Status === pass1Status || pass2Error)) {
        return {
            url, statusCode: pass1Status, isWorking: true, // not broken, just protected
            errorType: 'REQUIRES_AUTH',
            errorMessage: pass1Status === 401 ? 'Page requires login' : 'Access restricted (403) — page exists but is protected',
            responseTime: totalResponseTime, sourceUrl,
        }
    }

    // Both passes returned 429 → rate-limited, not broken
    if (pass1Status === 429 && (pass2Status === 429 || pass2Error)) {
        return {
            url, statusCode: 429, isWorking: true, // not broken, just throttled
            errorType: 'RATE_LIMITED',
            errorMessage: 'Rate-limited by server — link likely works but too many requests',
            responseTime: totalResponseTime, sourceUrl,
        }
    }

    // 5xx on both passes → server error, genuinely broken
    if (pass1Status >= 500 || pass2Status >= 500) {
        const code = pass2Status >= 400 ? pass2Status : pass1Status
        return {
            url, statusCode: code, isWorking: false,
            errorType: getErrorType(code),
            errorMessage: getErrorMessage(code) + ' (confirmed on 2nd attempt)',
            responseTime: totalResponseTime, sourceUrl,
        }
    }

    // Network-level error on both passes → definitively dead
    if (pass1Error && pass2Error) {
        const error = pass2Error
        let errorType = 'NETWORK_ERROR'
        let errorMessage = error.message || 'Unknown network error'

        if (error.code === 'ENOTFOUND') { errorType = 'DNS_ERROR'; errorMessage = 'DNS lookup failed — domain does not exist' }
        else if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') { errorType = 'TIMEOUT'; errorMessage = 'Connection timed out (confirmed on 2nd attempt)' }
        else if (error.code === 'ECONNREFUSED') { errorType = 'CONN_REFUSED'; errorMessage = 'Connection refused — server not accepting connections' }
        else if (error.code === 'ECONNRESET') { errorType = 'CONN_RESET'; errorMessage = 'Connection reset by server' }
        else if (error.code === 'CERT_HAS_EXPIRED' || error.code === 'ERR_TLS_CERT_ALTNAME_INVALID') { errorType = 'SSL_ERROR'; errorMessage = 'SSL certificate expired or invalid' }

        return { url, statusCode: 0, isWorking: false, errorType, errorMessage, responseTime: totalResponseTime, sourceUrl }
    }

    // Fallback — something ambiguous happened, mark as working to avoid false positives
    return {
        url, statusCode: pass2Status || pass1Status, isWorking: true,
        errorType: 'AMBIGUOUS',
        errorMessage: 'Status ambiguous — marked as working to avoid false positive',
        responseTime: totalResponseTime, sourceUrl,
    }
}

/**
 * Extract all links from HTML
 */
function extractLinks(html: string, baseUrl: string): string[] {
    const links: string[] = []
    const $ = cheerio.load(html)

    $('a[href]').each((_, elem) => {
        const href = $(elem).attr('href')
        if (!href) return

        try {
            // Convert relative URLs to absolute
            const absoluteUrl = new URL(href, baseUrl).href

            // Only include links from same domain
            const baseHost = new URL(baseUrl).hostname
            const linkHost = new URL(absoluteUrl).hostname

            if (linkHost === baseHost) {
                // Remove hash fragments
                const cleanUrl = absoluteUrl.split('#')[0]
                if (cleanUrl && !cleanUrl.match(/\.(jpg|jpeg|png|gif|pdf|zip|mp4)$/i)) {
                    links.push(cleanUrl)
                }
            }
        } catch (e) {
            // Invalid URL, skip
        }
    })

    return [...new Set(links)] // Remove duplicates
}

/**
 * Get error type from HTTP status code
 */
function getErrorType(statusCode: number): string {
    if (statusCode === 404) return 'NOT_FOUND'
    if (statusCode === 410) return 'GONE'
    if (statusCode === 403) return 'FORBIDDEN'
    if (statusCode === 401) return 'UNAUTHORIZED'
    if (statusCode === 429) return 'RATE_LIMITED'
    if (statusCode === 500) return 'SERVER_ERROR'
    if (statusCode === 503) return 'SERVICE_UNAVAILABLE'
    if (statusCode === 502) return 'BAD_GATEWAY'
    if (statusCode === 504) return 'GATEWAY_TIMEOUT'
    if (statusCode >= 400 && statusCode < 500) return 'CLIENT_ERROR'
    if (statusCode >= 500) return 'SERVER_ERROR'
    return 'UNKNOWN_ERROR'
}

/**
 * Get human-readable error message
 */
function getErrorMessage(statusCode: number): string {
    const messages: Record<number, string> = {
        400: 'Bad Request — invalid request',
        401: 'Unauthorized — login required',
        403: 'Forbidden — access denied',
        404: 'Not Found — page does not exist',
        405: 'Method Not Allowed',
        408: 'Request Timeout',
        410: 'Gone — resource permanently removed',
        429: 'Too Many Requests — rate limited',
        500: 'Internal Server Error',
        502: 'Bad Gateway — invalid upstream response',
        503: 'Service Unavailable — server down',
        504: 'Gateway Timeout — upstream too slow',
    }
    return messages[statusCode] || `HTTP ${statusCode} Error`
}
