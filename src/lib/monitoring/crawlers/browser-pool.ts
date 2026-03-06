/**
 * Browser Pool — reusable Puppeteer browser instances
 *
 * Puppeteer browsers use 200–400 MB RAM each.
 * This pool caps at MAX_BROWSERS instances so concurrent scans
 * share browsers instead of spawning new ones for every request.
 */

import puppeteer, { Browser } from 'puppeteer'
import * as genericPool from 'generic-pool'

const MAX_BROWSERS = 3
const ACQUIRE_TIMEOUT_MS = 60_000   // wait up to 60 s for a free browser
const IDLE_TIMEOUT_MS = 5 * 60_000 // destroy idle browser after 5 min

const factory: genericPool.Factory<Browser> = {
    create: async () => {
        const browser = await puppeteer.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu',
                '--disable-extensions',
                '--no-first-run',
                '--no-zygote',
                '--single-process', // reduces memory in containers
            ],
        })
        console.log('[BROWSER-POOL] 🌐 Launched new browser instance')
        return browser
    },

    destroy: async (browser: Browser) => {
        try {
            await browser.close()
            console.log('[BROWSER-POOL] 🔴 Closed browser instance')
        } catch (e) {
            console.warn('[BROWSER-POOL] Error closing browser:', e)
        }
    },

    validate: async (browser: Browser) => {
        try {
            return browser.connected
        } catch {
            return false
        }
    },
}

const poolOptions: genericPool.Options = {
    max: MAX_BROWSERS,
    min: 0,
    acquireTimeoutMillis: ACQUIRE_TIMEOUT_MS,
    idleTimeoutMillis: IDLE_TIMEOUT_MS,
    testOnBorrow: true, // validate browser is connected before lending
    evictionRunIntervalMillis: 60_000,
}

// Singleton pool
let _pool: genericPool.Pool<Browser> | null = null

function getPool(): genericPool.Pool<Browser> {
    if (!_pool) {
        _pool = genericPool.createPool(factory, poolOptions)
        console.log(`[BROWSER-POOL] Pool initialised (max ${MAX_BROWSERS} browsers)`)
    }
    return _pool
}

/** Borrow a browser from the pool. Must call releaseBrowser() when done. */
export async function acquireBrowser(): Promise<Browser> {
    return getPool().acquire()
}

/** Return a browser to the pool. */
export async function releaseBrowser(browser: Browser): Promise<void> {
    return getPool().release(browser)
}

/** Gracefully shut down all browser instances (call on server shutdown). */
export async function drainPool(): Promise<void> {
    if (_pool) {
        await _pool.drain()
        await _pool.clear()
        _pool = null
        console.log('[BROWSER-POOL] Pool drained')
    }
}
