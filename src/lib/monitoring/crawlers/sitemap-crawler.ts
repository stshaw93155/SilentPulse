/**
 * Sitemap Crawler — discovers page URLs via sitemap.xml
 *
 * Used for: WordPress, Shopify (both publish comprehensive sitemaps)
 *
 * Returns a flat string[] of page URLs — caller then feeds each one
 * to the existing discoverLinks() + checkLink() pipeline.
 */

import axios from 'axios'

const SITEMAP_TIMEOUT = 15_000
const MAX_URLS = 2_000

/** Try common sitemap locations; returns all page URLs found. */
export async function crawlViaSitemap(baseUrl: string): Promise<string[]> {
    const base = baseUrl.replace(/\/$/, '')

    // Try these paths in order
    const candidates = [
        `${base}/sitemap_index.xml`,
        `${base}/sitemap.xml`,
        `${base}/sitemap/sitemap.xml`,
        `${base}/pages-sitemap.xml`,
    ]

    for (const candidate of candidates) {
        try {
            const urls = await fetchSitemap(candidate)
            if (urls.length > 0) {
                console.log(`[SITEMAP] Found ${urls.length} URLs via ${candidate}`)
                return urls.slice(0, MAX_URLS)
            }
        } catch { /* try next */ }
    }

    console.log(`[SITEMAP] No sitemap found for ${base}`)
    return []
}

/** Fetch a single sitemap (or sitemap index) and return all page URLs */
async function fetchSitemap(sitemapUrl: string): Promise<string[]> {
    const res = await axios.get(sitemapUrl, {
        timeout: SITEMAP_TIMEOUT,
        headers: {
            'User-Agent': 'SilentPulse/1.0 (+https://silentpulse.app/bot)',
            Accept: 'application/xml,text/xml,*/*',
        },
        validateStatus: s => s === 200,
        maxContentLength: 10 * 1024 * 1024, // 10 MB cap
    })

    const xml: string = typeof res.data === 'string' ? res.data : ''

    // ── Is this a sitemap INDEX? ──────────────────────────────────────────────
    const isIndex = xml.includes('<sitemapindex') || xml.includes('<sitemap>')
    if (isIndex) {
        const childUrls = extractTags(xml, 'loc')
            .filter(u => u.endsWith('.xml') || u.includes('sitemap'))
            .slice(0, 20) // cap child sitemaps

        const all: string[] = []
        for (const child of childUrls) {
            try {
                const childUrls = await fetchSitemap(child)
                all.push(...childUrls)
                if (all.length >= MAX_URLS) break
            } catch { /* skip bad child sitemaps */ }
        }
        return all
    }

    // ── Regular sitemap ───────────────────────────────────────────────────────
    return extractTags(xml, 'loc').filter(u => !u.endsWith('.xml'))
}

/** Extract all text content from <tag>...</tag> occurrences in XML */
function extractTags(xml: string, tag: string): string[] {
    const re = new RegExp(`<${tag}>([^<]+)<\\/${tag}>`, 'gi')
    const results: string[] = []
    let m: RegExpExecArray | null
    while ((m = re.exec(xml)) !== null) {
        const val = m[1].trim()
        if (val) results.push(val)
    }
    return results
}
