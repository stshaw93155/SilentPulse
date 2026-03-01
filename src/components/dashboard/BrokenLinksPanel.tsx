'use client'

import { useState } from 'react'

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
}

// ── Plain-English error labels ──────────────────────────────────────────────

type ErrorSeverity = 'high' | 'medium' | 'low'

function classifyError(link: BrokenLink): {
    icon: string
    label: string
    detail: string
    fix: string
    severity: ErrorSeverity
} {
    const code = link.statusCode
    const err = (link.errorType || '').toLowerCase()

    if (!code || err.includes('network') || err.includes('fetch') || err.includes('econnrefused') || err.includes('enotfound')) {
        return {
            icon: '⚠️', label: 'Link leads nowhere',
            detail: 'This URL is completely unreachable — the page may have been deleted or never existed.',
            fix: 'Either remove this link from your website, or redirect it to a working page.',
            severity: 'high',
        }
    }
    if (code === 404) return {
        icon: '❌', label: "Page doesn't exist",
        detail: 'The page this link points to has been removed or moved without a redirect.',
        fix: 'Create the missing page, or update the link to point to the correct URL.',
        severity: 'high',
    }
    if (code === 403 || code === 401) return {
        icon: '🔒', label: 'Access blocked',
        detail: 'The page exists but is refusing connections. Visitors will see a "Forbidden" error.',
        fix: 'Check the page permissions or remove the link if it points to a private resource.',
        severity: 'medium',
    }
    if (code === 500 || code === 502 || code === 503) return {
        icon: '🔥', label: 'Server error',
        detail: 'The destination website is having technical problems. This may be temporary.',
        fix: 'Check again in a few hours. If it persists, contact the destination site or switch to a working URL.',
        severity: 'medium',
    }
    if (code === 301 || code === 302 || code === 308) return {
        icon: '↩️', label: 'Redirect loop',
        detail: 'This link redirects visitors to another page. While not broken, it slows down load time.',
        fix: 'Update the link to point directly to the final destination URL.',
        severity: 'low',
    }
    if (code >= 400) return {
        icon: '⚠️', label: `HTTP ${code} error`,
        detail: `The server returned error code ${code}, meaning this link cannot be accessed.`,
        fix: 'Verify the URL is correct and the page is publicly accessible.',
        severity: 'medium',
    }
    return {
        icon: '⚠️', label: `HTTP ${code}`,
        detail: 'This link returned an unexpected response.',
        fix: 'Review the URL to ensure it leads to the correct destination.',
        severity: 'low',
    }
}

function getPageLabel(url: string, websiteUrl: string): string {
    try {
        const path = new URL(url).pathname
        if (path === '/' || path === '') return 'Home Page'
        const parts = path.replace(/\/$/, '').split('/').filter(Boolean)
        if (parts.length === 1) return `/${parts[0]} Page`
        return `/${parts.join('/')} Page`
    } catch {
        if (url === websiteUrl || url === websiteUrl + '/') return 'Home Page'
        return url
    }
}

function isHomePage(url: string, websiteUrl: string) {
    try {
        return new URL(url).pathname === '/'
    } catch {
        return url === websiteUrl
    }
}

const SEVERITY_META: Record<ErrorSeverity, { badge: string; bg: string; border: string; dot: string }> = {
    high: { badge: '🔴 High Priority', bg: 'rgba(239,68,68,0.05)', border: 'rgba(239,68,68,0.15)', dot: '#ef4444' },
    medium: { badge: '🟡 Medium', bg: 'rgba(245,158,11,0.05)', border: 'rgba(245,158,11,0.15)', dot: '#f59e0b' },
    low: { badge: '🟢 Low', bg: 'rgba(100,116,139,0.04)', border: 'rgba(100,116,139,0.12)', dot: '#94a3b8' },
}

// ── Main Component ──────────────────────────────────────────────────────────

