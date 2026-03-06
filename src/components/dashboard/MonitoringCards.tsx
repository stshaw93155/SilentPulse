'use client'

import { useEffect, useState } from 'react'

// ─── Interfaces ──────────────────────────────────────────────
interface SslCheck {
    isValid: boolean
    daysRemaining: number | null
    issuer: string | null
    validFrom: string | null
    validTo: string | null
    errorMessage: string | null
    checkedAt: string
}

interface DnsCheck {
    resolvedIps: string      // JSON array string
    expectedIps: string | null
    isMatch: boolean
    resolveTimeMs: number | null
    errorMessage: string | null
    checkedAt: string
}

interface ApdexScore {
    score: number
    satisfied: number
    tolerating: number
    frustrated: number
    total: number
    periodStart: string
}

// ─── Helpers ─────────────────────────────────────────────────
function fmt(d: string | null) {
    if (!d) return '—'
    return new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
function sslColor(days: number | null, isValid: boolean) {
    if (!isValid || days === null) return '#ef4444'
    if (days <= 7) return '#ef4444'
    if (days <= 30) return '#f59e0b'
    return '#22c55e'
}
function apdexColor(score: number) {
    if (score >= 0.9) return '#22c55e'
    if (score >= 0.7) return '#f59e0b'
    return '#ef4444'
}
function apdexLabel(score: number) {
    if (score >= 0.9) return 'Excellent'
    if (score >= 0.7) return 'Good'
    if (score >= 0.5) return 'Fair'
    return 'Poor'
}

const cardBase: React.CSSProperties = {
    background: '#fff',
    borderRadius: 16,
    border: '1px solid #e2e8f0',
    padding: '16px 20px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
    minHeight: 100,
}
const labelStyle: React.CSSProperties = { fontSize: '0.65rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }
const valueStyle: React.CSSProperties = { fontSize: '0.82rem', fontWeight: 600, color: '#0f172a' }
const rowStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }

// Loading skeleton
function Skeleton() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
            {[80, 60, 70].map((w, i) => (
                <div key={i} style={{
                    height: 12, borderRadius: 6, width: `${w}%`,
                    background: 'linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)',
                    backgroundSize: '200% 100%',
                    animation: 'shimmer 1.5s infinite',
                }} />
            ))}
            <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
        </div>
    )
}

