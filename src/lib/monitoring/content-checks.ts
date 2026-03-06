/**
 * Content Monitoring Checks
 * - Keyword / text monitor
 * - Meta tag change detector
 * - Content change (hash) detector
 * - robots.txt monitor
 * - Sitemap health checker
 * - Schema markup (JSON-LD) monitor
 * - Price change monitor
 */

import * as cheerio from 'cheerio'
import crypto from 'crypto'

const FETCH_TIMEOUT = 15000
const USER_AGENT = 'SilentPulse/1.0 (+https://silentpulse.com/bot)'

// ── shared fetch helper ───────────────────────────────────────────
async function fetchPage(url: string): Promise<{ html: string; status: number; ok: boolean; error?: string }> {
    try {
        const ctrl = new AbortController()
        const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT)
        const res = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT },
            signal: ctrl.signal,
        })
        clearTimeout(timer)
        const html = await res.text()
        return { html, status: res.status, ok: res.ok }
    } catch (err: any) {
        return { html: '', status: 0, ok: false, error: err?.message || 'Fetch failed' }
    }
}

// ─────────────────────────────────────────────────────────────────
// 1. KEYWORD MONITOR
// ─────────────────────────────────────────────────────────────────
export interface KeywordResult {
    keyword: string
    found: boolean
    occurrences: number
    context: string | null   // snippet around first match
}

export async function checkKeywords(url: string, keywords: string[]): Promise<{
    ok: boolean
    status: number
    checkedAt: Date
    results: KeywordResult[]
    error?: string
}> {
    const { html, status, ok, error } = await fetchPage(url)
    if (!ok || !html) {
        return { ok: false, status, checkedAt: new Date(), results: [], error }
    }

    const $ = cheerio.load(html)
    const bodyText = $('body').text().replace(/\s+/g, ' ')

    const results: KeywordResult[] = keywords.map(kw => {
        const regex = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
        const matches = bodyText.match(regex) || []
        const idx = bodyText.toLowerCase().indexOf(kw.toLowerCase())
        const context = idx >= 0
            ? '…' + bodyText.slice(Math.max(0, idx - 40), idx + kw.length + 40).trim() + '…'
            : null
        return { keyword: kw, found: matches.length > 0, occurrences: matches.length, context }
    })

    return { ok: true, status, checkedAt: new Date(), results }
}

// ─────────────────────────────────────────────────────────────────
// 2. META TAG MONITOR
// ─────────────────────────────────────────────────────────────────
export interface MetaSnapshot {
    title: string | null
    description: string | null
    ogTitle: string | null
    ogDescription: string | null
    ogImage: string | null
    canonical: string | null
    robots: string | null
    viewport: string | null
    h1: string | null
    checkedAt: Date
}

export async function checkMetaTags(url: string): Promise<MetaSnapshot & { ok: boolean; status: number; error?: string }> {
    const { html, status, ok, error } = await fetchPage(url)
    if (!ok || !html) {
        return { ok: false, status, title: null, description: null, ogTitle: null, ogDescription: null, ogImage: null, canonical: null, robots: null, viewport: null, h1: null, checkedAt: new Date(), error }
    }
    const $ = cheerio.load(html)
    return {
        ok: true,
        status,
        checkedAt: new Date(),
        title: $('title').first().text().trim() || null,
        description: $('meta[name="description"]').attr('content') || null,
        ogTitle: $('meta[property="og:title"]').attr('content') || null,
        ogDescription: $('meta[property="og:description"]').attr('content') || null,
        ogImage: $('meta[property="og:image"]').attr('content') || null,
        canonical: $('link[rel="canonical"]').attr('href') || null,
        robots: $('meta[name="robots"]').attr('content') || null,
        viewport: $('meta[name="viewport"]').attr('content') || null,
        h1: $('h1').first().text().trim() || null,
    }
}

// diff two MetaSnapshots → returns list of changed fields
export function diffMeta(prev: Partial<MetaSnapshot>, curr: Partial<MetaSnapshot>): Array<{ field: string; was: string | null; now: string | null }> {
    const fields: (keyof MetaSnapshot)[] = ['title', 'description', 'ogTitle', 'ogDescription', 'ogImage', 'canonical', 'robots', 'h1']
    return fields
        .filter(f => (prev as any)[f] !== (curr as any)[f])
        .map(f => ({ field: f, was: (prev as any)[f] ?? null, now: (curr as any)[f] ?? null }))
}

// ─────────────────────────────────────────────────────────────────
// 3. CONTENT CHANGE DETECTOR
// ─────────────────────────────────────────────────────────────────
export interface ContentHashResult {
    hash: string
    bodyLength: number
    changed: boolean          // compared to previousHash
    previousHash: string | null
    checkedAt: Date
    ok: boolean
    status: number
    error?: string
}

