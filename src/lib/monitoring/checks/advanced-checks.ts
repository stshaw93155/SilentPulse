import dns from 'dns/promises'

/** Hreflang validation — parse <link rel="alternate" hreflang="..."> */
export interface HreflangResult {
    ok: boolean
    found: boolean
    tags: Array<{ hreflang: string; href: string; valid: boolean }>
    hasXDefault: boolean
    issues: string[]
}

export async function checkHreflang(url: string): Promise<HreflangResult> {
    const issues: string[] = []
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
        const html = await res.text()

        const regex = /<link[^>]+rel=["']alternate["'][^>]*>/gi
        const tags: Array<{ hreflang: string; href: string; valid: boolean }> = []

        let m: RegExpExecArray | null
        while ((m = regex.exec(html)) !== null) {
            const tag = m[0]
            const hreflang = tag.match(/hreflang=["']([^"']+)["']/i)?.[1]
            const href = tag.match(/href=["']([^"']+)["']/i)?.[1]
            if (hreflang && href) {
                const valid = /^[a-z]{2}(-[A-Z]{2})?$/.test(hreflang) || hreflang === 'x-default'
                if (!valid) issues.push(`Invalid hreflang value: ${hreflang}`)
                tags.push({ hreflang, href, valid })
            }
        }

        const hasXDefault = tags.some(t => t.hreflang === 'x-default')
        if (tags.length > 0 && !hasXDefault) issues.push('Missing x-default hreflang tag')

        const langs = tags.filter(t => t.hreflang !== 'x-default').map(t => t.hreflang)
        const dupes = langs.filter((l, i) => langs.indexOf(l) !== i)
        if (dupes.length) issues.push(`Duplicate hreflang values: ${[...new Set(dupes)].join(', ')}`)

        return { ok: tags.length > 0 && issues.length === 0, found: tags.length > 0, tags, hasXDefault, issues }
    } catch {
        return { ok: false, found: false, tags: [], hasXDefault: false, issues: ['Fetch failed'] }
    }
}

/** Subdomain takeover — check for known fingerprints in DNS CNAME + HTTP body */
const TAKEOVER_FINGERPRINTS: Array<{ service: string; cname: RegExp; body?: RegExp }> = [
    { service: 'GitHub Pages', cname: /github\.io/, body: /There isn't a GitHub Pages site here/ },
    { service: 'Heroku', cname: /herokudns\.com|herokuapp\.com/, body: /No such app/ },
    { service: 'Netlify', cname: /netlify\.app/, body: /Not Found - Request ID/ },
    { service: 'Vercel', cname: /vercel\.app/, body: /The deployment you're looking for doesn't exist/ },
    { service: 'Shopify', cname: /myshopify\.com|shops\.myshopify\.com/, body: /Sorry, this shop is currently unavailable/ },
    { service: 'Tumblr', cname: /tumblr\.com/, body: /Whatever you were looking for doesn't currently exist/ },
    { service: 'Fastly', cname: /fastly\.net/, body: /Fastly error: unknown domain/ },
    { service: 'AWS S3', cname: /s3\.amazonaws\.com/, body: /NoSuchBucket/ },
    { service: 'Surge.sh', cname: /surge\.sh/, body: /project not found/ },
]

export interface SubdomainTakeoverResult {
    ok: boolean
    vulnerable: boolean
    risk: 'none' | 'low' | 'medium' | 'high'
    findings: Array<{ cname: string; service: string; bodyMatch: boolean }>
}

export async function checkSubdomainTakeover(url: string): Promise<SubdomainTakeoverResult> {
    const hostname = new URL(url).hostname
    const findings: Array<{ cname: string; service: string; bodyMatch: boolean }> = []

    try {
        // Get CNAME chain
        let cnameChain: string[] = []
        try { cnameChain = await dns.resolveCname(hostname) } catch { /* no CNAME */ }

        // Fetch body to check for fingerprints
        let body = ''
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
            body = await res.text()
        } catch { /* ignore */ }

        for (const fp of TAKEOVER_FINGERPRINTS) {
            const cnameMatch = cnameChain.some(c => fp.cname.test(c))
            if (cnameMatch) {
                const bodyMatch = fp.body ? fp.body.test(body) : false
                findings.push({ cname: cnameChain[0], service: fp.service, bodyMatch })
            }
        }

        const vulnerable = findings.some(f => f.bodyMatch)
        const risk = vulnerable ? 'high' : findings.length > 0 ? 'medium' : 'none'

        return { ok: !vulnerable, vulnerable, risk, findings }
    } catch {
        return { ok: true, vulnerable: false, risk: 'none', findings: [] }
    }
}

/** Parking / placeholder page detection */
export interface ParkingDetectResult {
    ok: boolean
    isParked: boolean
    signals: string[]
    confidence: 'none' | 'low' | 'high'
}

const PARKING_PATTERNS = [
    /this domain is for sale/i,
    /買このドメイン|domain parked/i,
    /sedo\.com|godaddy\.com.*parked/i,
    /under construction/i,
    /coming soon/i,
    /buy this domain/i,
    /domain registered at/i,
    /parkingcrew\.net|bodis\.com|sav\.com/i,
    /future home of something quite cool/i,
]

export async function checkParkingDetect(url: string): Promise<ParkingDetectResult> {
    const signals: string[] = []
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
        const body = await res.text()
        for (const p of PARKING_PATTERNS) {
            if (p.test(body)) signals.push(p.source.replace(/[\/\^$|]/g, '').slice(0, 60))
        }
        const isParked = signals.length > 0
        return { ok: !isParked, isParked, signals, confidence: signals.length >= 2 ? 'high' : signals.length === 1 ? 'low' : 'none' }
    } catch {
        return { ok: true, isParked: false, signals: [], confidence: 'none' }
    }
}

