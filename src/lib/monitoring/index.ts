import axios from 'axios'
import * as cheerio from 'cheerio'

export interface CheckResult {
    isUp: boolean
    statusCode: number | null
    responseTime: number
    errorMessage: string | null
}

export interface LinkInfo {
    url: string
    text: string
    type: 'internal' | 'external' | 'image' | 'script' | 'stylesheet' | 'document'
    sourceUrl: string
}

// ── URLs to always skip — injected by CDNs/proxies, never user content ──────
const SKIP_URL_PATTERNS = [
    /\/cdn-cgi\//i,           // Cloudflare: email-protection, scripts, challenge
    /email-protection/i,      // Cloudflare email obfuscation
    /email-decode/i,          // Cloudflare email decoder
    /challenge-platform/i,    // Cloudflare bot challenge
    /\/wp-json\//i,           // WordPress REST API noise
    /\/feed\/?$/i,            // RSS feeds
]

function shouldSkipUrl(url: string): boolean {
    return SKIP_URL_PATTERNS.some(p => p.test(url))
}

export interface LinkCheckResult extends LinkInfo {
    isValid: boolean
    statusCode: number | null
    errorType: string | null
    errorMessage: string | null
}

// OPTIMIZED: Faster uptime check with aggressive timeout
export async function checkUptime(url: string, timeout: number = 15000): Promise<CheckResult> {
    const startTime = Date.now()

    try {
        const response = await axios.get(url, {
            timeout,
            validateStatus: () => true,
            headers: {
                'User-Agent': 'Veltra-RPS/1.0 (+https://Veltra-RPS.com/bot)',
            },
            maxRedirects: 3, // Reduced from 5
        })

        const responseTime = Date.now() - startTime
        const isUp = response.status >= 200 && response.status < 400

        return {
            isUp,
            statusCode: response.status,
            responseTime,
            errorMessage: isUp ? null : `HTTP ${response.status}`,
        }
    } catch (error) {
        const responseTime = Date.now() - startTime
        let errorMessage = 'Unknown error'

        if (axios.isAxiosError(error)) {
            if (error.code === 'ECONNABORTED') {
                errorMessage = 'Request timeout'
            } else if (error.code === 'ENOTFOUND') {
                errorMessage = 'DNS resolution failed'
            } else if (error.code === 'ECONNREFUSED') {
                errorMessage = 'Connection refused'
            } else if (error.code === 'CERT_HAS_EXPIRED') {
                errorMessage = 'SSL certificate expired'
            } else if (error.message.includes('SSL')) {
                errorMessage = 'SSL error'
            } else {
                errorMessage = error.message
            }
        }

        return {
            isUp: false,
            statusCode: null,
            responseTime,
            errorMessage,
        }
    }
}

// OPTIMIZED: Faster link discovery with shorter timeout
export async function discoverLinks(url: string, baseUrl: string): Promise<LinkInfo[]> {
    const links: LinkInfo[] = []

    try {
        const response = await axios.get(url, {
            timeout: 8000, // Reduced from 10000
            headers: {
                'User-Agent': 'Veltra-RPS/1.0 (+https://Veltra-RPS.com/bot)',
            },
            maxContentLength: 5 * 1024 * 1024, // Max 5MB to prevent huge pages
        })

        const $ = cheerio.load(response.data)
        const baseDomain = new URL(baseUrl).hostname

        // Find all anchor links
        $('a[href]').each((_, element) => {
            const href = $(element).attr('href')
            const text = $(element).text().trim().substring(0, 200)
            if (href) {
                const fullUrl = resolveUrl(href, url)
                if (fullUrl) {
                    const isInternal = new URL(fullUrl).hostname === baseDomain
                    links.push({
                        url: fullUrl,
                        text: text || href,
                        type: isInternal ? 'internal' : 'external',
                        sourceUrl: url,
                    })
                }
            }
        })

        // Find all images
        $('img[src]').each((_, element) => {
            const src = $(element).attr('src')
            const alt = $(element).attr('alt')
            if (src) {
                const fullUrl = resolveUrl(src, url)
                if (fullUrl) {
                    links.push({
                        url: fullUrl,
                        text: alt || src,
                        type: 'image',
                        sourceUrl: url,
                    })
                }
            }
        })

        // Find stylesheets
        $('link[rel="stylesheet"][href]').each((_, element) => {
            const href = $(element).attr('href')
            if (href) {
                const fullUrl = resolveUrl(href, url)
                if (fullUrl) {
                    links.push({
                        url: fullUrl,
                        text: href,
                        type: 'stylesheet',
                        sourceUrl: url,
                    })
                }
            }
        })

        // Find scripts
        $('script[src]').each((_, element) => {
            const src = $(element).attr('src')
            if (src) {
                const fullUrl = resolveUrl(src, url)
                if (fullUrl) {
                    links.push({
                        url: fullUrl,
                        text: src,
                        type: 'script',
                        sourceUrl: url,
                    })
                }
            }
        })

    } catch (error) {
        console.error(`Failed to discover links on ${url}:`, error)
    }

    // Remove duplicates AND skip Cloudflare/CDN-injected URLs
    const uniqueLinks = links.filter((link, index, self) =>
        index === self.findIndex(l => l.url === link.url) &&
        !shouldSkipUrl(link.url)
    )

    return uniqueLinks
}

