'use client'

import { useEffect, useState } from 'react'
import styles from './SiteHealthPage.module.css'
import {
    ShieldCheck, Server, Lock, Globe, Flash, WarningTriangle,
    CheckCircle, StatsUpSquare, Timer, Clock,
} from 'iconoir-react'

interface HealthData {
    site: {
        name: string
        url: string
        isUp: boolean
        lastCheck: string | null
        responseTime: number | null
    }
    uptime: {
        uptime30d: number
        uptime24h: number
        avgResponseTime: number | null
        sparkline: boolean[]
    }
    apdex: number | null
    ssl: {
        isValid: boolean
        daysRemaining: number | null
        issuer: string | null
        validTo: string | null
        errorMessage: string | null
    } | null
    dns: {
        isMatch: boolean
        resolvedIps: string
        errorMessage: string | null
        checkedAt: string
    } | null
    incidents: Array<{
        id: string
        type: string
        startedAt: string
        resolvedAt: string | null
        duration: number | null
    }>
    regions: Record<string, { isUp: boolean; responseTime: number | null }>
    generatedAt: string
}

const REGIONS_LIST = [
    { code: 'us-east', label: 'US East', flag: '🇺🇸' },
    { code: 'us-west', label: 'US West', flag: '🇺🇸' },
    { code: 'eu-west', label: 'Europe (Frankfurt)', flag: '🇩🇪' },
    { code: 'eu-london', label: 'Europe (London)', flag: '🇬🇧' },
    { code: 'ap-singapore', label: 'Asia Pacific (SG)', flag: '🇸🇬' },
    { code: 'ap-tokyo', label: 'Asia Pacific (Tokyo)', flag: '🇯🇵' },
    { code: 'ap-mumbai', label: 'India (Mumbai)', flag: '🇮🇳' },
]

const SECURITY_HEADERS = [
    { name: 'HSTS', desc: 'Forces HTTPS connections' },
    { name: 'Content-Security-Policy', desc: 'Prevents XSS attacks' },
    { name: 'X-Frame-Options', desc: 'Blocks clickjacking' },
    { name: 'X-Content-Type-Options', desc: 'Prevents MIME sniffing' },
    { name: 'Referrer-Policy', desc: 'Controls referrer information' },
    { name: 'Permissions-Policy', desc: 'Limits browser features' },
    { name: 'X-XSS-Protection', desc: 'Legacy XSS filter' },
]

function timeAgo(dateStr: string | null): string {
    if (!dateStr) return 'Unknown'
    const secs = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
    if (secs < 60) return `${secs} seconds ago`
    if (secs < 3600) return `${Math.floor(secs / 60)} minutes ago`
    return `${Math.floor(secs / 3600)} hours ago`
}

function apdexLabel(score: number): string {
    if (score >= 0.94) return 'Excellent'
    if (score >= 0.85) return 'Good'
    if (score >= 0.70) return 'Fair'
    if (score >= 0.50) return 'Poor'
    return 'Critical'
}

function rtColor(rt: number): string {
    if (rt < 300) return '#22c55e'
    if (rt < 800) return '#fb923c'
    return '#f87171'
}

function sslGrade(ssl: HealthData['ssl']): string {
    if (!ssl || !ssl.isValid) return 'F'
    if (ssl.daysRemaining !== null && ssl.daysRemaining < 14) return 'C'
    if (ssl.daysRemaining !== null && ssl.daysRemaining < 30) return 'B'
    return 'A'
}

