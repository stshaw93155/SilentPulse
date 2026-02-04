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

export interface LinkCheckResult extends LinkInfo {
    isValid: boolean
    statusCode: number | null
    errorType: string | null
    errorMessage: string | null
}

// Uptime check function
export async function checkUptime(url: string, timeout: number = 30000): Promise<CheckResult> {
    const startTime = Date.now()

    try {
        const response = await axios.get(url, {
            timeout,
            validateStatus: () => true, // Don't throw on any status
            headers: {
                'User-Agent': 'BrokFinder/1.0 (+https://brokfinder.com/bot)',
            },
            maxRedirects: 5,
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

// Link discovery and checking
export async function discoverLinks(url: string, baseUrl: string): Promise<LinkInfo[]> {
    const links: LinkInfo[] = []

    try {
        const response = await axios.get(url, {
            timeout: 10000,
            headers: {
                'User-Agent': 'BrokFinder/1.0 (+https://brokfinder.com/bot)',
            },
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

    // Remove duplicates
    const uniqueLinks = links.filter((link, index, self) =>
        index === self.findIndex(l => l.url === link.url)
    )

    return uniqueLinks
}

export async function checkLink(link: LinkInfo): Promise<LinkCheckResult> {
    try {
        const response = await axios.head(link.url, {
            timeout: 10000,
            validateStatus: () => true,
            headers: {
                'User-Agent': 'BrokFinder/1.0 (+https://brokfinder.com/bot)',
            },
            maxRedirects: 5,
        })

        const isValid = response.status >= 200 && response.status < 400
        let errorType: string | null = null

        if (!isValid) {
            if (response.status === 404) errorType = '404'
            else if (response.status === 403) errorType = '403'
            else if (response.status >= 500) errorType = '500'
            else errorType = `http_${response.status}`
        }

        return {
            ...link,
            isValid,
            statusCode: response.status,
            errorType,
            errorMessage: isValid ? null : `HTTP ${response.status}`,
        }
    } catch (error) {
        let errorType = 'unknown'
        let errorMessage = 'Unknown error'

        if (axios.isAxiosError(error)) {
            if (error.code === 'ECONNABORTED') {
                errorType = 'timeout'
                errorMessage = 'Request timeout'
            } else if (error.code === 'ENOTFOUND') {
                errorType = 'dns'
                errorMessage = 'DNS resolution failed'
            } else if (error.message.includes('SSL')) {
                errorType = 'ssl_error'
                errorMessage = 'SSL certificate error'
            } else {
                errorMessage = error.message
            }
        }

        return {
            ...link,
            isValid: false,
            statusCode: null,
            errorType,
            errorMessage,
        }
    }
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

// Crawl a website and find broken links
export async function crawlForBrokenLinks(
    startUrl: string,
    maxPages: number = 10
): Promise<BrokenLinkResult[]> {
    const brokenLinks: BrokenLinkResult[] = []
    const visited = new Set<string>()
    const toVisit: string[] = [startUrl]
    const baseDomain = new URL(startUrl).hostname

    let pagesScanned = 0

    while (toVisit.length > 0 && pagesScanned < maxPages) {
        const currentUrl = toVisit.shift()!

        if (visited.has(currentUrl)) continue
        visited.add(currentUrl)

        try {
            // Discover links on the current page
            const links = await discoverLinks(currentUrl, startUrl)
            pagesScanned++

            // Check each link
            for (const link of links) {
                const result = await checkLink(link)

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

                // Add internal links to crawl queue
                if (link.type === 'internal' && result.isValid) {
                    const linkDomain = new URL(link.url).hostname
                    if (linkDomain === baseDomain && !visited.has(link.url)) {
                        toVisit.push(link.url)
                    }
                }
            }

            // Small delay to be respectful to servers
            await new Promise(resolve => setTimeout(resolve, 100))
        } catch (error) {
            console.error(`Error crawling ${currentUrl}:`, error)
        }
    }

    return brokenLinks
}

// OPTIMIZED VERSION: Crawl with shared URL cache across multiple websites
// This prevents re-checking the same URLs (common CDNs, social media, etc.) multiple times
export async function crawlForBrokenLinksWithCache(
    startUrl: string,
    maxPages: number = 10,
    urlCache: Map<string, { isValid: boolean, statusCode: number | null, errorType: string | null }> = new Map()
): Promise<BrokenLinkResult[]> {
    const brokenLinks: BrokenLinkResult[] = []
    const visited = new Set<string>()
    const toVisit: string[] = [startUrl]
    const baseDomain = new URL(startUrl).hostname

    let pagesScanned = 0

    // Helper to check link with cache
    const checkLinkCached = async (link: LinkInfo): Promise<LinkCheckResult> => {
        // Check cache first
        const cached = urlCache.get(link.url)
        if (cached) {
            return {
                ...link,
                isValid: cached.isValid,
                statusCode: cached.statusCode,
                errorType: cached.errorType,
                errorMessage: cached.errorType ? `Cached: ${cached.errorType}` : null,
            }
        }

        // Not in cache, perform actual check
        const result = await checkLink(link)

        // Store in cache
        urlCache.set(link.url, {
            isValid: result.isValid,
            statusCode: result.statusCode,
            errorType: result.errorType,
        })

        return result
    }

    // Process multiple pages concurrently for speed
    const CONCURRENT_PAGES = 3
    const CONCURRENT_LINKS = 20

    while (toVisit.length > 0 && pagesScanned < maxPages) {
        const pageBatch = toVisit.splice(0, CONCURRENT_PAGES)

        await Promise.all(pageBatch.map(async (currentUrl) => {
            if (visited.has(currentUrl) || pagesScanned >= maxPages) return
            visited.add(currentUrl)

            try {
                const links = await discoverLinks(currentUrl, startUrl)
                pagesScanned++

                // Check links in parallel batches with cache
                for (let i = 0; i < links.length; i += CONCURRENT_LINKS) {
                    const linkBatch = links.slice(i, i + CONCURRENT_LINKS)

                    const results = await Promise.all(
                        linkBatch.map(link => checkLinkCached(link))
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

                        // Add internal links to crawl queue
                        if (link.type === 'internal' && result.isValid) {
                            try {
                                const linkDomain = new URL(link.url).hostname
                                if (linkDomain === baseDomain && !visited.has(link.url)) {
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
    }

    return brokenLinks
}