/** Origin vs CDN latency comparison */
export interface OriginVsCdnResult {
    ok: boolean
    cdnLatencyMs: number
    note: string
    cdnProvider: string | null
    cacheStatus: string | null
}

export async function checkOriginVsCdn(url: string): Promise<OriginVsCdnResult> {
    const start = Date.now()
    try {
        const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(8000) })
        const cdnLatencyMs = Date.now() - start
        const cfCache = res.headers.get('cf-cache-status')
        const xCache = res.headers.get('x-cache')
        const cacheStatus = cfCache ?? xCache ?? null
        const cfRay = res.headers.get('cf-ray')
        const amzId = res.headers.get('x-amz-cf-id')
        const fastly = res.headers.get('x-fastly-request-id')
        const cdnProvider = cfRay ? 'Cloudflare' : amzId ? 'CloudFront' : fastly ? 'Fastly' : null

        return {
            ok: true,
            cdnLatencyMs,
            note: cdnProvider ? `${cdnProvider} serving — ${cdnLatencyMs}ms` : `Direct origin — ${cdnLatencyMs}ms`,
            cdnProvider,
            cacheStatus,
        }
    } catch {
        return { ok: false, cdnLatencyMs: 0, note: 'Fetch failed', cdnProvider: null, cacheStatus: null }
    }
}

/** Malware / Blacklist check via Google Safe Browsing API */
export interface MalwareCheckResult {
    ok: boolean
    safe: boolean
    threats: string[]
    checkedWith: 'google_safe_browsing' | 'unavailable'
    error?: string
}

export async function checkMalware(url: string): Promise<MalwareCheckResult> {
    const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY
    if (!apiKey) {
        return { ok: false, safe: false, threats: [], checkedWith: 'unavailable', error: 'GOOGLE_SAFE_BROWSING_API_KEY not set' }
    }

    try {
        const body = {
            client: { clientId: 'silentpulse-monitor', clientVersion: '1.0' },
            threatInfo: {
                threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
                platformTypes: ['ANY_PLATFORM'],
                threatEntryTypes: ['URL'],
                threatEntries: [{ url }],
            },
        }

        const res = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(8000),
        })

        const data = await res.json()
        const matches = data.matches ?? []
        const threats = matches.map((m: any) => m.threatType)

        return { ok: threats.length === 0, safe: threats.length === 0, threats, checkedWith: 'google_safe_browsing' }
    } catch (e: any) {
        return { ok: false, safe: false, threats: [], checkedWith: 'google_safe_browsing', error: e.message }
    }
}
