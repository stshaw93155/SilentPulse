import axios from 'axios'
import * as cheerio from 'cheerio'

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
            batch.map(url => checkSingleLink(url, baseUrl))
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

/**
 * Check a single link and return detailed result
 * Uses browser-like headers to avoid bot-blocking false positives
 */
async function checkSingleLink(
    url: string,
    sourceUrl: string
): Promise<LinkCheckResult & { html?: string }> {
    const startTime = Date.now()

    // Use a realistic browser User-Agent to avoid bot-blocking
    const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
    }

    try {
        const response = await axios.get(url, {
            timeout: 15000,
            maxRedirects: 5,
            validateStatus: () => true, // Don't throw on any status
            headers,
        })

        const responseTime = Date.now() - startTime
        const isWorking = response.status >= 200 && response.status < 400

        return {
            url,
            statusCode: response.status,
            isWorking,
            errorType: isWorking ? null : getErrorType(response.status),
            errorMessage: isWorking ? null : getErrorMessage(response.status),
            responseTime,
            sourceUrl,
            html: isWorking && response.headers['content-type']?.includes('text/html')
                ? response.data
                : undefined
        }

    } catch (error: any) {
        // On network error, try a HEAD request as fallback before marking broken
        // Many servers reject GET from unknown clients but accept HEAD
        try {
            const headResp = await axios.head(url, {
                timeout: 10000,
                maxRedirects: 5,
                validateStatus: () => true,
                headers,
            })

            const responseTime = Date.now() - startTime

            // If HEAD succeeds with 2xx/3xx, the link works — likely a bot-blocking issue
            if (headResp.status >= 200 && headResp.status < 400) {
                return {
                    url,
                    statusCode: headResp.status,
                    isWorking: true,
                    errorType: null,
                    errorMessage: null,
                    responseTime,
                    sourceUrl,
                }
            }

            // HEAD also returned an error status
            return {
                url,
                statusCode: headResp.status,
                isWorking: false,
                errorType: getErrorType(headResp.status),
                errorMessage: getErrorMessage(headResp.status),
                responseTime,
                sourceUrl,
            }
        } catch (headError: any) {
            // Both GET and HEAD failed — this is genuinely broken
        }

        const responseTime = Date.now() - startTime

        // Detailed error mapping with specific codes
        let errorType = 'NETWORK_ERROR'
        let errorMessage = error.message || 'Unknown network error'
        let statusCode = 0

        if (error.code === 'ENOTFOUND') {
            errorType = 'DNS_ERROR'
            errorMessage = `DNS lookup failed — domain not found`
        } else if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
            errorType = 'TIMEOUT'
            errorMessage = 'Connection timed out (>15s)'
        } else if (error.code === 'ECONNREFUSED') {
            errorType = 'CONN_REFUSED'
            errorMessage = 'Connection refused — server not accepting connections'
        } else if (error.code === 'ECONNRESET') {
            errorType = 'CONN_RESET'
            errorMessage = 'Connection reset by server'
        } else if (error.code === 'EHOSTUNREACH') {
            errorType = 'HOST_UNREACHABLE'
            errorMessage = 'Host is unreachable'
        } else if (error.code === 'EPIPE') {
            errorType = 'BROKEN_PIPE'
            errorMessage = 'Connection broken during transfer'
        } else if (error.code === 'CERT_HAS_EXPIRED' || error.code === 'ERR_TLS_CERT_ALTNAME_INVALID') {
            errorType = 'SSL_ERROR'
            errorMessage = 'SSL certificate error — expired or invalid'
        } else if (error.message?.includes('certificate') || error.message?.includes('ssl') || error.message?.includes('TLS')) {
            errorType = 'SSL_ERROR'
            errorMessage = `SSL/TLS error: ${error.code || error.message?.substring(0, 60)}`
        } else if (error.code) {
            errorType = error.code
            errorMessage = `Network error: ${error.code}`
        }

        return {
            url,
            statusCode,
            isWorking: false,
            errorType,
            errorMessage,
            responseTime,
            sourceUrl
        }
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
    if (statusCode === 403) return 'FORBIDDEN'
    if (statusCode === 401) return 'UNAUTHORIZED'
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
    const messages: { [key: number]: string } = {
        400: 'Bad Request - The request was invalid',
        401: 'Unauthorized - Authentication required',
        403: 'Forbidden - Access denied',
        404: 'Not Found - Page does not exist',
        405: 'Method Not Allowed',
        408: 'Request Timeout',
        410: 'Gone - Resource permanently removed',
        429: 'Too Many Requests - Rate limited',
        500: 'Internal Server Error',
        502: 'Bad Gateway - Invalid response from server',
        503: 'Service Unavailable - Server temporarily down',
        504: 'Gateway Timeout - Server took too long to respond'
    }

    return messages[statusCode] || `HTTP ${statusCode} Error`
}