export async function checkContentHash(url: string, previousHash: string | null = null): Promise<ContentHashResult> {
    const { html, status, ok, error } = await fetchPage(url)
    if (!ok || !html) {
        return { hash: '', bodyLength: 0, changed: false, previousHash, checkedAt: new Date(), ok: false, status, error }
    }
    const $ = cheerio.load(html)
    // Only hash the body text, ignore scripts/styles for stability
    const bodyText = $('body').text().replace(/\s+/g, ' ').trim()
    const hash = crypto.createHash('sha256').update(bodyText).digest('hex')
    const changed = previousHash !== null && previousHash !== hash
    return { hash, bodyLength: bodyText.length, changed, previousHash, checkedAt: new Date(), ok: true, status }
}

// ─────────────────────────────────────────────────────────────────
// 4. ROBOTS.TXT MONITOR
// ─────────────────────────────────────────────────────────────────
export interface RobotsResult {
    ok: boolean
    status: number
    exists: boolean
    content: string | null
    hash: string | null
    changed: boolean
    allowsAll: boolean
    disallows: string[]         // disallow rules for *
    crawlDelay: number | null
    sitemapUrls: string[]
    previousHash: string | null
    checkedAt: Date
    error?: string
}

export async function checkRobotsTxt(baseUrl: string, previousHash: string | null = null): Promise<RobotsResult> {
    const robotsUrl = new URL('/robots.txt', baseUrl).href
    const { html: content, status, ok, error } = await fetchPage(robotsUrl)

    if (!ok) {
        return {
            ok: false, status, exists: status === 404 ? false : false,
            content: null, hash: null, changed: false, allowsAll: false,
            disallows: [], crawlDelay: null, sitemapUrls: [],
            previousHash, checkedAt: new Date(), error,
        }
    }

    const hash = crypto.createHash('sha256').update(content).digest('hex')
    const changed = previousHash !== null && previousHash !== hash

    // Parse basic rules for Googlebot / *
    const lines = content.split('\n').map(l => l.trim())
    const disallows: string[] = []
    const sitemapUrls: string[] = []
    let crawlDelay: number | null = null
    let inUserAgentAll = false

    for (const line of lines) {
        if (line.toLowerCase().startsWith('user-agent:')) {
            const ua = line.split(':')[1]?.trim()
            inUserAgentAll = ua === '*'
        }
        if (inUserAgentAll && line.toLowerCase().startsWith('disallow:')) {
            const val = line.split(':')[1]?.trim()
            if (val) disallows.push(val)
        }
        if (inUserAgentAll && line.toLowerCase().startsWith('crawl-delay:')) {
            const val = parseFloat(line.split(':')[1]?.trim())
            if (!isNaN(val)) crawlDelay = val
        }
        if (line.toLowerCase().startsWith('sitemap:')) {
            const val = line.split(/sitemap:/i)[1]?.trim()
            if (val) sitemapUrls.push(val)
        }
    }

    const allowsAll = disallows.length === 0 || disallows.every(d => d === '' || d === '/')

    return {
        ok: true, status, exists: true, content,
        hash, changed, allowsAll, disallows, crawlDelay, sitemapUrls,
        previousHash, checkedAt: new Date(),
    }
}

// ─────────────────────────────────────────────────────────────────
// 5. SITEMAP HEALTH
// ─────────────────────────────────────────────────────────────────
export interface SitemapResult {
    ok: boolean
    status: number
    exists: boolean
    urlCount: number
    sitemapUrl: string
    isSitemapIndex: boolean    // sitemap of sitemaps
    sampleUrls: string[]       // first 10 URLs
    brokenUrls: Array<{ url: string; status: number }>
    checkedAt: Date
    error?: string
}

export async function checkSitemapHealth(baseUrl: string, checkLinks = false): Promise<SitemapResult> {
    // Try common sitemap paths
    const candidates = ['/sitemap.xml', '/sitemap_index.xml', '/sitemap-index.xml', '/sitemap.txt']
    let sitemapUrl = new URL(candidates[0], baseUrl).href
    let content = ''
    let status = 0

    for (const path of candidates) {
        const url = new URL(path, baseUrl).href
        const res = await fetchPage(url)
        if (res.ok && res.html.length > 10) {
            sitemapUrl = url
            content = res.html
            status = res.status
            break
        }
        status = res.status
    }

    if (!content) {
        return {
            ok: false, status, exists: false, urlCount: 0,
            sitemapUrl, isSitemapIndex: false, sampleUrls: [],
            brokenUrls: [], checkedAt: new Date(), error: 'Sitemap not found',
        }
    }

    // Parse URLs from sitemap XML
    const $ = cheerio.load(content, { xmlMode: true })
    const isSitemapIndex = $('sitemapindex').length > 0
    const urlTags = isSitemapIndex ? $('sitemap > loc') : $('url > loc')
    const urls: string[] = []
    urlTags.each((_, el) => { urls.push($(el).text().trim()) })

    const brokenUrls: Array<{ url: string; status: number }> = []
    // Only check first 5 links to avoid timeout
    if (checkLinks) {
        const sample = urls.slice(0, 5)
        await Promise.all(sample.map(async (u) => {
            const r = await fetchPage(u)
            if (!r.ok) brokenUrls.push({ url: u, status: r.status })
        }))
    }

    return {
        ok: true, status, exists: true, urlCount: urls.length,
        sitemapUrl, isSitemapIndex,
        sampleUrls: urls.slice(0, 10),
        brokenUrls, checkedAt: new Date(),
    }
}

