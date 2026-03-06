/**
 * SPA Crawler — discovers links from JS-rendered pages using Puppeteer
 *
 * Used for: React, Vue, Angular, Next.js, Nuxt, Wix
 *
 * Returns links in the same LinkInfo[] format as discoverLinks() in index.ts
 * so the rest of the scanner pipeline works unchanged.
 */

import type { Browser, Page } from 'puppeteer'
import { acquireBrowser, releaseBrowser } from './browser-pool'
import type { LinkInfo } from '@/lib/monitoring'
import prisma from '@/lib/database'

const PAGE_TIMEOUT_MS = 30_000   // 30 s max to load a page
const SCROLL_PAUSE_MS = 2_000    // wait after scroll for lazy-load to trigger

const BROWSER_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36'

/**
 * Crawl a single page with Puppeteer.
 * - Waits for network idle so all JS has run
 * - Scrolls to trigger lazy-load content
 * - Captures JS console errors (if websiteId provided) and saves to DB
 * - Returns LinkInfo[] (same format as Cheerio crawler)
 */
export async function crawlWithPuppeteer(
    url: string,
    baseUrl: string,
    websiteId?: string
): Promise<LinkInfo[]> {
    let browser: Browser | null = null
    let page: Page | null = null

    try {
        browser = await acquireBrowser()
        page = await browser.newPage()

        // ── Configure page ───────────────────────────────────────────────────
        await page.setUserAgent(BROWSER_UA)
        await page.setViewport({ width: 1280, height: 900 })

        // Block heavyweight binary resources to speed up load
        await page.setRequestInterception(true)
        page.on('request', (req) => {
            const type = req.resourceType()
            if (['image', 'media', 'font', 'stylesheet'].includes(type)) {
                req.abort()
            } else {
                req.continue()
            }
        })

        // ── Console error capture ─────────────────────────────────────────────
        const jsErrors: string[] = []
        if (websiteId) {
            page.on('console', (msg) => {
                if (msg.type() === 'error') {
                    jsErrors.push(msg.text())
                }
            })
        }

        // ── Navigate ─────────────────────────────────────────────────────────
        await page.goto(url, {
            waitUntil: 'networkidle2',
            timeout: PAGE_TIMEOUT_MS,
        })

        // ── Full-page scroll to trigger lazy-load content ─────────────────────
        await page.evaluate(async () => {
            await new Promise<void>((resolve) => {
                let totalHeight = 0
                const distance = 400
                const timer = setInterval(() => {
                    window.scrollBy(0, distance)
                    totalHeight += distance
                    if (totalHeight >= document.body.scrollHeight) {
                        clearInterval(timer)
                        resolve()
                    }
                }, 120)
            })
        })

        // Wait an extra 2 s for any API-triggered content after scroll
        await new Promise(r => setTimeout(r, SCROLL_PAUSE_MS))

        // ── Extract all links from the rendered DOM ───────────────────────────
        const baseDomain = new URL(baseUrl).hostname

        const links: LinkInfo[] = await page.evaluate((baseDomain, baseUrl) => {
            const results: Array<{ url: string; text: string; type: 'internal' | 'external'; sourceUrl: string }> = []
            const seen = new Set<string>()

            document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
                try {
                    const href = a.getAttribute('href')
                    if (!href) return
                    if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:') || href.startsWith('#')) return

                    const absolute = new URL(href, baseUrl).href.split('#')[0]
                    if (seen.has(absolute)) return
                    seen.add(absolute)

                    const isInternal = new URL(absolute).hostname === baseDomain
                    results.push({
                        url: absolute,
                        text: (a.innerText || a.getAttribute('aria-label') || href).trim().slice(0, 200),
                        type: isInternal ? 'internal' : 'external',
                        sourceUrl: window.location.href,
                    })
                } catch { /* invalid URL */ }
            })

            return results
        }, baseDomain, baseUrl)

        // ── Save JS console errors to DB ──────────────────────────────────────
        if (websiteId && jsErrors.length > 0) {
            const unique = [...new Set(jsErrors)].slice(0, 50) // cap at 50 unique errors per page
            await prisma.consoleError.createMany({
                data: unique.map(msg => ({
                    websiteId,
                    pageUrl: url,
                    message: msg.slice(0, 1000),
                    detectedAt: new Date(),
                })),
                skipDuplicates: true,
            }).catch((err: unknown) => console.warn('[SPA-CRAWLER] Failed to save console errors:', err))

            console.log(`[SPA-CRAWLER] ⚠️ ${unique.length} JS console errors saved from ${url}`)
        }

        console.log(`[SPA-CRAWLER] 🕷️ ${url} → ${links.length} links found`)
        return links

    } catch (error) {
        console.error(`[SPA-CRAWLER] Error crawling ${url}:`, error)
        return []
    } finally {
        // Always close the page; return browser to pool
        try { await page?.close() } catch { /* ignore */ }
        if (browser) await releaseBrowser(browser)
    }
}
