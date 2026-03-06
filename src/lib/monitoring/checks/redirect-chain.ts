export interface RedirectChainResult {
    ok: boolean
    finalUrl: string
    hops: Array<{ url: string; status: number; location: string | null }>
    chainLength: number
    hasLoop: boolean
    crossesDomain: boolean
    originalDomain: string
    finalDomain: string
}

export async function checkRedirectChain(url: string): Promise<RedirectChainResult> {
    const hops: Array<{ url: string; status: number; location: string | null }> = []
    const seen = new Set<string>()
    const originalDomain = new URL(url).hostname
    let current = url
    let hasLoop = false

    for (let i = 0; i < 15; i++) {
        if (seen.has(current)) { hasLoop = true; break }
        seen.add(current)

        try {
            const res = await fetch(current, {
                method: 'HEAD',
                redirect: 'manual',
                signal: AbortSignal.timeout(5000),
            })
            const location = res.headers.get('location')
            hops.push({ url: current, status: res.status, location })

            if (res.status >= 300 && res.status < 400 && location) {
                // Resolve relative location URLs
                current = new URL(location, current).href
            } else {
                break
            }
        } catch (e: any) {
            hops.push({ url: current, status: 0, location: null })
            break
        }
    }

    const finalUrl = hops[hops.length - 1]?.url ?? url
    const finalDomain = (() => { try { return new URL(finalUrl).hostname } catch { return finalUrl } })()

    return {
        ok: !hasLoop && hops.length <= 5,
        finalUrl,
        hops,
        chainLength: hops.length,
        hasLoop,
        crossesDomain: originalDomain !== finalDomain,
        originalDomain,
        finalDomain,
    }
}
