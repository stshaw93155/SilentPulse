'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
    ShieldCheck, Globe2, Zap, Link2, Activity,
    CheckCircle2, XCircle, Clock, TrendingUp, TrendingDown,
    AlertTriangle, Server, Wifi
} from '@/lib/icons'
import styles from './OverviewMetrics.module.css'

interface Site {
    id: string
    name: string
    url: string
    isUp: boolean
    responseTime: number | null
    brokenLinksCount: number
    hasActiveIncident: boolean
    lastCheck: Date | null
}

interface Props {
    websites: Site[]
    stats: {
        totalWebsites: number
        websitesUp: number
        websitesDown: number
        totalBrokenLinks: number
        activeIncidents: number
        overallUptime: number
    }
}

function rtGrade(ms: number): { label: string; color: string } {
    if (ms < 300) return { label: 'Fast', color: '#22c55e' }
    if (ms < 800) return { label: 'Good', color: '#84cc16' }
    if (ms < 2000) return { label: 'Slow', color: '#f59e0b' }
    return { label: 'Poor', color: '#ef4444' }
}

function MiniDonut({ pct, color, size = 48 }: { pct: number; color: string; size?: number }) {
    const r = (size - 10) / 2
    const circ = 2 * Math.PI * r
    const filled = (pct / 100) * circ
    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={8} />
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={8}
                strokeDasharray={`${filled} ${circ - filled}`} strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 0.8s ease' }} />
        </svg>
    )
}

function UptimeBar({ pct }: { pct: number }) {
    const color = pct >= 99 ? '#22c55e' : pct >= 95 ? '#f59e0b' : '#ef4444'
    return (
        <div className={styles.miniBarTrack}>
            <div className={styles.miniBarFill} style={{ width: `${pct}%`, background: color }} />
        </div>
    )
}

