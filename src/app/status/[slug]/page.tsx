import { notFound } from 'next/navigation'
import prisma from '@/lib/database'
import type { Metadata } from 'next'

// ── Always fetch fresh data — this page is real-time ───────────────
export const revalidate = 0
export const dynamic = 'force-dynamic'

// ── SEO metadata ───────────────────────────────────────────────────
export async function generateMetadata(
    { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
    const { slug } = await params
    const website = await getWebsite(slug)
    if (!website) return { title: 'Status Page Not Found' }
    return {
        title: `${website.name} — Live Status | Veltra RPS`,
        description: `Real-time uptime, SSL, DNS, and performance status for ${website.url}. Powered by Veltra RPS.`,
        openGraph: {
            title: `${website.name} Status`,
            description: `Live monitoring status for ${website.url}`,
            type: 'website',
        },
    }
}

// ── Data fetcher (no auth — fully public) ──────────────────────────
async function getWebsite(slug: string) {
    return prisma.website.findFirst({
        where: {
            statusPageSlug: slug,
            healthPageEnabled: true,
        },
        include: {
            sslChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
            dnsChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
            uptimeChecks: { orderBy: { checkedAt: 'desc' }, take: 90 * 24 },
            brokenLinks: { where: { isResolved: false }, select: { id: true }, take: 1 },
            incidents: {
                orderBy: { startedAt: 'desc' },
                take: 10,
                where: { startedAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } },
            },
        },
    })
}

// ── Compute helpers ────────────────────────────────────────────────
function uptimePercent(checks: { isUp: boolean }[]) {
    if (!checks.length) return 100
    return Math.round((checks.filter(c => c.isUp).length / checks.length) * 10000) / 100
}
function avgResponseTime(checks: { isUp: boolean; responseTime: number }[]) {
    const up = checks.filter(c => c.isUp)
    if (!up.length) return null
    return Math.round(up.reduce((s, c) => s + c.responseTime, 0) / up.length)
}
function apdexScore(checks: { isUp: boolean; responseTime: number }[]) {
    if (!checks.length) return null
    const T = 500; let sat = 0, tol = 0
    for (const c of checks.filter(c => c.isUp)) {
        if (c.responseTime <= T) sat++
        else if (c.responseTime <= T * 4) tol++
    }
    return Math.round(((sat + tol / 2) / Math.max(1, checks.length)) * 100) / 100
}
function buildDayBars(checks: { isUp: boolean; checkedAt: Date }[]) {
    const today = new Date(); today.setHours(23, 59, 59, 999)
    return Array.from({ length: 90 }, (_, i) => {
        const d = new Date(today); d.setDate(d.getDate() - (89 - i))
        const start = new Date(d); start.setHours(0, 0, 0, 0)
        const end = new Date(d); end.setHours(23, 59, 59, 999)
        const day = checks.filter(c => {
            const t = new Date(c.checkedAt).getTime()
            return t >= start.getTime() && t <= end.getTime()
        })
        const pct = day.length
            ? Math.round((day.filter(c => c.isUp).length / day.length) * 100)
            : 100
        return { label: start.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), pct }
    })
}

