/**
 * detectSiteType — Determine how to best crawl a website
 *
 * Returns one of:
 *   "spa"       → React, Vue, Angular, Next.js, Nuxt — needs headless browser
 *   "wordpress" → WordPress — use sitemap XML + HTTP
 *   "shopify"   → Shopify store — use sitemap XML + HTTP
 *   "wix"       → Wix — needs headless browser (heavy JS renderer)
 *   "standard"  → Plain HTML — use existing fast Cheerio crawler
 */

import axios from 'axios'

export type SiteType = 'spa' | 'wordpress' | 'shopify' | 'wix' | 'standard'

const DETECT_TIMEOUT = 10_000 // 10 s max for detection fetch

export async function detectSiteType(url: string): Promise<SiteType> {
    let html = ''
    let responseHeaders: Record<string, string> = {}

    try {
        const res = await axios.get(url, {
            timeout: DETECT_TIMEOUT,
            maxRedirects: 5,
            maxContentLength: 2 * 1024 * 1024, // 2 MB cap
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; SilentPulse/1.0; +https://silentpulse.app/bot)',
                Accept: 'text/html',
            },
            validateStatus: () => true,
        })
        html = typeof res.data === 'string' ? res.data : ''
        responseHeaders = Object.fromEntries(
            Object.entries(res.headers as Record<string, any>).map(([k, v]) => [k.toLowerCase(), String(v)])
        )
    } catch {
        return 'standard' // Can't fetch → treat as standard and let the crawler handle errors
    }

    // ── 1. SPA detection ─────────────────────────────────────────────────────
    // Signature: thin shell HTML with JS bundle that renders content client-side

    const spaSignatures = [
        // React
        /id=["']root["']/i,
        /data-reactroot/i,
        // Vue / Nuxt
        /id=["']app["']/i,
        /__nuxt__/,
        // Angular
        /<app-root/i,
        /ng-version=/i,
        // Next.js
        /__NEXT_DATA__/,
        // Remix / SvelteKit
        /__remix_manifest/i,
        /data-sveltekit/i,
        // General bundler signals in script src
        /src=["'][^"']*\b(main|bundle|chunk|app)\.[a-f0-9]{4,}\.js["']/i,
        /src=["'][^"']*\bwebpack[^"']*\.js["']/i,
        /src=["'][^"']*\bvite[^"']*\.js["']/i,
    ]

    const textLength = html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().length

    // Low visible text + SPA marker → definitely SPA
    const hasSpaMarker = spaSignatures.some(re => re.test(html))
    if (hasSpaMarker && textLength < 800) {
        return 'spa'
    }
    // Strong SPA marker alone (even with some SSR content) → SPA
    if (/__NEXT_DATA__|__nuxt__|ng-version=|data-reactroot/.test(html)) {
        return 'spa'
    }

    // ── 2. Wix ───────────────────────────────────────────────────────────────
    if (
        html.includes('wix.com') ||
        html.includes('X-Wix-Published-Version') ||
        responseHeaders['x-wix-published-version'] !== undefined
    ) {
        return 'wix'
    }

    // ── 3. WordPress ─────────────────────────────────────────────────────────
    if (html.includes('wp-content') || html.includes('wp-includes')) {
        return 'wordpress'
    }
    // Try the WP REST API as a second signal (only if HTML didn't already confirm)
    try {
        const wpRes = await axios.get(`${url.replace(/\/$/, '')}/wp-json/wp/v2/pages`, {
            timeout: 5000, validateStatus: () => true,
            headers: { Accept: 'application/json' },
        })
        if (wpRes.status === 200 && Array.isArray(wpRes.data)) {
            return 'wordpress'
        }
    } catch { /* not WordPress */ }

    // ── 4. Shopify ───────────────────────────────────────────────────────────
    if (html.includes('cdn.shopify.com') || html.includes('Shopify.theme')) {
        return 'shopify'
    }

    // ── 5. Fallback ───────────────────────────────────────────────────────────
    return 'standard'
}