// Smart link checker — delegates to link-checker.ts
// Replaces the old naive HEAD→GET implementation with full retry/bot-block/soft-404 logic
export async function checkLink(link: LinkInfo): Promise<LinkCheckResult> {
    const { checkLinkSmart } = await import('./link-checker')
    return checkLinkSmart(link)
}




function resolveUrl(href: string, baseUrl: string): string | null {
    try {
        // Skip mailto, tel, javascript links
        if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
            return null
        }

        // Skip anchors only
        if (href.startsWith('#')) {
            return null
        }

        return new URL(href, baseUrl).href
    } catch {
        return null
    }
}

// Calculate uptime percentage
export function calculateUptimePercentage(
    checks: { isUp: boolean; checkedAt: Date }[],
    periodHours: number = 24
): number {
    if (checks.length === 0) return 100

    const now = new Date()
    const periodStart = new Date(now.getTime() - periodHours * 60 * 60 * 1000)

    const relevantChecks = checks.filter(c => new Date(c.checkedAt) >= periodStart)

    if (relevantChecks.length === 0) return 100

    const upChecks = relevantChecks.filter(c => c.isUp).length
    return Math.round((upChecks / relevantChecks.length) * 10000) / 100
}

// Format response time
export function formatResponseTime(ms: number): string {
    if (ms < 1000) return `${ms}ms`
    return `${(ms / 1000).toFixed(2)}s`
}

// Get status from uptime percentage
export function getStatusFromUptime(uptime: number): 'up' | 'degraded' | 'down' {
    if (uptime >= 99) return 'up'
    if (uptime >= 90) return 'degraded'
    return 'down'
}

// Broken link result for database storage
export interface BrokenLinkResult {
    sourceUrl: string
    brokenUrl: string
    linkText: string | null
    errorType: string
    statusCode: number | null
    linkType: 'INTERNAL' | 'EXTERNAL' | 'IMAGE' | 'SCRIPT' | 'STYLESHEET' | 'DOCUMENT'
}


