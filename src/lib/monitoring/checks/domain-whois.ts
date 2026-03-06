import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export interface DomainWhoisResult {
    ok: boolean
    domain: string
    registrar: string | null
    expiresAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
    daysUntilExpiry: number | null
    isExpired: boolean
    expiryAlert: 'ok' | 'warn_30' | 'warn_15' | 'warn_7' | 'expired' | 'unknown'
    nameservers: string[]
    registrantOrg: string | null
    privacyProtected: boolean
    transferLocked: boolean
    rawSnippet: string
    error?: string
}

export async function checkDomainWhois(url: string): Promise<DomainWhoisResult> {
    const domain = new URL(url).hostname.replace(/^www\./, '')
    const blank: DomainWhoisResult = {
        ok: false, domain, registrar: null, expiresAt: null, createdAt: null,
        updatedAt: null, daysUntilExpiry: null, isExpired: false, expiryAlert: 'unknown',
        nameservers: [], registrantOrg: null, privacyProtected: false, transferLocked: false,
        rawSnippet: '',
    }

    let raw = ''
    try {
        // Use system whois if available; fallback to RDAP
        const { stdout } = await execAsync(`whois ${domain}`, { timeout: 15000 })
        raw = stdout.slice(0, 3000)
    } catch {
        // RDAP fallback (IANA)
        try {
            const res = await fetch(`https://rdap.org/domain/${domain}`, { signal: AbortSignal.timeout(10000) })
            if (res.ok) {
                const rd = await res.json()
                return parseRdap(rd, domain)
            }
        } catch { /* fall through */ }
        return { ...blank, error: 'WHOIS unavailable' }
    }

    // Parse common WHOIS fields
    const find = (patterns: RegExp[]) => {
        for (const p of patterns) {
            const m = raw.match(p)
            if (m) return m[1]?.trim() ?? null
        }
        return null
    }

    const registrar = find([/Registrar:\s*(.+)/i, /Sponsoring Registrar:\s*(.+)/i])
    const expiresRaw = find([/Expiry Date:\s*(.+)/i, /Registry Expiry Date:\s*(.+)/i, /Expiration Date:\s*(.+)/i, /paid-till:\s*(.+)/i])
    const createdRaw = find([/Creation Date:\s*(.+)/i, /Created Date:\s*(.+)/i, /created:\s*(.+)/i])
    const updatedRaw = find([/Updated Date:\s*(.+)/i, /Last Updated:\s*(.+)/i])
    const registrantOrg = find([/Registrant Organization:\s*(.+)/i, /Registrant:\s*(.+)/i])

    const nsMatches = [...raw.matchAll(/Name Server:\s*(.+)/gi)].map(m => m[1].trim().toLowerCase())
    const transferLocked = /clientTransferProhibited|serverTransferProhibited/i.test(raw)
    const privacyProtected = /privacy|redacted|GDPR|whoisguard|protected/i.test(raw)

    const expiresAt = expiresRaw ? parseDate(expiresRaw) : null
    const createdAt = createdRaw ? parseDate(createdRaw) : null
    const updatedAt = updatedRaw ? parseDate(updatedRaw) : null

    const now = new Date()
    const daysUntilExpiry = expiresAt ? Math.floor((expiresAt.getTime() - now.getTime()) / 86_400_000) : null
    const isExpired = daysUntilExpiry !== null && daysUntilExpiry < 0

    const expiryAlert = daysUntilExpiry === null ? 'unknown'
        : isExpired ? 'expired'
            : daysUntilExpiry <= 7 ? 'warn_7'
                : daysUntilExpiry <= 15 ? 'warn_15'
                    : daysUntilExpiry <= 30 ? 'warn_30'
                        : 'ok'

    return {
        ok: !isExpired && expiryAlert !== 'warn_7',
        domain, registrar, expiresAt, createdAt, updatedAt,
        daysUntilExpiry, isExpired, expiryAlert,
        nameservers: nsMatches.slice(0, 4),
        registrantOrg, privacyProtected, transferLocked,
        rawSnippet: raw.slice(0, 600),
    }
}

function parseDate(s: string): Date | null {
    const d = new Date(s.split('T')[0].replace(/\//g, '-'))
    return isNaN(d.getTime()) ? null : d
}

function parseRdap(rd: any, domain: string): DomainWhoisResult {
    const events: Array<{ eventAction: string; eventDate: string }> = rd.events ?? []
    const getEvent = (action: string) => {
        const e = events.find(ev => ev.eventAction === action)
        return e ? new Date(e.eventDate) : null
    }
    const expiresAt = getEvent('expiration')
    const createdAt = getEvent('registration')
    const updatedAt = getEvent('last changed')
    const nameservers = (rd.nameservers ?? []).map((ns: any) => ns.ldhName?.toLowerCase()).filter(Boolean)
    const ns0 = (rd.entities ?? []).find((e: any) => e.roles?.includes('registrar'))
    const registrar = ns0?.vcardArray?.[1]?.find((v: any) => v[0] === 'fn')?.[3] ?? null
    const now = new Date()
    const daysUntilExpiry = expiresAt ? Math.floor((expiresAt.getTime() - now.getTime()) / 86_400_000) : null
    const isExpired = daysUntilExpiry !== null && daysUntilExpiry < 0
    const expiryAlert = daysUntilExpiry === null ? 'unknown' : isExpired ? 'expired' : daysUntilExpiry <= 7 ? 'warn_7' : daysUntilExpiry <= 15 ? 'warn_15' : daysUntilExpiry <= 30 ? 'warn_30' : 'ok'
    return {
        ok: !isExpired, domain, registrar, expiresAt, createdAt, updatedAt,
        daysUntilExpiry, isExpired, expiryAlert, nameservers,
        registrantOrg: null, privacyProtected: false, transferLocked: false, rawSnippet: '',
    }
}
