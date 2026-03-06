/**
 * Page Counter — Sitemap-first, crawl-fallback
 *
 * Strategy (in order of precision):
 * 1. Parse robots.txt → find all declared Sitemap: URLs
 * 2. Fetch each sitemap (handles sitemap index files recursively)
 * 3. If no sitemap found, fall back to BFS crawl (a-href following)
 *
 * Result: every unique internal <loc> URL = one page.
 */

import prisma from '@/lib/database'

export interface PageCountResult {
    totalPages: number
    pages: string[]
    durationMs: number
    source: 'sitemap' | 'crawl'
}

const TIMEOUT_MS = 8_000
const MAX_BFS_PAGES = 5_000  // cap only for BFS crawl (actually fetches pages)
const MAX_SITEMAPS = 100    // maximum sub-sitemaps to follow

// ─── Main entry point ────────────────────────────────────────────────────────

export async function countPages(
    websiteId: string,
    baseUrl: string
): Promise<PageCountResult> {
    const start = Date.now()

    let origin: string
    try { origin = new URL(baseUrl).origin } catch {
        return { totalPages: 0, pages: [], durationMs: 0, source: 'crawl' }
    }

    // 1. Try sitemap
    const sitemapUrls = await findSitemapUrls(origin)
    if (sitemapUrls.length > 0) {
        const pages = await parseSitemaps(sitemapUrls, origin)
        if (pages.length > 0) {
            await persist(websiteId, pages, origin)
            return { totalPages: pages.length, pages, durationMs: Date.now() - start, source: 'sitemap' }
        }
    }

    // 2. Fall back to BFS crawl
    const pages = await bfsCrawl(baseUrl, origin)
    await persist(websiteId, pages, origin)
    return { totalPages: pages.length, pages, durationMs: Date.now() - start, source: 'crawl' }
}

// ─── Sitemap discovery ───────────────────────────────────────────────────────

async function findSitemapUrls(origin: string): Promise<string[]> {
    const candidates: string[] = []

    // Common paths
    const commonPaths = [
        '/sitemap.xml',
        '/sitemap_index.xml',
        '/sitemap-index.xml',
        '/sitemaps.xml',
        '/sitemap/sitemap.xml',
        '/wp-sitemap.xml',           // WordPress
        '/sitemap.php',
    ]

    // robots.txt often declares Sitemap: lines
    try {
        const robots = await fetchText(`${origin}/robots.txt`)
        if (robots) {
            const lines = robots.split('\n')
            for (const line of lines) {
                const m = line.match(/^Sitemap:\s*(.+)/i)
                if (m) candidates.push(m[1].trim())
            }
        }
    } catch { /* ignore */ }

    // Add common paths if not already found
    for (const p of commonPaths) {
        const u = `${origin}${p}`
        if (!candidates.includes(u)) candidates.push(u)
    }

    // Return only those that actually respond with XML
    const verified: string[] = []
    await Promise.all(candidates.map(async (url) => {
        try {
            const res = await fetch(url, {
                method: 'HEAD',
                signal: AbortSignal.timeout(4_000),
                headers: { 'User-Agent': 'SilentPulse-Monitor/1.0 (sitemap-checker)' },
            })
            if (res.ok) verified.push(url)
        } catch { /* not found */ }
    }))

    return verified
}

// ─── Sitemap parsing ─────────────────────────────────────────────────────────

async function parseSitemaps(
    urls: string[],
    origin: string,
    depth = 0,
    visited = new Set<string>()
): Promise<string[]> {
    const pages = new Set<string>()

    await Promise.all(urls.map(async (url) => {
        if (visited.has(url) || visited.size > MAX_SITEMAPS) return
        visited.add(url)

        const xml = await fetchText(url)
        if (!xml) return

        // Sitemap index: contains <sitemap><loc>…</loc></sitemap>
        const subSitemaps = [...xml.matchAll(/<sitemap[^>]*>[\s\S]*?<loc>([\s\S]*?)<\/loc>/gi)]
            .map(m => m[1].trim())
            .filter(u => u.startsWith('http'))

        if (subSitemaps.length > 0 && depth < 3) {
            const sub = await parseSitemaps(subSitemaps, origin, depth + 1, visited)
            sub.forEach(p => pages.add(p))
            return
        }

        // Regular sitemap: contains <url><loc>…</loc></url>
        const locs = [...xml.matchAll(/<loc>([\/\S\s]*?)<\/loc>/gi)]
            .map(m => m[1].trim().replace(/&amp;/g, '&'))
            .filter(u => {
                try {
                    const parsed = new URL(u)
                    return parsed.origin === origin && isHtmlPage(u)
                } catch { return false }
            })

        // No cap on sitemap — count every declared page
        locs.forEach(u => pages.add(normalise(u)))
    }))

    return [...pages]
}