// ─── SSL Card ─────────────────────────────────────────────────
export function SslCard({ ssl: initialSsl, websiteId }: { ssl?: SslCheck | null; websiteId?: string }) {
    const [ssl, setSsl] = useState<SslCheck | null>(initialSsl ?? null)
    const [loading, setLoading] = useState(!initialSsl && !!websiteId)

    useEffect(() => {
        if (!websiteId || initialSsl) return
        fetch(`/api/websites/${websiteId}/ssl-status`)
            .then(r => r.json())
            .then(d => { if (!d.error) setSsl(d) })
            .catch(console.error)
            .finally(() => setLoading(false))
    }, [websiteId, initialSsl])

    const color = ssl ? sslColor(ssl.daysRemaining, ssl.isValid) : '#94a3b8'

    return (
        <div style={cardBase}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, transition: 'background 0.3s' }} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>SSL Certificate</span>
                {ssl && (
                    <span style={{ marginLeft: 'auto', fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: `${color}18`, color }}>
                        {ssl.isValid
                            ? ssl.daysRemaining !== null ? `${ssl.daysRemaining}d remaining` : 'Valid'
                            : 'Invalid'}
                    </span>
                )}
            </div>

            {loading ? <Skeleton /> : !ssl ? (
                <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: 0 }}>No SSL check yet</p>
            ) : (
                <>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Issuer</span>
                        <span style={{ ...valueStyle, maxWidth: 180, textAlign: 'right', fontSize: '0.72rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ssl.issuer || '—'}</span>
                    </div>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Valid until</span>
                        <span style={valueStyle}>{fmt(ssl.validTo)}</span>
                    </div>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Valid from</span>
                        <span style={valueStyle}>{fmt(ssl.validFrom)}</span>
                    </div>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Checked</span>
                        <span style={valueStyle}>{fmt(ssl.checkedAt)}</span>
                    </div>
                    {ssl.errorMessage && (
                        <div style={{ marginTop: 8, padding: '6px 10px', background: 'rgba(239,68,68,0.06)', borderRadius: 8, fontSize: '0.7rem', color: '#dc2626' }}>
                            {ssl.errorMessage}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

// ─── DNS Card ─────────────────────────────────────────────────
export function DnsCard({ dns: initialDns, websiteId }: { dns?: DnsCheck | null; websiteId?: string }) {
    const [dns, setDns] = useState<DnsCheck | null>(initialDns ?? null)
    const [loading, setLoading] = useState(!initialDns && !!websiteId)

    useEffect(() => {
        if (!websiteId || initialDns) return
        fetch(`/api/websites/${websiteId}/dns-status`)
            .then(r => r.json())
            .then(d => { if (!d.error) setDns(d) })
            .catch(console.error)
            .finally(() => setLoading(false))
    }, [websiteId, initialDns])

    const color = !dns ? '#94a3b8' : dns.isMatch ? '#22c55e' : '#ef4444'
    const ips: string[] = dns?.resolvedIps ? (() => { try { return JSON.parse(dns.resolvedIps) } catch { return [] } })() : []

    return (
        <div style={cardBase}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, transition: 'background 0.3s' }} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>DNS Resolution</span>
                {dns && (
                    <span style={{ marginLeft: 'auto', fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: `${color}18`, color }}>
                        {dns.errorMessage ? 'Error' : dns.isMatch ? 'Match' : '⚠ Mismatch'}
                    </span>
                )}
            </div>

            {loading ? <Skeleton /> : !dns ? (
                <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: 0 }}>No DNS check yet</p>
            ) : (
                <>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Resolved IPs</span>
                        <span style={{ ...valueStyle, fontSize: '0.72rem', fontFamily: 'monospace' }}>{ips.join(', ') || '—'}</span>
                    </div>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Resolve time</span>
                        <span style={valueStyle}>{dns.resolveTimeMs !== null ? `${dns.resolveTimeMs}ms` : '—'}</span>
                    </div>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Status</span>
                        <span style={{ ...valueStyle, color }}>{dns.isMatch ? '✅ IPs match baseline' : '⚠️ Mismatch'}</span>
                    </div>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Checked</span>
                        <span style={valueStyle}>{fmt(dns.checkedAt)}</span>
                    </div>
                    {!dns.isMatch && !dns.errorMessage && (
                        <div style={{ marginTop: 8, padding: '6px 10px', background: 'rgba(239,68,68,0.06)', borderRadius: 8, fontSize: '0.7rem', color: '#dc2626' }}>
                            ⚠️ IP addresses changed — possible DNS propagation or hijacking
                        </div>
                    )}
                    {dns.errorMessage && (
                        <div style={{ marginTop: 8, padding: '6px 10px', background: 'rgba(239,68,68,0.06)', borderRadius: 8, fontSize: '0.7rem', color: '#dc2626' }}>
                            {dns.errorMessage}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

// ─── Apdex Card ───────────────────────────────────────────────
export function ApdexCard({ apdex: initialApdex, websiteId }: { apdex?: ApdexScore | null; websiteId?: string }) {
    const [apdex, setApdex] = useState<ApdexScore | null>(initialApdex ?? null)
    const [loading, setLoading] = useState(!initialApdex && !!websiteId)
    const [noData, setNoData] = useState(false)

    useEffect(() => {
        if (!websiteId || initialApdex) return
        fetch(`/api/websites/${websiteId}/apdex-status`)
            .then(r => r.json())
            .then(d => {
                if (d.noData) { setNoData(true); return }
                if (!d.error) setApdex(d)
            })
            .catch(console.error)
            .finally(() => setLoading(false))
    }, [websiteId, initialApdex])

    const color = apdex ? apdexColor(apdex.score) : '#94a3b8'
    const label = apdex ? apdexLabel(apdex.score) : '—'

    return (
        <div style={cardBase}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, transition: 'background 0.3s' }} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Apdex Score</span>
                {apdex && (
                    <span style={{ marginLeft: 'auto', fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: `${color}18`, color }}>
                        {label}
                    </span>
                )}
            </div>

            {loading ? <Skeleton /> : !apdex ? (
                <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: 0 }}>
                    {noData ? 'No uptime data yet — will populate after first monitoring check' : 'No data yet'}
                </p>
            ) : (
                <>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
                        <span style={{ fontSize: '2rem', fontWeight: 800, color, lineHeight: 1 }}>{apdex.score.toFixed(2)}</span>
                        <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>/ 1.00</span>
                    </div>
                    <div style={{ display: 'flex', borderRadius: 6, overflow: 'hidden', height: 6, marginBottom: 8 }}>
                        <div style={{ flex: apdex.satisfied || 0.001, background: '#22c55e' }} />
                        <div style={{ flex: apdex.tolerating || 0.001, background: '#f59e0b' }} />
                        <div style={{ flex: apdex.frustrated || 0.001, background: '#ef4444' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#94a3b8', marginBottom: 8 }}>
                        <span>🟢 {apdex.satisfied} fast</span>
                        <span>🟡 {apdex.tolerating} ok</span>
                        <span>🔴 {apdex.frustrated} slow</span>
                    </div>
                    <div style={{ ...rowStyle, marginBottom: 0 }}>
                        <span style={labelStyle}>Based on</span>
                        <span style={valueStyle}>{apdex.total} checks (24h)</span>
                    </div>
                </>
            )}
        </div>
    )
}
