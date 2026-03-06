'use client'

import { useState, useEffect, useRef } from 'react'
import { DollarCircle, InfoCircle } from 'iconoir-react'
import {
    calculateRevenueLoss, formatCurrency, formatPerMinute,
    getProfileEmoji, getProfileLabel, isHighPriorityUrl,
    type SiteProfile,
} from '@/lib/revenue-loss'

interface BrokenLink {
    id: string
    brokenUrl: string
    sourceUrl: string
    linkText: string | null
    statusCode: number | null
    errorType: string | null
}

interface Props {
    links: BrokenLink[]
    websiteName: string
    websiteUrl: string
    // Revenue props (optional — graceful degradation when not set)
    siteProfile?: string | null
    monthlyRevenueEstimate?: number | null
    totalLinksScanned?: number
    firstDetectedAt?: Date | null
}

// ── Error classification ─────────────────────────────────────────────────────

type ErrorSeverity = 'high' | 'medium' | 'low'

function classifyError(link: BrokenLink): { icon: string; label: string; detail: string; fix: string; severity: ErrorSeverity } {
    const code = link.statusCode
    const err = (link.errorType || '').toLowerCase()

    if (!code || err.includes('network') || err.includes('fetch') || err.includes('econnrefused') || err.includes('enotfound'))
        return { icon: '⚠️', label: 'Link leads nowhere', detail: 'This URL is completely unreachable — the page may have been deleted or never existed.', fix: 'Either remove this link from your website, or redirect it to a working page.', severity: 'high' }
    if (code === 404) return { icon: '❌', label: "Page doesn't exist", detail: 'The page this link points to has been removed or moved without a redirect.', fix: 'Create the missing page, or update the link to point to the correct URL.', severity: 'high' }
    if (code === 403 || code === 401) return { icon: '🔒', label: 'Access blocked', detail: 'The page exists but is refusing connections. Visitors will see a "Forbidden" error.', fix: 'Check the page permissions or remove the link if it points to a private resource.', severity: 'medium' }
    if (code === 500 || code === 502 || code === 503) return { icon: '🔥', label: 'Server error', detail: 'The destination website is having technical problems. This may be temporary.', fix: 'Check again in a few hours. If it persists, contact the destination site or switch to a working URL.', severity: 'medium' }
    if (code === 301 || code === 302 || code === 308) return { icon: '↩️', label: 'Redirect loop', detail: 'This link redirects visitors to another page. While not broken, it slows down load time.', fix: 'Update the link to point directly to the final destination URL.', severity: 'low' }
    if (code >= 400) return { icon: '⚠️', label: `HTTP ${code} error`, detail: `The server returned error code ${code}, meaning this link cannot be accessed.`, fix: 'Verify the URL is correct and the page is publicly accessible.', severity: 'medium' }
    return { icon: '⚠️', label: `HTTP ${code}`, detail: 'This link returned an unexpected response.', fix: 'Review the URL to ensure it leads to the correct destination.', severity: 'low' }
}

function getPageLabel(url: string): string {
    try {
        const path = new URL(url).pathname
        if (path === '/' || path === '') return 'Home Page'
        const parts = path.replace(/\/$/, '').split('/').filter(Boolean)
        if (parts.length === 1) return `/${parts[0]} Page`
        return `/${parts.join('/')} Page`
    } catch { return url }
}

function isHomePage(url: string) {
    try { return new URL(url).pathname === '/' } catch { return false }
}

const SEVERITY_META: Record<ErrorSeverity, { badge: string; bg: string; border: string; dot: string }> = {
    high: { badge: '🔴 High Priority', bg: 'rgba(239,68,68,0.05)', border: 'rgba(239,68,68,0.15)', dot: '#ef4444' },
    medium: { badge: '🟡 Medium', bg: 'rgba(245,158,11,0.05)', border: 'rgba(245,158,11,0.15)', dot: '#f59e0b' },
    low: { badge: '🟢 Low', bg: 'rgba(100,116,139,0.04)', border: 'rgba(100,116,139,0.12)', dot: '#94a3b8' },
}

// ── Revenue Banner + Counter ─────────────────────────────────────────────────