// ─────────────────────────────────────────────────────────────────
// 6. SCHEMA MARKUP MONITOR
// ─────────────────────────────────────────────────────────────────
export interface SchemaItem {
    type: string            // @type value
    name?: string
    raw: object
}

export interface SchemaResult {
    ok: boolean
    status: number
    found: boolean
    schemas: SchemaItem[]
    types: string[]         // all @type values found
    hash: string | null     // hash of all schema content
    changed: boolean
    previousHash: string | null
    checkedAt: Date
    error?: string
}

export async function checkSchemaMarkup(url: string, previousHash: string | null = null): Promise<SchemaResult> {
    const { html, status, ok, error } = await fetchPage(url)
    if (!ok || !html) {
        return { ok: false, status, found: false, schemas: [], types: [], hash: null, changed: false, previousHash, checkedAt: new Date(), error }
    }

    const $ = cheerio.load(html)
    const schemas: SchemaItem[] = []

    $('script[type="application/ld+json"]').each((_, el) => {
        try {
            const raw = JSON.parse($(el).html() || '{}')
            const items = Array.isArray(raw) ? raw : [raw]
            items.forEach(item => {
                if (item['@type']) {
                    schemas.push({ type: item['@type'], name: item.name || item.headline || undefined, raw: item })
                }
            })
        } catch { /* malformed JSON-LD */ }
    })

    const types = [...new Set(schemas.map(s => s.type))]
    const content = JSON.stringify(schemas)
    const hash = crypto.createHash('sha256').update(content).digest('hex')
    const changed = previousHash !== null && previousHash !== hash

    return { ok: true, status, found: schemas.length > 0, schemas, types, hash, changed, previousHash, checkedAt: new Date() }
}

// ─────────────────────────────────────────────────────────────────
// 7. PRICE CHANGE MONITOR
// ─────────────────────────────────────────────────────────────────
export interface PriceResult {
    ok: boolean
    status: number
    found: boolean
    prices: Array<{ selector: string; value: string; numeric: number | null }>
    changed: boolean
    previousPrices: Array<{ selector: string; value: string }> | null
    checkedAt: Date
    error?: string
}

// Common CSS selectors for prices across e-commerce platforms
const PRICE_SELECTORS = [
    '[itemprop="price"]',
    '.price', '.Price', '[class*="price"]',
    '.woocommerce-Price-amount', // WooCommerce
    '.offer-price', '.product-price', '.sale-price',
    'span[data-price]',
]

export async function checkPrices(url: string, previousPrices: Array<{ selector: string; value: string }> | null = null): Promise<PriceResult> {
    const { html, status, ok, error } = await fetchPage(url)
    if (!ok || !html) {
        return { ok: false, status, found: false, prices: [], changed: false, previousPrices, checkedAt: new Date(), error }
    }

    const $ = cheerio.load(html)
    const prices: Array<{ selector: string; value: string; numeric: number | null }> = []

    for (const sel of PRICE_SELECTORS) {
        $(sel).each((_, el) => {
            const text = $(el).text().trim().replace(/\s+/g, ' ')
            if (text && text.length < 30) {
                const numeric = parseFloat(text.replace(/[^0-9.]/g, '')) || null
                prices.push({ selector: sel, value: text, numeric })
            }
        })
        if (prices.length > 0) break // stop at first selector that works
    }

    // Also check JSON-LD for price
    $('script[type="application/ld+json"]').each((_, el) => {
        try {
            const data = JSON.parse($(el).html() || '{}')
            const findPrices = (obj: any) => {
                if (obj?.price) prices.push({ selector: 'ld+json.price', value: String(obj.price), numeric: parseFloat(obj.price) || null })
                if (obj?.offers?.price) prices.push({ selector: 'ld+json.offers.price', value: String(obj.offers.price), numeric: parseFloat(obj.offers.price) || null })
            }
            Array.isArray(data) ? data.forEach(findPrices) : findPrices(data)
        } catch { }
    })

    const changed = previousPrices !== null && JSON.stringify(previousPrices) !== JSON.stringify(prices.map(p => ({ selector: p.selector, value: p.value })))

    return { ok: true, status, found: prices.length > 0, prices: prices.slice(0, 10), changed, previousPrices, checkedAt: new Date() }
}
