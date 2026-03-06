import dns from 'dns/promises'

export interface DnsRecordsResult {
    ok: boolean
    hostname: string
    ns?: string[]
    mx?: Array<{ priority: number; exchange: string }>
    ttl?: number
    reverseDns?: string | null
    ip?: string
    errors: string[]
}

export async function checkDnsRecords(url: string): Promise<DnsRecordsResult> {
    const hostname = new URL(url).hostname
    const errors: string[] = []

    let ns: string[] | undefined
    let mx: Array<{ priority: number; exchange: string }> | undefined
    let ttl: number | undefined
    let reverseDns: string | null | undefined
    let ip: string | undefined

    await Promise.all([
        dns.resolveNs(hostname)
            .then(r => { ns = r.sort() })
            .catch(() => errors.push('NS lookup failed')),

        dns.resolveMx(hostname)
            .then(r => { mx = r.sort((a, b) => a.priority - b.priority) })
            .catch(() => { mx = [] }),            // MX optional — not all domains have it

        dns.resolve4(hostname)
            .then(async addrs => {
                ip = addrs[0]
                // Reverse DNS (PTR)
                await dns.reverse(addrs[0])
                    .then(hosts => { reverseDns = hosts[0] ?? null })
                    .catch(() => { reverseDns = null })
            })
            .catch(() => errors.push('A record lookup failed')),
    ])

    // TTL via raw resolve (DNS lib doesn't expose TTL cleanly; we approximate)
    // Use a HEAD request to detect CDN-level caching as a proxy
    try {
        const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(5000) })
        const cacheControl = res.headers.get('cache-control') || ''
        const match = cacheControl.match(/max-age=(\d+)/)
        if (match) ttl = parseInt(match[1], 10)
    } catch { /* ignore */ }

    return { ok: errors.length === 0, hostname, ns, mx, ttl, reverseDns, ip, errors }
}