// ── Page ───────────────────────────────────────────────────────────
export default async function StatusPage({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = await params
    const website = await getWebsite(slug)
    if (!website) notFound()

    const checks = website.uptimeChecks
    const ssl = website.sslChecks[0]
    const dns = website.dnsChecks[0]
    const uptime = uptimePercent(checks)
    const avgRt = avgResponseTime(checks)
    const apdex = apdexScore(checks)
    const bars = buildDayBars(checks)
    const dnsIps = dns?.resolvedIps
        ? (() => { try { return JSON.parse(dns.resolvedIps).slice(0, 3).join(', ') } catch { return dns.resolvedIps } })()
        : null
    const generatedAt = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
    const uptimeColor = uptime >= 99 ? '#4ade80' : uptime >= 95 ? '#fb923c' : '#f87171'
    const apdexColor = (apdex ?? 0) >= 0.9 ? '#4ade80' : (apdex ?? 0) >= 0.7 ? '#fb923c' : '#f87171'

    return (
        <>
            <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        body{font-family:-apple-system,'Inter',Arial,sans-serif;background:#0f0f14;color:#e2e8f0;line-height:1.5;min-height:100vh}
        .topbar{display:flex;justify-content:space-between;align-items:center;padding:14px 28px;background:rgba(255,255,255,0.02);border-bottom:1px solid rgba(255,255,255,0.06)}
        .topbar-brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15px;color:#fff}
        .topbar-logo{width:28px;height:28px;background:#A3FF3F;border-radius:7px;display:flex;align-items:center;justify-content:center}
        .topbar-badge{font-size:11px;font-weight:600;letter-spacing:0.08em;color:#6b7280;background:rgba(255,255,255,0.04);padding:3px 10px;border-radius:99px;border:1px solid rgba(255,255,255,0.08)}
        .page{max-width:780px;margin:0 auto;padding:44px 24px 80px}
        .site-header{margin-bottom:32px}
        .site-name{font-size:34px;font-weight:900;letter-spacing:-0.04em;color:#fff;margin-bottom:4px}
        .site-url{font-size:13px;color:#6b7280;margin-bottom:16px}
        .status-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 18px;border-radius:99px;font-weight:700;font-size:14px}
        .status-up{background:rgba(74,222,128,0.1);color:#4ade80;border:1px solid rgba(74,222,128,0.2)}
        .status-down{background:rgba(248,113,113,0.1);color:#f87171;border:1px solid rgba(248,113,113,0.2)}
        .status-dot{width:8px;height:8px;border-radius:50%;background:currentColor;animation:pulse 2s infinite}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}
        .metric-row{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:28px 0}
        .card{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:20px}
        .card-val{font-size:30px;font-weight:900;letter-spacing:-0.04em;margin-bottom:4px}
        .card-lbl{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#6b7280}
        .chart-card{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:20px;margin-bottom:28px}
        .chart-lbl{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#6b7280;margin-bottom:14px}
        .bars{display:flex;align-items:flex-end;gap:2px;height:48px}
        .bar-col{flex:1;display:flex;flex-direction:column;justify-content:flex-end}
        .bar{border-radius:3px 3px 0 0;min-height:4px}
        .chart-ends{display:flex;justify-content:space-between;margin-top:6px;font-size:10px;color:#4b5563}
        .section{margin-bottom:24px}
        .section-title{font-size:11px;font-weight:700;color:#4b5563;text-transform:uppercase;letter-spacing:0.12em;margin-bottom:12px;display:flex;align-items:center;gap:10px}
        .section-title::after{content:'';flex:1;height:1px;background:rgba(255,255,255,0.05)}
        .detail-card{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:14px;overflow:hidden}
        .detail-row{display:flex;justify-content:space-between;align-items:center;padding:13px 18px;border-bottom:1px solid rgba(255,255,255,0.04)}
        .detail-row:last-child{border-bottom:none}
        .detail-lbl{font-size:13px;color:#9ca3af;font-weight:500}
        .detail-val{font-size:13px;color:#e2e8f0;font-weight:600;text-align:right;font-family:inherit}
        .badge{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:99px;font-size:11px;font-weight:700}
        .badge-green{background:rgba(74,222,128,0.1);color:#4ade80;border:1px solid rgba(74,222,128,0.18)}
        .badge-red{background:rgba(248,113,113,0.1);color:#f87171;border:1px solid rgba(248,113,113,0.18)}
        .badge-amber{background:rgba(251,146,60,0.1);color:#fb923c;border:1px solid rgba(251,146,60,0.18)}
        .badge-gray{background:rgba(156,163,175,0.08);color:#9ca3af;border:1px solid rgba(156,163,175,0.12)}
        .inc-item{display:flex;align-items:flex-start;gap:14px;padding:13px 18px;border-bottom:1px solid rgba(255,255,255,0.04)}
        .inc-item:last-child{border-bottom:none}
        .inc-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0;margin-top:3px}
        .inc-text{flex:1}
        .inc-title{font-size:13px;font-weight:600}
        .inc-meta{font-size:11px;color:#6b7280;margin-top:2px}
        .footer{margin-top:60px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.05);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
        .footer-brand{display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7280}
        .footer-time{font-size:11px;color:#4b5563}
        @media(max-width:580px){.metric-row{grid-template-columns:1fr 1fr}.site-name{font-size:26px}}
      `}</style>

            <nav className="topbar">
                <div className="topbar-brand">
                    <div className="topbar-logo">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                    </div>
                    Veltra RPS
                </div>
                <span className="topbar-badge">Live Status Page</span>
            </nav>

            <main className="page">
                {/* Site header */}
                <div className="site-header">
                    <div className="site-name">{website.name}</div>
                    <div className="site-url">{website.url}</div>
                    <span className={`status-pill ${website.isUp ? 'status-up' : 'status-down'}`}>
                        <span className="status-dot" />
                        {website.isUp ? 'All Systems Operational' : 'Site Currently Down'}
                    </span>
                </div>

                {/* Metrics */}
                <div className="metric-row">
                    <div className="card">
                        <div className="card-val" style={{ color: uptimeColor }}>{uptime}%</div>
                        <div className="card-lbl">30-Day Uptime</div>
                    </div>
                    <div className="card">
                        <div className="card-val" style={{ color: '#60a5fa' }}>{avgRt !== null ? `${avgRt}ms` : '—'}</div>
                        <div className="card-lbl">Avg Response</div>
                    </div>
                    <div className="card">
                        <div className="card-val" style={{ color: apdexColor }}>{apdex !== null ? apdex : '—'}</div>
                        <div className="card-lbl">APDEX Score</div>
                    </div>
                </div>

                {/* 90-day chart */}
                <div className="chart-card">
                    <div className="chart-lbl">90-Day Uptime History</div>
                    <div className="bars">
                        {bars.map((b, i) => (
                            <div key={i} className="bar-col" title={`${b.label}: ${b.pct}%`}>
                                <div className="bar" style={{
                                    height: `${Math.max(4, b.pct * 0.45)}px`,
                                    background: b.pct >= 99 ? '#4ade80' : b.pct >= 95 ? '#fb923c' : '#f87171',
                                }} />
                            </div>
                        ))}
                    </div>
                    <div className="chart-ends">
                        <span>90 days ago</span>
                        <span>Today</span>
                    </div>
                </div>

                {/* SSL */}
                <div className="section">
                    <div className="section-title">SSL Certificate</div>
                    <div className="detail-card">
                        <div className="detail-row">
                            <span className="detail-lbl">Status</span>
                            <span className={`badge ${ssl?.isValid ? 'badge-green' : ssl ? 'badge-red' : 'badge-gray'}`}>
                                {ssl?.isValid ? 'Valid' : ssl ? 'Invalid' : 'No data'}
                            </span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-lbl">Issuer</span>
                            <span className="detail-val">{ssl?.issuer ?? '—'}</span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-lbl">Expires</span>
                            <span className="detail-val">
                                {ssl?.validTo ? new Date(ssl.validTo).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                            </span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-lbl">Days Remaining</span>
                            <span className="detail-val">
                                {ssl?.daysRemaining != null ? (
                                    <span className={`badge ${ssl.daysRemaining <= 14 ? 'badge-red' : ssl.daysRemaining <= 30 ? 'badge-amber' : 'badge-green'}`}>
                                        {ssl.daysRemaining} days
                                    </span>
                                ) : '—'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* DNS */}
                <div className="section">
                    <div className="section-title">DNS Health</div>
                    <div className="detail-card">
                        <div className="detail-row">
                            <span className="detail-lbl">Status</span>
                            <span className={`badge ${dns?.isMatch ? 'badge-green' : dns ? 'badge-red' : 'badge-gray'}`}>
                                {dns?.isMatch ? 'Healthy' : dns ? (dns.errorMessage ?? 'Mismatch') : 'No data'}
                            </span>
                        </div>
                        {dnsIps && (
                            <div className="detail-row">
                                <span className="detail-lbl">Resolved IPs</span>
                                <span className="detail-val" style={{ fontFamily: 'monospace', fontSize: 11 }}>{dnsIps}</span>
                            </div>
                        )}
                        <div className="detail-row">
                            <span className="detail-lbl">Last Checked</span>
                            <span className="detail-val">
                                {dns?.checkedAt ? new Date(dns.checkedAt).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : '—'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Broken Links */}
                <div className="section">
                    <div className="section-title">Broken Links</div>
                    <div className="detail-card">
                        <div className="detail-row">
                            <span className="detail-lbl">Status</span>
                            {website.brokenLinks.length > 0
                                ? <span className="badge badge-red">Issues Detected</span>
                                : <span className="badge badge-green">All Links Healthy</span>
                            }
                        </div>
                    </div>
                </div>

                {/* Incidents */}
                <div className="section">
                    <div className="section-title">Incidents (last 90 days)</div>
                    {website.incidents.length === 0 ? (
                        <div className="detail-card">
                            <div className="detail-row">
                                <span className="detail-lbl">No incidents reported</span>
                                <span className="badge badge-green">Clean</span>
                            </div>
                        </div>
                    ) : (
                        <div className="detail-card">
                            {website.incidents.map(inc => {
                                const dur = inc.resolvedAt
                                    ? `${Math.round((new Date(inc.resolvedAt).getTime() - new Date(inc.startedAt).getTime()) / 60000)} min`
                                    : 'Ongoing'
                                return (
                                    <div key={inc.id} className="inc-item">
                                        <div className="inc-dot" style={{ background: inc.resolvedAt ? '#4ade80' : '#f87171' }} />
                                        <div className="inc-text">
                                            <div className="inc-title" style={{ color: inc.resolvedAt ? '#e2e8f0' : '#f87171' }}>
                                                {inc.resolvedAt ? 'Resolved' : 'Active Incident'}
                                                {inc.incidentType ? ` — ${inc.incidentType}` : ''}
                                            </div>
                                            <div className="inc-meta">
                                                {new Date(inc.startedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                                                {' · '}{dur}
                                            </div>
                                        </div>
                                        <span className={`badge ${inc.resolvedAt ? 'badge-green' : 'badge-red'}`}>
                                            {inc.resolvedAt ? 'Resolved' : 'Live'}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="footer">
                    <div className="footer-brand">
                        <div style={{ width: 22, height: 22, background: '#A3FF3F', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                        </div>
                        Powered by <strong style={{ color: '#e2e8f0', marginLeft: 3 }}>Veltra RPS</strong>
                    </div>
                    <span className="footer-time">Live data · {generatedAt}</span>
                </div>
            </main>
        </>
    )
}
