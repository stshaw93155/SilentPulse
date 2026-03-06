export interface MixedContentResult {
    ok: boolean
    isHttps: boolean
    insecureAssets: Array<{ type: string; url: string }>
    totalInsecure: number
}

export interface CorsResult {
    ok: boolean
    allowOrigin: string | null
    allowMethods: string | null
    allowHeaders: string | null
    isOpen: boolean        // true if ACAO: *
    note: string
}

export interface OpenRedirectResult {
    ok: boolean
    tested: Array<{ param: string; redirected: boolean; location: string | null }>
    vulnerable: boolean
}

export interface CanonicalResult {
    ok: boolean
    canonical: string | null
    selfReferencing: boolean   // canonical == page URL
    missing: boolean
    note: string
}

export interface AssetHealthResult {
    ok: boolean
    totalImages: number
    broken: Array<{ url: string; status: number }>
    brokenCount: number
}

// ── Mixed Content ────────────────────────────────────────────────────────────
export async function checkMixedContent(url: string): Promise<MixedContentResult> {
    const isHttps = url.startsWith('https://')
    if (!isHttps) return { ok: true, isHttps: false, insecureAssets: [], totalInsecure: 0 }

    let html = ''
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
        html = await res.text()
    } catch {
        return { ok: false, isHttps, insecureAssets: [], totalInsecure: 0 }
    }

    const insecureAssets: Array<{ type: string; url: string }> = []

    const patterns: Array<{ regex: RegExp; type: string }> = [
        { regex: /<img[^>]+src=["']http:\/\/([^"']+)["']/gi, type: 'image' },
        { regex: /<script[^>]+src=["']http:\/\/([^"']+)["']/gi, type: 'script' },
        { regex: /<link[^>]+href=["']http:\/\/([^"']+)["']/gi, type: 'stylesheet' },
        { regex: /<iframe[^>]+src=["']http:\/\/([^"']+)["']/gi, type: 'iframe' },
    ]

    for (const { regex, type } of patterns) {
        let match
        while ((match = regex.exec(html)) !== null) {
            insecureAssets.push({ type, url: `http://${match[1]}` })
        }
    }

    return { ok: insecureAssets.length === 0, isHttps, insecureAssets: insecureAssets.slice(0, 20), totalInsecure: insecureAssets.length }
}

// ── CORS Check ───────────────────────────────────────────────────────────────
export async function checkCors(url: string): Promise<CorsResult> {
    try {
        const res = await fetch(url, {
            method: 'OPTIONS',
            headers: { 'Origin': 'https://test-cors-checker.example.com', 'Access-Control-Request-Method': 'GET' },
            signal: AbortSignal.timeout(8000),
        })
        const allowOrigin = res.headers.get('access-control-allow-origin')
        const allowMethods = res.headers.get('access-control-allow-methods')
        const allowHeaders = res.headers.get('access-control-allow-headers')
        const isOpen = allowOrigin === '*'

        return {
            ok: true,
            allowOrigin,
            allowMethods,
            allowHeaders,
            isOpen,
            note: isOpen ? '⚠️ Open CORS — any origin allowed' : allowOrigin ? `✅ CORS restricted to: ${allowOrigin}` : 'No CORS headers present',
        }
    } catch {
        return { ok: false, allowOrigin: null, allowMethods: null, allowHeaders: null, isOpen: false, note: 'CORS check failed' }
    }
}

// ── Open Redirect ────────────────────────────────────────────────────────────
export async function checkOpenRedirect(url: string): Promise<OpenRedirectResult> {
    const externalTarget = 'https://evil-redirect-test.example.com'
    const params = ['redirect', 'url', 'next', 'return', 'goto', 'destination']
    const tested: Array<{ param: string; redirected: boolean; location: string | null }> = []

    await Promise.all(params.slice(0, 4).map(async param => {
        const testUrl = `${url}?${param}=${encodeURIComponent(externalTarget)}`
        try {
            const res = await fetch(testUrl, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(4000) })
            const location = res.headers.get('location')
            const redirected = (res.status >= 300 && res.status < 400) && !!location && location.includes('evil-redirect-test')
            tested.push({ param, redirected, location })
        } catch {
            tested.push({ param, redirected: false, location: null })
        }
    }))

    return { ok: !tested.some(t => t.redirected), tested, vulnerable: tested.some(t => t.redirected) }
}

// ── Canonical Tag ────────────────────────────────────────────────────────────
export async function checkCanonical(url: string): Promise<CanonicalResult> {
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
        const html = await res.text()
        const match = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)
            || html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i)
        const canonical = match?.[1] ?? null
        const selfReferencing = !!canonical && (canonical === url || canonical === url.replace(/\/$/, ''))

        return {
            ok: !!canonical,
            canonical,
            selfReferencing,
            missing: !canonical,
            note: !canonical ? '⚠️ No canonical tag — duplicate content risk' :
                selfReferencing ? '✅ Self-referencing canonical (correct)' :
                    `ℹ️ Points to: ${canonical}`,
        }
    } catch {
        return { ok: false, canonical: null, selfReferencing: false, missing: true, note: 'Fetch failed' }
    }
}

// ── Asset Health (images) ─────────────────────────────────────────────────────
export async function checkAssetHealth(url: string): Promise<AssetHealthResult> {
    let html = ''
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
        html = await res.text()
    } catch {
        return { ok: false, totalImages: 0, broken: [], brokenCount: 0 }
    }

    const origin = new URL(url).origin
    const imgUrls: string[] = []
    const regex = /<img[^>]+src=["']([^"']+)["']/gi
    let m
    while ((m = regex.exec(html)) !== null) {
        try {
            imgUrls.push(new URL(m[1], origin).href)
        } catch { /* skip invalid */ }
    }

    const unique = [...new Set(imgUrls)].slice(0, 30)
    const broken: Array<{ url: string; status: number }> = []

    await Promise.all(unique.map(async imgUrl => {
        try {
            const r = await fetch(imgUrl, { method: 'HEAD', signal: AbortSignal.timeout(5000) })
            if (r.status >= 400) broken.push({ url: imgUrl, status: r.status })
        } catch {
            broken.push({ url: imgUrl, status: 0 })
        }
    }))

    return { ok: broken.length === 0, totalImages: unique.length, broken, brokenCount: broken.length }
}