export default function OverviewMetrics({ websites, stats }: Props) {
    const [siteMetrics, setSiteMetrics] = useState<Record<string, any>>({})
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!websites.length) { setLoading(false); return }
        let ok = true
        Promise.all(
            websites.map(async (site) => {
                const [ssl, dns, apdex] = await Promise.all([
                    fetch(`/api/websites/${site.id}/ssl-status`).then(r => r.json()).catch(() => null),
                    fetch(`/api/websites/${site.id}/dns-status`).then(r => r.json()).catch(() => null),
                    fetch(`/api/websites/${site.id}/apdex-status`).then(r => r.json()).catch(() => null),
                ])
                return { id: site.id, ssl, dns, apdex }
            })
        ).then(results => {
            if (!ok) return
            const m: Record<string, any> = {}
            results.forEach(r => { m[r.id] = r })
            setSiteMetrics(m)
            setLoading(false)
        })
        return () => { ok = false }
    }, [websites.map(w => w.id).join(',')])

    if (!websites.length) return null

    const sslValid = Object.values(siteMetrics).filter((m: any) => m?.ssl?.isValid).length
    const sslInvalid = Object.values(siteMetrics).filter((m: any) => m?.ssl && !m.ssl.isValid).length
    const dnsOk = Object.values(siteMetrics).filter((m: any) => m?.dns?.isMatch).length
    const avgApdexScores = Object.values(siteMetrics).map((m: any) => m?.apdex?.score).filter(Boolean) as number[]
    const avgApdex = avgApdexScores.length ? (avgApdexScores.reduce((a, b) => a + b, 0) / avgApdexScores.length) : null
    const avgRt = websites.filter(w => w.responseTime).reduce((a, w) => a + (w.responseTime || 0), 0) / (websites.filter(w => w.responseTime).length || 1)
    const maxRt = Math.max(...websites.map(w => w.responseTime || 0), 1)

    return (
        <div className={styles.root}>

            {/* ══ Top Metric Strip ════════════════════════════════════ */}
            <div className={styles.metricStrip}>

                {/* Uptime */}
                <div className={styles.metricTile}>
                    <div className={styles.tileLeft}>
                        <div className={styles.tileIconWrap} style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e' }}>
                            <Activity size={18} />
                        </div>
                        <div>
                            <span className={styles.tileVal} style={{ color: stats.overallUptime >= 99 ? '#22c55e' : stats.overallUptime >= 95 ? '#f59e0b' : '#ef4444' }}>
                                {stats.overallUptime}<span className={styles.tileUnit}>%</span>
                            </span>
                            <span className={styles.tileLabel}>Uptime · 24h</span>
                            <UptimeBar pct={stats.overallUptime} />
                        </div>
                    </div>
                    <div className={styles.tileRight}>
                        <MiniDonut pct={stats.overallUptime} color={stats.overallUptime >= 99 ? '#22c55e' : '#f59e0b'} />
                    </div>
                </div>

                {/* Avg Response Time */}
                <div className={styles.metricTile}>
                    <div className={styles.tileLeft}>
                        <div className={styles.tileIconWrap} style={{ background: 'rgba(99,102,241,0.12)', color: '#6366f1' }}>
                            <Zap size={18} />
                        </div>
                        <div>
                            <span className={styles.tileVal} style={{ color: avgRt > 0 ? rtGrade(avgRt).color : '#94a3b8' }}>
                                {avgRt > 0 ? Math.round(avgRt) : '—'}<span className={styles.tileUnit}>ms</span>
                            </span>
                            <span className={styles.tileLabel}>Avg Response</span>
                            <div className={styles.tileTag} style={{ color: avgRt > 0 ? rtGrade(avgRt).color : '#94a3b8', borderColor: `${avgRt > 0 ? rtGrade(avgRt).color : '#e5e7eb'}33` }}>
                                {avgRt > 0 ? rtGrade(avgRt).label : 'No data'}
                            </div>
                        </div>
                    </div>
                    <div className={styles.tileRight}>
                        <MiniDonut pct={Math.max(0, 100 - (avgRt / 3000) * 100)} color={avgRt > 0 ? rtGrade(avgRt).color : '#e5e7eb'} />
                    </div>
                </div>

                {/* SSL */}
                <div className={styles.metricTile}>
                    <div className={styles.tileLeft}>
                        <div className={styles.tileIconWrap} style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                            <ShieldCheck size={18} />
                        </div>
                        <div>
                            <span className={styles.tileVal} style={{ color: sslInvalid > 0 ? '#ef4444' : '#10b981' }}>
                                {loading ? '…' : sslValid}<span className={styles.tileUnit}>/{websites.length}</span>
                            </span>
                            <span className={styles.tileLabel}>SSL Valid</span>
                            {!loading && sslInvalid > 0 && (
                                <div className={styles.tileTag} style={{ color: '#ef4444', borderColor: '#fecaca' }}>
                                    {sslInvalid} invalid
                                </div>
                            )}
                        </div>
                    </div>
                    <div className={styles.tileRight}>
                        <MiniDonut pct={loading ? 0 : (sslValid / websites.length) * 100} color={sslInvalid > 0 ? '#ef4444' : '#10b981'} />
                    </div>
                </div>

                {/* DNS */}
                <div className={styles.metricTile}>
                    <div className={styles.tileLeft}>
                        <div className={styles.tileIconWrap} style={{ background: 'rgba(139,92,246,0.12)', color: '#8b5cf6' }}>
                            <Globe2 size={18} />
                        </div>
                        <div>
                            <span className={styles.tileVal} style={{ color: '#8b5cf6' }}>
                                {loading ? '…' : dnsOk}<span className={styles.tileUnit}>/{websites.length}</span>
                            </span>
                            <span className={styles.tileLabel}>DNS Healthy</span>
                            {!loading && avgApdex !== null && (
                                <div className={styles.tileTag} style={{ color: '#f59e0b', borderColor: '#fde68a' }}>
                                    Apdex {avgApdex.toFixed(2)}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className={styles.tileRight}>
                        <MiniDonut pct={loading ? 0 : (dnsOk / websites.length) * 100} color="#8b5cf6" />
                    </div>
                </div>

                {/* Broken Links */}
                <div className={styles.metricTile}>
                    <div className={styles.tileLeft}>
                        <div className={styles.tileIconWrap} style={{ background: stats.totalBrokenLinks > 0 ? 'rgba(239,68,68,0.12)' : 'rgba(34,197,94,0.12)', color: stats.totalBrokenLinks > 0 ? '#ef4444' : '#22c55e' }}>
                            <Link2 size={18} />
                        </div>
                        <div>
                            <span className={styles.tileVal} style={{ color: stats.totalBrokenLinks > 0 ? '#ef4444' : '#22c55e' }}>
                                {stats.totalBrokenLinks}
                            </span>
                            <span className={styles.tileLabel}>Broken Links</span>
                            <div className={styles.tileTag} style={{ color: stats.totalBrokenLinks > 0 ? '#ef4444' : '#22c55e', borderColor: stats.totalBrokenLinks > 0 ? '#fecaca' : '#bbf7d0' }}>
                                {websites.filter(w => w.brokenLinksCount === 0).length} sites clean
                            </div>
                        </div>
                    </div>
                    <div className={styles.tileRight}>
                        <MiniDonut pct={websites.length > 0 ? (websites.filter(w => w.brokenLinksCount === 0).length / websites.length) * 100 : 0} color={stats.totalBrokenLinks > 0 ? '#ef4444' : '#22c55e'} />
                    </div>
                </div>
            </div>

            {/* ══ Site Health Table ════════════════════════════════════ */}
            <div className={styles.tableWrap}>
                <div className={styles.tableTopBar}>
                    <span className={styles.tableTitle}>Site Health Overview</span>
                    <span className={styles.tableMeta}>{websites.length} monitored sites</span>
                </div>

                {/* Header */}
                <div className={styles.tableHead}>
                    <span>Website</span>
                    <span>Status</span>
                    <span>Response Time</span>
                    <span>SSL</span>
                    <span>DNS</span>
                    <span>Apdex</span>
                    <span>Broken Links</span>
                </div>

                {/* Rows */}
                <div className={styles.tableBody}>
                    {websites.map((site, i) => {
                        const m = siteMetrics[site.id]
                        const ssl = m?.ssl; const dns = m?.dns; const apdex = m?.apdex
                        const rt = site.responseTime
                        const { color: rtC, label: rtL } = rt ? rtGrade(rt) : { color: '#94a3b8', label: '' }
                        const rtPct = rt ? Math.min((rt / maxRt) * 100, 100) : 0
                        const sslDays = ssl?.daysRemaining
                        const sslColor = !ssl ? '#94a3b8' : !ssl.isValid ? '#ef4444' : sslDays < 14 ? '#f59e0b' : '#22c55e'
                        const apdexColor = !apdex || apdex.noData ? '#94a3b8' : apdex.score >= 0.9 ? '#22c55e' : apdex.score >= 0.7 ? '#f59e0b' : '#ef4444'

                        return (
                            <Link key={site.id} href={`/dashboard/websites/${site.id}`} className={styles.tableRow} style={{ animationDelay: `${i * 40}ms` }}>
                                {/* Name */}
                                <span className={styles.siteNameCell}>
                                    <span className={`${styles.pulse} ${site.isUp ? styles.pulseGreen : styles.pulseRed}`} />
                                    <span>
                                        <strong>{site.name}</strong>
                                        <em>{site.url.replace(/^https?:\/\//, '').slice(0, 32)}</em>
                                    </span>
                                </span>

                                {/* Status */}
                                <span>
                                    <span className={`${styles.statusBadge} ${site.isUp ? styles.badgeUp : styles.badgeDown}`}>
                                        {site.isUp ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                                        {site.isUp ? 'Online' : 'Down'}
                                    </span>
                                </span>

                                {/* Response Time */}
                                <span className={styles.rtCell}>
                                    <span style={{ fontWeight: 700, color: rtC, fontSize: '0.8rem' }}>{rt ? `${rt}ms` : '—'}</span>
                                    {rt && (
                                        <div className={styles.rtMiniBar}>
                                            <div style={{ width: `${rtPct}%`, background: rtC, height: '100%', borderRadius: 99, transition: 'width 0.7s ease' }} />
                                        </div>
                                    )}
                                </span>

                                {/* SSL */}
                                <span className={styles.monospace}>
                                    {loading ? <span className={styles.shimmer} /> :
                                        ssl ? <span style={{ color: sslColor, fontWeight: 700, fontSize: '0.8rem' }}>
                                            {ssl.isValid ? (sslDays !== null ? `${sslDays}d` : '✅') : '❌ Invalid'}
                                        </span> : <span className={styles.dash}>—</span>}
                                </span>

                                {/* DNS */}
                                <span>
                                    {loading ? <span className={styles.shimmer} /> :
                                        dns ? <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                                            <span style={{ color: dns.isMatch ? '#22c55e' : '#ef4444' }}>{dns.isMatch ? '✅' : '⚠️'}</span>
                                            <span style={{ color: '#6b7280', marginLeft: 4 }}>{dns.resolveTimeMs}ms</span>
                                        </span> : <span className={styles.dash}>—</span>}
                                </span>

                                {/* Apdex */}
                                <span>
                                    {loading ? <span className={styles.shimmer} /> :
                                        apdex && !apdex.noData && apdex.score !== undefined
                                            ? <span style={{ fontWeight: 800, fontSize: '0.82rem', color: apdexColor }}>{apdex.score.toFixed(2)}</span>
                                            : <span className={styles.dash}>—</span>}
                                </span>

                                {/* Broken Links */}
                                <span>
                                    {site.brokenLinksCount === 0
                                        ? <span className={styles.cleanTag}>✓ Clean</span>
                                        : <span className={styles.brokenTag}>⚠ {site.brokenLinksCount}</span>}
                                </span>
                            </Link>
                        )
                    })}
                </div>
            </div>

            {/* ══ Response Time Bars ══════════════════════════════════ */}
            {websites.some(w => w.responseTime) && (
                <div className={styles.rtSection}>
                    <span className={styles.tableTitle}>Response Time Comparison</span>
                    <div className={styles.rtList}>
                        {[...websites].filter(w => w.responseTime).sort((a, b) => (a.responseTime || 0) - (b.responseTime || 0)).map(site => {
                            const pct = ((site.responseTime || 0) / maxRt) * 100
                            const { color, label } = rtGrade(site.responseTime || 0)
                            return (
                                <Link key={site.id} href={`/dashboard/websites/${site.id}`} className={styles.rtItem}>
                                    <span className={styles.rtName}>{site.name}</span>
                                    <div className={styles.rtBarOuter}>
                                        <div className={styles.rtBarInner} style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}cc, ${color})` }} />
                                    </div>
                                    <span className={styles.rtMs} style={{ color }}>{site.responseTime}ms</span>
                                    <span className={styles.rtGrade} style={{ color, background: `${color}14`, border: `1px solid ${color}33` }}>{label}</span>
                                </Link>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* ══ SSL Expiry ══════════════════════════════════════════ */}
            {!loading && Object.values(siteMetrics).some((m: any) => m?.ssl) && (
                <div className={styles.sslSection}>
                    <span className={styles.tableTitle}>SSL Certificate Health</span>
                    <div className={styles.sslList}>
                        {websites.map(site => {
                            const ssl = siteMetrics[site.id]?.ssl
                            if (!ssl) return null
                            const days = ssl.daysRemaining ?? 0
                            const pct = Math.min((days / 365) * 100, 100)
                            const color = !ssl.isValid ? '#ef4444' : days < 14 ? '#f59e0b' : '#22c55e'
                            return (
                                <div key={site.id} className={styles.sslRow}>
                                    <span className={styles.sslSiteName}>{site.name}</span>
                                    <div className={styles.sslBarOuter}>
                                        <div className={styles.sslBarInner} style={{ width: `${pct}%`, background: color }} />
                                    </div>
                                    <span className={styles.sslDays} style={{ color }}>
                                        {ssl.isValid ? (ssl.daysRemaining !== null ? `${ssl.daysRemaining}d` : '✅') : '❌'}
                                    </span>
                                    <span className={styles.sslIssuer}>{ssl.issuer?.split(' / ')[0] || '—'}</span>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* ══ Incident Banner ═════════════════════════════════════ */}
            {stats.activeIncidents > 0 && (
                <div className={styles.incidentBanner}>
                    <AlertTriangle size={15} />
                    <strong>{stats.activeIncidents} active incident{stats.activeIncidents > 1 ? 's' : ''}</strong>
                    — click a site above for details
                </div>
            )}
        </div>
    )
}
