export interface CdnDetectResult {
    ok: boolean
    provider: string | null
    cacheStatus: string | null
    cacheHit: boolean | null
    cdnLatencyMs: number | null
    originLatencyMs: number | null
    headers: Record<string, string>
    note: string
}

const CDN_SIGNATURES: Array<{ provider: string; headers: string[]; values?: RegExp }> = [
    { provider: 'Cloudflare', headers: ['cf-ray', 'cf-cache-status'] },
    { provider: 'Fastly', headers: ['x-fastly-request-id', 'fastly-restarts'] },
    { provider: 'CloudFront (AWS)', headers: ['x-amz-cf-id', 'x-amz-cf-pop'] },
    { provider: 'Akamai', headers: ['x-check-cacheable', 'akamai-grn'] },
    { provider: 'Varnish', headers: ['x-varnish', 'x-varnish-cache'] },
    { provider: 'Nginx', headers: ['x-nginx-cache'] },
    { provider: 'BunnyCDN', headers: ['bunny-request-id'] },
    { provider: 'jsDelivr', headers: ['x-jsdelivr-id'] },
    { provider: 'Sucuri', headers: ['x-sucuri-id'] },
    { provider: 'KeyCDN', headers: ['x-edge-location'] },
]

export async function checkCdnAndCache(url: string): Promise<CdnDetectResult> {
    const start = Date.now()
    let responseHeaders = new Headers()
    let cdnLatencyMs: number | null = null

    try {
        const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(8000) })
        cdnLatencyMs = Date.now() - start
        responseHeaders = res.headers
    } catch {
        return { ok: false, provider: null, cacheStatus: null, cacheHit: null, cdnLatencyMs: null, originLatencyMs: null, headers: {}, note: 'Fetch failed' }
    }

    // Detect provider
    const headerNames = [...responseHeaders.keys()]
    let provider: string | null = null
    for (const sig of CDN_SIGNATURES) {
        if (sig.headers.some(h => headerNames.includes(h.toLowerCase()))) {
            provider = sig.provider
            break
        }
    }
    // Fallback: check server header
    if (!provider) {
        const server = responseHeaders.get('server')?.toLowerCase() ?? ''
        if (server.includes('cloudflare')) provider = 'Cloudflare'
        else if (server.includes('nginx')) provider = 'Nginx'
        else if (server.includes('apache')) provider = 'Apache (no CDN detected)'
    }

    // Cache hit/miss
    const cfCache = responseHeaders.get('cf-cache-status')?.toLowerCase()
    const xCache = responseHeaders.get('x-cache')?.toLowerCase()
    const cacheStatus = cfCache ?? xCache ?? responseHeaders.get('x-varnish-cache') ?? null
    const cacheHit = cacheStatus ? (cacheStatus.includes('hit') ? true : cacheStatus.includes('miss') ? false : null) : null

    // Collect relevant headers for display
    const relevantKeys = ['cf-ray', 'cf-cache-status', 'x-cache', 'x-varnish', 'server', 'via', 'age', 'cache-control', 'x-amz-cf-id', 'x-fastly-request-id']
    const headers: Record<string, string> = {}
    for (const key of relevantKeys) {
        const val = responseHeaders.get(key)
        if (val) headers[key] = val
    }

    const note = provider
        ? `${provider} detected${cacheHit !== null ? (cacheHit ? ' — Cache HIT' : ' — Cache MISS') : ''}`
        : 'No CDN detected — likely served from origin'

    return { ok: true, provider, cacheStatus, cacheHit, cdnLatencyMs, originLatencyMs: null, headers, note }
}