export function RevenueBanner({ links, websiteUrl, siteProfile, monthlyRevenueEstimate, totalLinksScanned, firstDetectedAt }: {
    links: BrokenLink[]
    websiteUrl: string
    siteProfile: SiteProfile
    monthlyRevenueEstimate?: number | null
    totalLinksScanned?: number
    firstDetectedAt?: Date | null
}) {
    const highCount = links.filter(l => {
        const err = classifyError(l); return err.severity === 'high' || isHighPriorityUrl(l.brokenUrl, l.sourceUrl, siteProfile)
    }).length
    const mediumCount = links.filter(l => classifyError(l).severity === 'medium').length

    const result = calculateRevenueLoss({
        brokenLinksCount: links.length,
        highPriorityCount: highCount,
        mediumPriorityCount: mediumCount,
        totalLinksScanned: totalLinksScanned || Math.max(links.length * 3, 1),
        profile: siteProfile,
        firstDetectedAt: firstDetectedAt || null,
        userMonthlyRevenue: monthlyRevenueEstimate,
    })

    // Live ticking counter
    const [liveTotal, setLiveTotal] = useState(result.totalLossSinceDetected)
    const timerRef = useRef<NodeJS.Timeout | null>(null)
    useEffect(() => {
        const perSecond = result.perMinuteLoss / 60
        timerRef.current = setInterval(() => {
            setLiveTotal(prev => prev + perSecond)
        }, 1000)
        return () => { if (timerRef.current) clearInterval(timerRef.current) }
    }, [result.perMinuteLoss])

    const [showTooltip, setShowTooltip] = useState(false)

    const profileEmoji = getProfileEmoji(siteProfile)
    const profileLabel = getProfileLabel(siteProfile)

    return (
        <div style={{
            background: 'linear-gradient(135deg, rgba(239,68,68,0.07) 0%, rgba(249,115,22,0.05) 50%, rgba(245,158,11,0.04) 100%)',
            border: '1px solid rgba(239,68,68,0.18)',
            borderRadius: 16, padding: '16px 18px', marginBottom: 16,
        }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 26, height: 26, borderRadius: 8, background: 'rgba(220,38,38,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <DollarCircle width={15} height={15} color="#dc2626" />
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>Estimated Revenue Impact</span>
                <button
                    onMouseEnter={() => setShowTooltip(true)}
                    onMouseLeave={() => setShowTooltip(false)}
                    style={{ width: 18, height: 18, borderRadius: '50%', border: 'none', background: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                ><InfoCircle width={16} height={16} /></button>
                {showTooltip && (
                    <div style={{ position: 'absolute', zIndex: 50, background: '#1e293b', color: '#f8fafc', fontSize: '0.7rem', padding: '10px 12px', borderRadius: 10, maxWidth: 280, lineHeight: 1.5, boxShadow: '0 8px 24px rgba(0,0,0,0.25)', marginTop: 4 }}>
                        These figures are estimates based on industry average conversion rates and visitor behavior for <strong>{profileLabel}</strong> websites. They are not based on your actual revenue data. Add your monthly revenue in website settings for a more personalized estimate.
                    </div>
                )}
            </div>

            {/* Big metrics row */}
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 12 }}>
                <div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#dc2626', letterSpacing: '-0.03em' }}>
                        {formatCurrency(result.monthlyLoss)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>/ month</div>
                </div>
                <div style={{ borderLeft: '1px solid rgba(239,68,68,0.15)', paddingLeft: 20 }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#b45309' }}>
                        {formatPerMinute(result.perMinuteLoss)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>lost per minute</div>
                </div>
                <div style={{ borderLeft: '1px solid rgba(239,68,68,0.15)', paddingLeft: 20 }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#7c3aed', fontVariantNumeric: 'tabular-nums' }}>
                        ${liveTotal.toFixed(2)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>
                        lost since first detected · <span style={{ color: '#7c3aed' }}>live ↑</span>
                    </div>
                </div>
            </div>

            {/* Disclaimer */}
            <p style={{ margin: '0 0 10px', fontSize: '0.67rem', color: '#94a3b8', lineHeight: 1.4 }}>
                📊 Estimates based on industry benchmarks for {profileEmoji} {profileLabel} websites. Not based on your actual analytics or revenue.
                {result.isUsingUserRevenue && ' Using your entered monthly revenue for this calculation.'}
            </p>

            {/* Priority breakdown */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {highCount > 0 && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>
                        🔴 {highCount} High Priority — est. {formatCurrency(result.highPriorityMonthlyLoss)}/mo impact
                    </span>
                )}
                {mediumCount > 0 && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: 'rgba(245,158,11,0.1)', color: '#b45309' }}>
                        🟡 {mediumCount} Medium — est. {formatCurrency(result.mediumPriorityMonthlyLoss)}/mo impact
                    </span>
                )}
            </div>
        </div>
    )
}

// ── Main Component ─────────────────────────────────────────────────────────-─

export default function BrokenLinksPanel({ links, websiteName, websiteUrl, siteProfile, monthlyRevenueEstimate, totalLinksScanned, firstDetectedAt }: Props) {
    const [dismissed, setDismissed] = useState<Set<string>>(new Set())
    const [expanded, setExpanded] = useState<Set<string>>(new Set())
    const [copied, setCopied] = useState<string | null>(null)
    const [viewMode, setViewMode] = useState<'business' | 'technical'>('business')

    const visibleLinks = links.filter(l => !dismissed.has(l.id))
    const validProfile = (siteProfile as SiteProfile) || null

    if (links.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#64748b' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>✅</div>
                <p style={{ fontWeight: 600, color: '#0f172a', margin: '0 0 4px' }}>All links are working</p>
                <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: 0 }}>No broken links found on {websiteName}</p>
            </div>
        )
    }

    // Group by source page
    const pageGroups = new Map<string, { pageLabel: string; isHome: boolean; links: typeof visibleLinks }>()
    for (const link of visibleLinks) {
        if (!pageGroups.has(link.sourceUrl)) {
            pageGroups.set(link.sourceUrl, { pageLabel: getPageLabel(link.sourceUrl), isHome: isHomePage(link.sourceUrl), links: [] })
        }
        pageGroups.get(link.sourceUrl)!.links.push(link)
    }
    const sortedGroups = [...pageGroups.entries()].sort(([, a], [, b]) => {
        if (a.isHome !== b.isHome) return a.isHome ? -1 : 1
        return b.links.length - a.links.length
    })

    const highCount = visibleLinks.filter(l => classifyError(l).severity === 'high').length
    const mediumCount = visibleLinks.filter(l => classifyError(l).severity === 'medium').length

    // Per-link revenue estimate
    const perLinkMonthlyLoss = validProfile ? (() => {
        const result = calculateRevenueLoss({
            brokenLinksCount: links.length, highPriorityCount: highCount, mediumPriorityCount: mediumCount,
            totalLinksScanned: totalLinksScanned || Math.max(links.length * 3, 1),
            profile: validProfile, firstDetectedAt: firstDetectedAt || null,
            userMonthlyRevenue: monthlyRevenueEstimate,
        })
        return result.monthlyLoss / Math.max(visibleLinks.length, 1)
    })() : 0

    const dismiss = (id: string) => setDismissed(prev => new Set([...prev, id]))
    const toggleExpand = (id: string) => setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
    const copyLink = async (url: string, id: string) => {
        await navigator.clipboard.writeText(url)
        setCopied(id)
        setTimeout(() => setCopied(null), 1800)
    }

    return (
        <div>
            {/* View toggle + summary */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div style={{
                    background: 'linear-gradient(135deg, rgba(239,68,68,0.06) 0%, rgba(245,158,11,0.04) 100%)',
                    border: '1px solid rgba(239,68,68,0.15)', borderRadius: 12,
                    padding: '10px 14px', flex: 1,
                }}>
                    <p style={{ margin: '0 0 2px', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                        <span style={{ color: '#ef4444' }}>{visibleLinks.length} broken link{visibleLinks.length !== 1 ? 's' : ''}</span> on {websiteName}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: '#64748b' }}>
                        Visitors clicking these see error pages. Hurts SEO &amp; user experience.
                        {highCount > 0 && <> <strong style={{ color: '#ef4444' }}>{highCount} are high priority.</strong></>}
                    </p>
                </div>

                {validProfile && (
                    <div style={{ display: 'flex', gap: 0, border: '1.5px solid #e5e5e5', borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
                        {(['business', 'technical'] as const).map(mode => (
                            <button key={mode} onClick={() => setViewMode(mode)}
                                style={{
                                    padding: '7px 14px', fontSize: '0.72rem', fontWeight: 700,
                                    background: viewMode === mode ? '#111' : '#fff',
                                    color: viewMode === mode ? '#fff' : '#64748b',
                                    border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                                    transition: 'all 120ms ease',
                                }}
                            >
                                {mode === 'business' ? '💸 Business' : '⚙️ Technical'}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Scrollable grouped links */}
            <div style={{ maxHeight: 380, overflowY: 'auto', overflowX: 'hidden', paddingRight: 4, scrollbarWidth: 'thin', scrollbarColor: '#e2e8f0 transparent' }}>
                {sortedGroups.map(([sourceUrl, group]) => (
                    <div key={sourceUrl} style={{ marginBottom: 16 }}>
                        {/* Page header */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 2px 8px', borderBottom: '1px solid #f1f5f9', marginBottom: 10 }}>
                            <span>📄</span>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{group.pageLabel}</span>
                            {group.isHome && <span style={{ fontSize: '0.62rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>Homepage</span>}
                            <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginLeft: 'auto' }}>{group.links.length} broken</span>
                        </div>

                        {/* Link rows */}
                        {group.links.map(link => {
                            const err = classifyError(link)
                            const meta = SEVERITY_META[err.severity]
                            const isExpanded = expanded.has(link.id)
                            const wasCopied = copied === link.id
                            const shortUrl = link.brokenUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')
                            const isHighPri = validProfile ? isHighPriorityUrl(link.brokenUrl, link.sourceUrl, validProfile) : false
                            const linkRevLoss = isHighPri ? perLinkMonthlyLoss * 2.5 : perLinkMonthlyLoss

                            return (
                                <div key={link.id} style={{ background: meta.bg, border: `1px solid ${meta.border}`, borderRadius: 12, padding: '12px 14px', marginBottom: 8 }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                                        <div style={{ marginTop: 3, width: 8, height: 8, borderRadius: '50%', background: meta.dot, flexShrink: 0 }} />

                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                                                <span style={{ fontSize: '0.85rem' }}>{err.icon}</span>
                                                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>{err.label}</span>
                                                <span style={{ fontSize: '0.62rem', fontWeight: 600, padding: '2px 7px', borderRadius: 999, background: 'white', border: `1px solid ${meta.border}`, color: '#64748b' }}>
                                                    {meta.badge}
                                                </span>
                                                {/* Revenue badge — business view only */}
                                                {validProfile && viewMode === 'business' && linkRevLoss > 0 && (
                                                    <span style={{ fontSize: '0.62rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(220,38,38,0.08)', color: '#dc2626' }}>
                                                        est. -{formatCurrency(linkRevLoss)}/mo
                                                    </span>
                                                )}
                                                {/* HTTP status — technical view only */}
                                                {viewMode === 'technical' && link.statusCode && (
                                                    <span style={{ fontSize: '0.62rem', fontWeight: 600, padding: '2px 7px', borderRadius: 999, background: '#f1f5f9', color: '#475569', fontFamily: 'monospace' }}>
                                                        HTTP {link.statusCode}
                                                    </span>
                                                )}
                                            </div>

                                            <div style={{ fontSize: '0.72rem', color: '#64748b', fontFamily: 'monospace', marginBottom: 4, wordBreak: 'break-all' }}>
                                                {shortUrl}
                                                {link.linkText && <span style={{ fontFamily: 'inherit', color: '#94a3b8' }}> · "{link.linkText}"</span>}
                                            </div>

                                            {isExpanded && (
                                                <div style={{ marginTop: 8, padding: '10px 12px', background: 'white', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                                                    <p style={{ margin: '0 0 4px', fontSize: '0.75rem', color: '#475569', lineHeight: 1.5 }}>{err.detail}</p>
                                                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#3f6212', fontWeight: 600 }}>💡 {err.fix}</p>
                                                    {validProfile && (
                                                        <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#7c3aed', fontWeight: 500 }}>
                                                            ⏱️ {['ecommerce', 'business', 'blog', 'portfolio'].includes(validProfile) ? {
                                                                ecommerce: 'Every hour this stays broken, you\'re potentially losing sales.',
                                                                business: 'Broken links on service pages cost you leads. Fix these first.',
                                                                blog: 'Broken links hurt your SEO rankings and ad revenue.',
                                                                portfolio: 'Clients who hit broken links rarely reach out. Fix contact links first.',
                                                            }[validProfile] : ''}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div style={{ display: 'flex', gap: 6, flexShrink: 0, marginTop: 1 }}>
                                            <button onClick={() => toggleExpand(link.id)} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: '#475569', fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
                                                {isExpanded ? 'Less' : '💡 Fix guide'}
                                            </button>
                                            <button onClick={() => copyLink(link.brokenUrl, link.id)} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: wasCopied ? '#16a34a' : '#475569', fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
                                                {wasCopied ? '✓ Copied' : '⎘ Copy'}
                                            </button>
                                            <button onClick={() => dismiss(link.id)} style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: '#94a3b8', fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'inherit' }}>✕</button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                ))}
            </div>

            {visibleLinks.length === 0 && dismissed.size > 0 && (
                <div style={{ textAlign: 'center', padding: '16px', color: '#94a3b8', fontSize: '0.8rem' }}>
                    All issues ignored. <button onClick={() => setDismissed(new Set())} style={{ background: 'none', border: 'none', color: '#84cc16', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' }}>Undo</button>
                </div>
            )}
        </div>
    )
}