// ─── BFS crawl fallback ──────────────────────────────────────────────────────

async function bfsCrawl(baseUrl: string, origin: string): Promise<string[]> {
    const visited = new Set<string>([normalise(baseUrl)])
    const queue = [normalise(baseUrl)]

    while (queue.length > 0 && visited.size < MAX_BFS_PAGES) {
        const batch = queue.splice(0, 5)
        const results = await Promise.allSettled(batch.map(u => fetchPageLinks(u, origin)))

        for (const r of results) {
            if (r.status === 'fulfilled') {
                for (const link of r.value) {
                    if (!visited.has(link) && visited.size < MAX_BFS_PAGES) {
                        visited.add(link)
                        queue.push(link)
                    }
                }
            }
        }
    }

    return [...visited]
}

async function fetchPageLinks(url: string, origin: string): Promise<string[]> {
    try {
        const res = await fetch(url, {
            signal: AbortSignal.timeout(TIMEOUT_MS),
            headers: { 'User-Agent': 'SilentPulse-Monitor/1.0 (page-counter)', Accept: 'text/html' },
            redirect: 'follow',
        })
        if (!res.ok) return []
        const ct = res.headers.get('content-type') || ''
        if (!ct.includes('text/html')) return []

        const html = await res.text()
        const links: string[] = []
        const hrefRe = /href=["']([^"'#?][^"']*)/gi
        let m: RegExpExecArray | null
        while ((m = hrefRe.exec(html)) !== null) {
            const raw = m[1].trim()
            if (!raw || raw.startsWith('javascript:') || raw.startsWith('mailto:')) continue
            try {
                const norm = normalise(new URL(raw, url).href)
                if (norm.startsWith(origin) && isHtmlPage(norm)) links.push(norm)
            } catch { /* bad url */ }
        }
        return links
    } catch { return [] }
}

// ─── Persistence ─────────────────────────────────────────────────────────────

async function persist(websiteId: string, pages: string[], origin: string) {
    await prisma.$executeRaw`
        UPDATE "Website"
        SET "totalPages" = ${pages.length}, "lastDeepScanAt" = NOW()
        WHERE id = ${websiteId}
    `

    // Upsert discovered pages into CachedLink
    const chunks = chunk(pages, 50)
    for (const c of chunks) {
        await Promise.all(c.map(url =>
            prisma.cachedLink.upsert({
                where: { websiteId_url: { websiteId, url } },
                update: { lastCheckedAt: new Date() },
                create: { websiteId, url, sourceUrl: origin, linkType: 'INTERNAL', isWorking: true },
            }).catch(() => null)
        ))
    }

    console.log(`[PAGE-COUNTER] ${websiteId} → ${pages.length} pages persisted`)
}

// ─── Utilities ────────────────────────────────────────────────────────────────

async function fetchText(url: string): Promise<string | null> {
    try {
        const res = await fetch(url, {
            signal: AbortSignal.timeout(TIMEOUT_MS),
            headers: { 'User-Agent': 'SilentPulse-Monitor/1.0 (sitemap-fetcher)' },
            redirect: 'follow',
        })
        return res.ok ? res.text() : null
    } catch { return null }
}

function normalise(url: string): string {
    try {
        const u = new URL(url)
        u.hash = ''
        u.search = ''
        const p = u.pathname.replace(/\/+$/, '') || '/'
        return `${u.origin}${p}`
    } catch { return url }
}

function isHtmlPage(url: string): boolean {
    const skip = ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.ico',
        '.pdf', '.zip', '.mp4', '.mp3', '.css', '.js', '.woff',
        '.woff2', '.ttf', '.eot', '.xml', '.json', '.txt', '.csv']
    const lower = url.toLowerCase().split('?')[0]
    return !skip.some(ext => lower.endsWith(ext))
}

function chunk<T>(arr: T[], size: number): T[][] {
    const out: T[][] = []
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
    return out
}