// ⚡ ULTRA-FAST CRAWLER - Production Version
// Up to 10x faster with aggressive parallelization and smart caching
export async function crawlForBrokenLinks(
    startUrl: string,
    maxPages: number = 10
): Promise<BrokenLinkResult[]> {
    const brokenLinks: BrokenLinkResult[] = []
    const visited = new Set<string>()
    const toVisit: string[] = [startUrl]
    const baseDomain = new URL(startUrl).hostname

    // Shared URL cache to prevent duplicate checks
    const urlCache = new Map<string, { isValid: boolean, statusCode: number | null, errorType: string | null }>()

    let pagesScanned = 0

    // ⚡ OPTIMIZATION 1: Process multiple pages simultaneously
    const CONCURRENT_PAGES = 5 // Scan 5 pages at once

    // ⚡ OPTIMIZATION 2: Check many links in parallel
    const CONCURRENT_LINKS = 30 // Check 30 links at once

    // Helper to check link with cache
    const checkLinkCached = async (link: LinkInfo): Promise<LinkCheckResult> => {
        const cached = urlCache.get(link.url)
        if (cached) {
            return {
                ...link,
                isValid: cached.isValid,
                statusCode: cached.statusCode,
                errorType: cached.errorType,
                errorMessage: cached.errorType ? `${cached.errorType}` : null,
            }
        }

        const result = await checkLink(link)
        urlCache.set(link.url, {
            isValid: result.isValid,
            statusCode: result.statusCode,
            errorType: result.errorType,
        })

        return result
    }

    while (toVisit.length > 0 && pagesScanned < maxPages) {
        // Process multiple pages concurrently
        const pageBatch = toVisit.splice(0, Math.min(CONCURRENT_PAGES, maxPages - pagesScanned))

        await Promise.all(pageBatch.map(async (currentUrl) => {
            if (visited.has(currentUrl) || pagesScanned >= maxPages) return
            visited.add(currentUrl)

            try {
                const links = await discoverLinks(currentUrl, startUrl)
                pagesScanned++

                console.log(`📄 Scanned page ${pagesScanned}/${maxPages}: ${currentUrl} (${links.length} links found)`)

                // Check links in large parallel batches
                for (let i = 0; i < links.length; i += CONCURRENT_LINKS) {
                    const linkBatch = links.slice(i, i + CONCURRENT_LINKS)

                    const results = await Promise.all(
                        linkBatch.map(link => checkLinkCached(link).catch(e => {
                            console.error(`Error checking ${link.url}:`, e)
                            return {
                                ...link,
                                isValid: false,
                                statusCode: null,
                                errorType: 'error',
                                errorMessage: 'Check failed'
                            }
                        }))
                    )

                    results.forEach((result, index) => {
                        const link = linkBatch[index]

                        if (!result.isValid) {
                            const linkType = link.type === 'internal' ? 'INTERNAL' :
                                link.type === 'external' ? 'EXTERNAL' :
                                    link.type.toUpperCase() as BrokenLinkResult['linkType']

                            brokenLinks.push({
                                sourceUrl: link.sourceUrl,
                                brokenUrl: link.url,
                                linkText: link.text || null,
                                errorType: result.errorType || 'unknown',
                                statusCode: result.statusCode,
                                linkType,
                            })
                        }

                        // Add valid internal links to crawl queue
                        if (link.type === 'internal' && result.isValid) {
                            try {
                                const linkDomain = new URL(link.url).hostname
                                if (linkDomain === baseDomain && !visited.has(link.url) && pagesScanned < maxPages) {
                                    toVisit.push(link.url)
                                }
                            } catch (e) {
                                // Invalid URL, skip
                            }
                        }
                    })
                }
            } catch (error) {
                console.error(`Error crawling ${currentUrl}:`, error)
            }
        }))

        // No delay needed - parallel processing is respectful enough
    }

    console.log(`✅ Crawl complete: ${pagesScanned} pages scanned, ${brokenLinks.length} broken links found, ${urlCache.size} unique URLs checked`)

    return brokenLinks
}
/**
 * Smart link discovery dispatcher.
 *
 * Given a pre-detected siteType, picks the right crawler for this page:
 *   spa / wix   → Puppeteer (JS-rendered)
 *   wordpress / shopify → Cheerio (their pages are server-rendered HTML)
 *   standard    → existing Cheerio discoverLinks (unchanged)
 *
 * Returns LinkInfo[] — identical format to discoverLinks() so the rest
 * of the pipeline (checkLink, DB upsert, etc.) works without any changes.
 */
export async function discoverLinksForSite(
    url: string,
    baseUrl: string,
    siteType: import('./detect-site-type').SiteType,
    websiteId?: string
): Promise<LinkInfo[]> {
    if (siteType === 'spa' || siteType === 'wix') {
        try {
            const { crawlWithPuppeteer } = await import('./crawlers/spa-crawler')
            const links = await crawlWithPuppeteer(url, baseUrl, websiteId)
            if (links.length > 0) {
                console.log(`[DISCOVER] Puppeteer found ${links.length} links on ${url}`)
                return links
            }
            // Puppeteer succeeded but found 0 links (or silently failed) — fallback to Cheerio
            console.warn(`[DISCOVER] Puppeteer returned 0 links for ${url} — falling back to Cheerio`)
        } catch (err) {
            console.warn(`[DISCOVER] Puppeteer error for ${url} — falling back to Cheerio:`, err)
        }
    }

    // WordPress and Shopify pages are server-rendered HTML — Cheerio works fine
    // Also used as fallback for SPA sites when Puppeteer is unavailable
    return discoverLinks(url, baseUrl)
}