export default function BrokenLinksPanel({ links, websiteName, websiteUrl }: Props) {
    const [dismissed, setDismissed] = useState<Set<string>>(new Set())
    const [expanded, setExpanded] = useState<Set<string>>(new Set())
    const [copied, setCopied] = useState<string | null>(null)

    const visibleLinks = links.filter(l => !dismissed.has(l.id))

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
        const key = link.sourceUrl
        const label = getPageLabel(link.sourceUrl, websiteUrl)
        const home = isHomePage(link.sourceUrl, websiteUrl)
        if (!pageGroups.has(key)) pageGroups.set(key, { pageLabel: label, isHome: home, links: [] })
        pageGroups.get(key)!.links.push(link)
    }

    const sortedGroups = [...pageGroups.entries()].sort(([, a], [, b]) => {
        if (a.isHome !== b.isHome) return a.isHome ? -1 : 1
        return b.links.length - a.links.length
    })

    const highCount = visibleLinks.filter(l => classifyError(l).severity === 'high').length
    const mediumCount = visibleLinks.filter(l => classifyError(l).severity === 'medium').length

    const dismiss = (id: string) => setDismissed(prev => new Set([...prev, id]))
    const toggleExpand = (id: string) => setExpanded(prev => {
        const next = new Set(prev)
        next.has(id) ? next.delete(id) : next.add(id)
        return next
    })
    const copyLink = async (url: string, id: string) => {
        await navigator.clipboard.writeText(url)
        setCopied(id)
        setTimeout(() => setCopied(null), 1800)
    }

    return (
        <div>
            {/* ── Summary Card ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(239,68,68,0.06) 0%, rgba(245,158,11,0.04) 100%)',
                border: '1px solid rgba(239,68,68,0.15)', borderRadius: 14,
                padding: '16px 20px', marginBottom: 20,
            }}>
                <p style={{ margin: '0 0 6px', fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                    We found <span style={{ color: '#ef4444' }}>{visibleLinks.length} broken link{visibleLinks.length !== 1 ? 's' : ''}</span> on {websiteName}
                </p>
                <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5 }}>
                    Visitors clicking these links will see error pages. This hurts your SEO and user experience.
                    {highCount > 0 && <> <strong style={{ color: '#ef4444' }}>{highCount} are high priority</strong> — they appear on your most important pages.</>}
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {highCount > 0 && <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>🔴 {highCount} High Priority</span>}
                    {mediumCount > 0 && <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: 'rgba(245,158,11,0.1)', color: '#b45309' }}>🟡 {mediumCount} Medium</span>}
                    {dismissed.size > 0 && <span style={{ fontSize: '0.7rem', color: '#94a3b8', padding: '3px 10px' }}>{dismissed.size} ignored</span>}
                </div>
            </div>

            {/* ── Grouped by page ── */}
            {sortedGroups.map(([sourceUrl, group]) => (
                <div key={sourceUrl} style={{ marginBottom: 16 }}>
                    {/* Page header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 2px 8px', borderBottom: '1px solid #f1f5f9', marginBottom: 10 }}>
                        <span style={{ fontSize: '1rem' }}>📄</span>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{group.pageLabel}</span>
                        {group.isHome && (
                            <span style={{ fontSize: '0.62rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>Homepage</span>
                        )}
                        <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginLeft: 'auto' }}>
                            {group.links.length} broken link{group.links.length !== 1 ? 's' : ''}
                        </span>
                    </div>

                    {/* Link rows */}
                    {group.links.map(link => {
                        const err = classifyError(link)
                        const meta = SEVERITY_META[err.severity]
                        const isExpanded = expanded.has(link.id)
                        const wasCopied = copied === link.id
                        const shortUrl = link.brokenUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')

                        return (
                            <div key={link.id} style={{
                                background: meta.bg, border: `1px solid ${meta.border}`,
                                borderRadius: 12, padding: '12px 14px', marginBottom: 8,
                                transition: 'opacity 0.2s',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                                    {/* Dot */}
                                    <div style={{ marginTop: 3, width: 8, height: 8, borderRadius: '50%', background: meta.dot, flexShrink: 0 }} />

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        {/* Top row: icon + label + badge */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                                            <span style={{ fontSize: '0.85rem' }}>{err.icon}</span>
                                            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>{err.label}</span>
                                            <span style={{ fontSize: '0.62rem', fontWeight: 600, padding: '2px 7px', borderRadius: 999, background: 'white', border: `1px solid ${meta.border}`, color: '#64748b' }}>
                                                {meta.badge}
                                            </span>
                                        </div>

                                        {/* URL (short) */}
                                        <div style={{ fontSize: '0.72rem', color: '#64748b', fontFamily: 'monospace', marginBottom: 4, wordBreak: 'break-all' }}>
                                            {shortUrl}
                                            {link.linkText && <span style={{ fontFamily: 'inherit', color: '#94a3b8' }}> · "{link.linkText}"</span>}
                                        </div>

                                        {/* Expandable fix guide */}
                                        {isExpanded && (
                                            <div style={{ marginTop: 8, padding: '10px 12px', background: 'white', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                                                <p style={{ margin: '0 0 4px', fontSize: '0.75rem', color: '#475569', lineHeight: 1.5 }}>{err.detail}</p>
                                                <p style={{ margin: 0, fontSize: '0.75rem', color: '#3f6212', fontWeight: 600 }}>
                                                    💡 {err.fix}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Actions */}
                                    <div style={{ display: 'flex', gap: 6, flexShrink: 0, marginTop: 1 }}>
                                        <button
                                            onClick={() => toggleExpand(link.id)}
                                            title="What does this mean?"
                                            style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: '#475569', fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}
                                        >
                                            {isExpanded ? 'Less' : '💡 Fix guide'}
                                        </button>
                                        <button
                                            onClick={() => copyLink(link.brokenUrl, link.id)}
                                            title="Copy link"
                                            style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: wasCopied ? '#16a34a' : '#475569', fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}
                                        >
                                            {wasCopied ? '✓ Copied' : '⎘ Copy'}
                                        </button>
                                        <button
                                            onClick={() => dismiss(link.id)}
                                            title="Ignore this link"
                                            style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: '#94a3b8', fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'inherit' }}
                                        >
                                            ✕
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            ))}

            {visibleLinks.length === 0 && dismissed.size > 0 && (
                <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8', fontSize: '0.8rem' }}>
                    All issues ignored. <button onClick={() => setDismissed(new Set())} style={{ background: 'none', border: 'none', color: '#84cc16', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' }}>Undo</button>
                </div>
            )}
        </div>
    )
}