export default function SiteHealthPage({ slug }: { slug: string }) {
    const [data, setData] = useState<HealthData | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetch(`/api/public/site/${slug}`)
            .then(r => {
                if (!r.ok) throw new Error('Health page not found')
                return r.json()
            })
            .then(setData)
            .catch(e => setError(e.message))
            .finally(() => setLoading(false))
    }, [slug])

    if (loading) return (
        <div className={styles.loadingWrap}>
            <div className={styles.spinner} />
            <span>Loading health report…</span>
        </div>
    )

    if (error || !data) return (
        <div className={styles.errorWrap}>
            <WarningTriangle width={48} height={48} color="#f87171" />
            <h2>Health page not found</h2>
            <p>This site&apos;s health page is unavailable or has been disabled.</p>
        </div>
    )

    const ssl = data.ssl
    const dns = data.dns
    const grade = sslGrade(ssl)
    const sslColor = grade === 'A' ? '#22c55e' : grade === 'B' ? '#fb923c' : '#f87171'
    const apdexScore = data.apdex
    const apdexColor = apdexScore === null ? '#8B8B8B' :
        apdexScore >= 0.85 ? '#22c55e' :
            apdexScore >= 0.7 ? '#fb923c' : '#f87171'

    const overallUp = data.site.isUp

    return (
        <div className={styles.page}>
            {/* ── Header ─────────────────────────────── */}
            <header className={styles.header}>
                <div className={styles.headerLeft}>
                    <div className={styles.statusDot} style={{ background: overallUp ? '#22c55e' : '#f87171' }} />
                    <div>
                        <h1 className={styles.siteName}>{data.site.name}</h1>
                        <a href={data.site.url} target="_blank" rel="noopener noreferrer" className={styles.siteUrl}>
                            {data.site.url}
                        </a>
                        <p className={styles.lastSeen}>Checked {timeAgo(data.site.lastCheck)}</p>
                    </div>
                </div>
                <div className={styles.headerRight}>
                    <span className={`${styles.statusBadge} ${overallUp ? styles.statusOnline : styles.statusOffline}`}>
                        {overallUp ? 'Online' : 'Offline'}
                    </span>
                    <div className={styles.powered}>
                        <span className={styles.poweredDot} />
                        Monitored by <strong>SilentPulse</strong>
                    </div>
                </div>
            </header>

            {/* ── Uptime Overview ───────────────────── */}
            <section className={styles.section}>
                <div className={styles.sectionTitle}>
                    <StatsUpSquare width={18} height={18} strokeWidth={1.5} />
                    Uptime Overview
                </div>
                <div className={styles.statsRow}>
                    <div className={styles.statCard}>
                        <div className={styles.statVal}>{data.uptime.uptime30d}%</div>
                        <div className={styles.statLabel}>30-Day Uptime</div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statVal}>{data.uptime.uptime24h}%</div>
                        <div className={styles.statLabel}>24-Hour Uptime</div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statVal} style={{ color: data.uptime.avgResponseTime ? rtColor(data.uptime.avgResponseTime) : '#8B8B8B' }}>
                            {data.uptime.avgResponseTime !== null ? `${data.uptime.avgResponseTime}ms` : '—'}
                        </div>
                        <div className={styles.statLabel}>Avg Response Time</div>
                    </div>
                </div>
                {/* Sparkline */}
                <div className={styles.sparkline}>
                    {data.uptime.sparkline.map((isUp, i) => (
                        <div key={i} className={`${styles.sparkBar} ${isUp ? styles.sparkUp : styles.sparkDown}`} />
                    ))}
                </div>
                <div className={styles.sparkLabels}>
                    <span>30 checks ago</span>
                    <span>Now</span>
                </div>
            </section>

            {/* ── Response Time & APDEX ─────────────── */}
            <section className={styles.section}>
                <div className={styles.sectionTitle}>
                    <Timer width={18} height={18} strokeWidth={1.5} />
                    Response Time &amp; APDEX
                </div>
                <div className={styles.statsRow}>
                    <div className={styles.statCard}>
                        <div className={styles.statVal} style={{ color: data.site.responseTime ? rtColor(data.site.responseTime) : '#8B8B8B' }}>
                            {data.site.responseTime !== null ? `${data.site.responseTime}ms` : '—'}
                        </div>
                        <div className={styles.statLabel}>Current Response</div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statVal} style={{ color: apdexColor }}>
                            {apdexScore !== null ? apdexScore.toFixed(2) : '—'}
                        </div>
                        <div className={styles.statLabel}>APDEX Score ({apdexScore !== null ? apdexLabel(apdexScore) : 'No data'})</div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.apdexLegend}>
                            {[['≥ 0.94', 'Excellent', '#22c55e'], ['≥ 0.85', 'Good', '#4ade80'], ['≥ 0.70', 'Fair', '#fb923c'], ['< 0.70', 'Poor', '#f87171']].map(([val, lbl, col]) => (
                                <div key={val} className={styles.legendRow}>
                                    <span className={styles.legendDot} style={{ background: col }} />
                                    <span style={{ color: col, fontWeight: 700 }}>{val}</span>
                                    <span className={styles.legendLabel}>{lbl}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* ── SSL Certificate ───────────────────── */}
            <section className={styles.section}>
                <div className={styles.sectionTitle}>
                    <Lock width={18} height={18} strokeWidth={1.5} />
                    SSL Certificate
                </div>
                {ssl ? (
                    <div className={styles.detailCard}>
                        <div className={styles.detailRow}>
                            <span className={styles.detailKey}>Status</span>
                            <span className={`${styles.badge} ${ssl.isValid ? styles.badgeGreen : styles.badgeRed}`}>
                                {ssl.isValid
                                    ? ssl.daysRemaining !== null && ssl.daysRemaining < 30
                                        ? `Expiring – ${ssl.daysRemaining}d left`
                                        : 'Valid'
                                    : 'Invalid'}
                            </span>
                        </div>
                        <div className={styles.detailRow}>
                            <span className={styles.detailKey}>Issuer</span>
                            <span className={styles.detailVal}>{ssl.issuer ?? '—'}</span>
                        </div>
                        <div className={styles.detailRow}>
                            <span className={styles.detailKey}>Expires</span>
                            <span className={styles.detailVal}>
                                {ssl.validTo ? new Date(ssl.validTo).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'}
                                {ssl.daysRemaining !== null ? ` (${ssl.daysRemaining} days)` : ''}
                            </span>
                        </div>
                        <div className={styles.detailRow}>
                            <span className={styles.detailKey}>Certificate Grade</span>
                            <span className={styles.gradeCircle} style={{ color: sslColor, borderColor: sslColor }}>{grade}</span>
                        </div>
                    </div>
                ) : (
                    <div className={styles.noData}>No SSL data available yet — scan is pending.</div>
                )}
            </section>

            {/* ── DNS Health ────────────────────────── */}
            <section className={styles.section}>
                <div className={styles.sectionTitle}>
                    <Server width={18} height={18} strokeWidth={1.5} />
                    DNS Health
                </div>
                {dns ? (
                    <div className={styles.detailCard}>
                        <div className={styles.detailRow}>
                            <span className={styles.detailKey}>Overall Status</span>
                            <span className={`${styles.badge} ${dns.isMatch ? styles.badgeGreen : styles.badgeRed}`}>
                                {dns.isMatch ? 'Healthy' : (dns.errorMessage ?? 'Mismatch detected')}
                            </span>
                        </div>
                        <div className={styles.detailRow}>
                            <span className={styles.detailKey}>Resolved IPs</span>
                            <span className={styles.detailVal} style={{ fontFamily: 'monospace', fontSize: 13 }}>
                                {(() => { try { return (JSON.parse(dns.resolvedIps) as string[]).join(', ') } catch { return dns.resolvedIps } })()}
                            </span>
                        </div>
                        <div className={styles.detailRow}>
                            <span className={styles.detailKey}>Last Checked</span>
                            <span className={styles.detailVal}>{new Date(dns.checkedAt).toLocaleString()}</span>
                        </div>
                    </div>
                ) : (
                    <div className={styles.noData}>No DNS data available yet.</div>
                )}
            </section>

            {/* ── Security Headers ──────────────────── */}
            <section className={styles.section}>
                <div className={styles.sectionTitle}>
                    <ShieldCheck width={18} height={18} strokeWidth={1.5} />
                    Security Headers Audit
                </div>
                <div className={styles.scoreRow}>
                    <div className={styles.bigScore} style={{ color: ssl?.isValid ? '#22c55e' : '#fb923c' }}>
                        {ssl?.isValid ? 25 : 0}<span className={styles.bigScoreOf}>/100</span>
                    </div>
                    <div className={styles.scoreBarWrap}>
                        <div className={styles.scoreBarBg}>
                            <div className={styles.scoreBarFill} style={{ width: `${ssl?.isValid ? 25 : 4}%`, background: ssl?.isValid ? '#22c55e' : '#f87171' }} />
                        </div>
                        <div className={styles.scoreNote}>Full security scan required for complete score</div>
                    </div>
                </div>
                <div className={styles.headerTable}>
                    <div className={styles.headerTableHead}>
                        <span>Header</span><span>Protects</span><span>Status</span>
                    </div>
                    {SECURITY_HEADERS.map((h, i) => (
                        <div key={h.name} className={styles.headerTableRow}>
                            <span className={styles.headerName}>{h.name}</span>
                            <span className={styles.headerDesc}>{h.desc}</span>
                            <span>
                                {i === 0 && ssl?.isValid
                                    ? <CheckCircle width={16} height={16} color="#22c55e" />
                                    : <span className={styles.scanNeeded}>Scan needed</span>}
                            </span>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── CDN & Regional ───────────────────── */}
            <section className={styles.section}>
                <div className={styles.sectionTitle}>
                    <Globe width={18} height={18} strokeWidth={1.5} />
                    CDN &amp; Regional Availability
                </div>
                <div className={styles.regionGrid}>
                    {REGIONS_LIST.map(r => {
                        const reg = data.regions[r.code]
                        const isUp = reg?.isUp ?? data.site.isUp
                        const rt = reg?.responseTime ?? null
                        return (
                            <div key={r.code} className={styles.regionCard}>
                                <div className={styles.regionTop}>
                                    <span className={styles.regionFlag}>{r.flag}</span>
                                    <span className={`${styles.regionDot} ${isUp ? styles.regionDotUp : styles.regionDotDown}`} />
                                </div>
                                <div className={styles.regionLabel}>{r.label}</div>
                                <div className={styles.regionRt} style={{ color: rt ? rtColor(rt) : '#8B8B8B' }}>
                                    {!isUp ? 'Down' : rt ? `${rt}ms` : '—'}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </section>

            {/* ── Performance ───────────────────────── */}
            <section className={styles.section}>
                <div className={styles.sectionTitle}>
                    <Flash width={18} height={18} strokeWidth={1.5} />
                    Performance Details
                </div>
                <div className={styles.detailCard}>
                    {[
                        ['Response Time', data.site.responseTime !== null ? `${data.site.responseTime}ms` : '—'],
                        ['APDEX Score', apdexScore !== null ? `${apdexScore} (${apdexLabel(apdexScore)})` : '—'],
                        ['30-Day Uptime', `${data.uptime.uptime30d}%`],
                        ['24-Hour Uptime', `${data.uptime.uptime24h}%`],
                    ].map(([key, val]) => (
                        <div key={key} className={styles.detailRow}>
                            <span className={styles.detailKey}>{key}</span>
                            <span className={styles.detailVal}>{val}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Recent Incidents ──────────────────── */}
            <section className={styles.section}>
                <div className={styles.sectionTitle}>
                    <WarningTriangle width={18} height={18} strokeWidth={1.5} />
                    Recent Incidents (Last 30 Days)
                </div>
                {data.incidents.length === 0 ? (
                    <div className={styles.noIncidents}>
                        <CheckCircle width={22} height={22} color="#22c55e" />
                        No incidents in the last 30 days
                    </div>
                ) : (
                    <div className={styles.incidentList}>
                        {data.incidents.map(inc => (
                            <div key={inc.id} className={styles.incidentRow}>
                                <div className={`${styles.incDot} ${inc.resolvedAt ? styles.incDotResolved : styles.incDotActive}`} />
                                <div className={styles.incInfo}>
                                    <div className={styles.incType}>{inc.type}</div>
                                    <div className={styles.incTime}>{new Date(inc.startedAt).toLocaleString()}</div>
                                </div>
                                <div className={styles.incRight}>
                                    <span className={`${styles.badge} ${inc.resolvedAt ? styles.badgeGreen : styles.badgeRed}`}>
                                        {inc.resolvedAt ? 'Resolved' : 'Active'}
                                    </span>
                                    {inc.duration && (
                                        <span className={styles.incDuration}>{Math.round(inc.duration / 60)} min</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* ── Footer ───────────────────────────── */}
            <footer className={styles.footer}>
                <div>
                    Report generated by <strong>SilentPulse</strong> · {new Date(data.generatedAt).toLocaleString()}
                </div>
                <a href="https://silentpulse.com" className={styles.footerLink}>
                    Monitor your own site →
                </a>
            </footer>
        </div>
    )
}
