export interface SecurityHeadersResult {
    ok: boolean
    score: number        // 0-100
    headers: {
        hsts: { present: boolean; value: string | null; note: string }
        xFrameOptions: { present: boolean; value: string | null; note: string }
        xContentTypeOptions: { present: boolean; value: string | null; note: string }
        csp: { present: boolean; value: string | null; note: string }
        referrerPolicy: { present: boolean; value: string | null; note: string }
        permissionsPolicy: { present: boolean; value: string | null; note: string }
        xXssProtection: { present: boolean; value: string | null; note: string }
    }
    missing: string[]
}

export async function checkSecurityHeaders(url: string): Promise<SecurityHeadersResult> {
    let responseHeaders: Headers = new Headers()
    try {
        const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000) })
        responseHeaders = res.headers
    } catch {
        return { ok: false, score: 0, headers: buildHeaders(new Headers()), missing: ['Fetch failed'] }
    }

    const h = buildHeaders(responseHeaders)
    const missing = Object.entries(h)
        .filter(([, v]) => !v.present)
        .map(([k]) => k)

    const score = Math.round(((Object.keys(h).length - missing.length) / Object.keys(h).length) * 100)

    return { ok: score >= 60, score, headers: h, missing }
}

function buildHeaders(h: Headers) {
    const get = (name: string) => h.get(name)
    return {
        hsts: {
            present: !!get('strict-transport-security'),
            value: get('strict-transport-security'),
            note: 'Enforces HTTPS connections',
        },
        xFrameOptions: {
            present: !!get('x-frame-options'),
            value: get('x-frame-options'),
            note: 'Prevents clickjacking',
        },
        xContentTypeOptions: {
            present: get('x-content-type-options') === 'nosniff',
            value: get('x-content-type-options'),
            note: 'Prevents MIME sniffing',
        },
        csp: {
            present: !!get('content-security-policy'),
            value: get('content-security-policy')?.slice(0, 120) ?? null,
            note: 'Restricts resource loading origins',
        },
        referrerPolicy: {
            present: !!get('referrer-policy'),
            value: get('referrer-policy'),
            note: 'Controls referrer info sent with requests',
        },
        permissionsPolicy: {
            present: !!(get('permissions-policy') || get('feature-policy')),
            value: get('permissions-policy') ?? get('feature-policy'),
            note: 'Controls browser feature access',
        },
        xXssProtection: {
            present: !!get('x-xss-protection'),
            value: get('x-xss-protection'),
            note: 'Legacy XSS protection (browsers)',
        },
    }
}
