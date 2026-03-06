'use client'

import { useState, useEffect, useCallback } from 'react'
import {
    Link as LinkIcon,
    CheckCircle,
    XmarkCircle,
    HomeSimple,
    Internet,
    ArrowRight,
    ArrowLeft,
    Refresh,
    WarningTriangle,
    OpenNewWindow,
    Copy,
    LightBulb,
    NavArrowDown,
    NavArrowUp,
} from 'iconoir-react'

// ── Types ─────────────────────────────────────────────────────────────────────

interface LinkRow {
    id: string
    url: string
    sourceUrl: string
    linkText: string | null
    linkType: string
    isWorking: boolean
    statusCode: number | null
    errorType: string | null
    lastCheckedAt: string | null
    discoveredAt: string
}

interface Summary {
    total: number
    working: number
    broken: number
    unverified: number
    internal: number
    external: number
}

interface Props {
    websiteId: string
    websiteUrl: string
    websiteName: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function statusBadge(link: LinkRow) {
    const code = link.statusCode
    const et = (link.errorType || '').toLowerCase()

    // Unverified — bot-blocked, rate-limited, known platform
    if (et === 'unverified') {
        return { label: 'Unverified', color: '#64748b', bg: 'rgba(100,116,139,0.1)', icon: <WarningTriangle width={11} height={11} /> }
    }
    // Soft 404 — page returns 200 but appears to be error page
    if (et === 'soft_404') {
        return { label: 'Soft 404', color: '#b45309', bg: 'rgba(245,158,11,0.12)', icon: <WarningTriangle width={11} height={11} /> }
    }

    if (!link.isWorking && !code) return { label: 'Unreachable', color: '#dc2626', bg: 'rgba(239,68,68,0.1)', icon: <WarningTriangle width={11} height={11} /> }
    if (!code) return { label: '—', color: '#94a3b8', bg: '#f8fafc', icon: null }
    if (code >= 200 && code < 300) return { label: String(code), color: '#16a34a', bg: 'rgba(34,197,94,0.08)', icon: <CheckCircle width={11} height={11} /> }
    if (code >= 300 && code < 400) return { label: String(code), color: '#b45309', bg: 'rgba(245,158,11,0.08)', icon: <ArrowRight width={11} height={11} /> }
    if (code >= 400 && code < 500) return { label: String(code), color: '#dc2626', bg: 'rgba(239,68,68,0.1)', icon: <XmarkCircle width={11} height={11} /> }
    if (code >= 500) return { label: String(code), color: '#7c3aed', bg: 'rgba(124,58,237,0.08)', icon: <WarningTriangle width={11} height={11} /> }
    return { label: String(code), color: '#64748b', bg: '#f1f5f9', icon: null }
}

function rowBg(link: LinkRow) {
    const et = (link.errorType || '').toLowerCase()
    if (et === 'unverified') return 'rgba(100,116,139,0.03)'
    if (et === 'soft_404') return 'rgba(245,158,11,0.04)'
    if (!link.isWorking) return 'rgba(239,68,68,0.035)'
    if (link.statusCode && link.statusCode >= 300 && link.statusCode < 400) return 'rgba(245,158,11,0.03)'
    return 'transparent'
}

function shortUrl(url: string, websiteUrl: string) {
    try {
        const base = new URL(websiteUrl).origin
        return url.startsWith(base) ? url.slice(base.length) || '/' : url.replace(/^https?:\/\//, '')
    } catch { return url.replace(/^https?:\/\//, '') }
}

function pageLabel(url: string) {
    try {
        const path = new URL(url).pathname
        if (!path || path === '/') return 'Home Page'
        const parts = path.replace(/\/$/, '').split('/').filter(Boolean)
        return '/' + parts.slice(-2).join('/')
    } catch { return url }
}

// ── Component ─────────────────────────────────────────────────────────────────

type FilterValue = 'all' | 'broken' | 'working'
type TypeValue = 'all' | 'internal' | 'external'

// Shared icon size for stat row
const STAT_ICON_SIZE = 18

export default function AllLinksTable({ websiteId, websiteUrl, websiteName }: Props) {
    const [filter, setFilter] = useState<FilterValue>('all')
    const [type, setType] = useState<TypeValue>('all')
    const [page, setPage] = useState(1)

    const [summary, setSummary] = useState<Summary | null>(null)
    const [links, setLinks] = useState<LinkRow[]>([])
    const [totalPages, setTotalPages] = useState(1)
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [apiError, setApiError] = useState<string | null>(null)
    const [expanded, setExpanded] = useState<Set<string>>(new Set())
    const [copied, setCopied] = useState<string | null>(null)

    const load = useCallback(async () => {
        setLoading(true)
        setApiError(null)
        try {
            const qs = new URLSearchParams({ filter, type, page: String(page) })
            const res = await fetch(`/api/websites/${websiteId}/links?${qs}`)
            if (!res.ok) {
                const body = await res.json().catch(() => ({}))
                throw new Error(body.error || `HTTP ${res.status}`)
            }
            const data = await res.json()
            setSummary(data.summary)
            setLinks(data.links)
            setTotalPages(data.totalPages)
            setTotal(data.total)
        } catch (err) {
            setApiError(err instanceof Error ? err.message : 'Failed to load links')
        } finally { setLoading(false) }
    }, [websiteId, filter, type, page])

    useEffect(() => { load() }, [load])

    // Auto-poll every 10s while no links found (scan may still be running)
    useEffect(() => {
        if (total > 0 || apiError) return
        const id = setInterval(() => { load() }, 10_000)
        return () => clearInterval(id)
    }, [total, apiError, load])

    const changeFilter = (f: FilterValue) => { setFilter(f); setType('all'); setPage(1) }
    const changeType = (t: TypeValue) => { setType(t); setPage(1) }

    const toggleExpand = (id: string) => setExpanded(prev => {
        const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n
    })
    const copy = async (url: string, id: string) => {
        await navigator.clipboard.writeText(url)
        setCopied(id)
        setTimeout(() => setCopied(null), 1800)
    }

    const from = (page - 1) * 50 + 1
    const to = Math.min(page * 50, total)

    const errorLabel = (link: LinkRow): string => {
        if (!link.isWorking) {
            const err = (link.errorType || '').toLowerCase()
            if (err === 'soft_404') return 'Soft 404 — looks like an error page'
            if (err === 'unverified') return 'Could not verify'
            if (err.includes('auth') || link.statusCode === 401 || link.statusCode === 403) return 'Access blocked'
            if (link.statusCode === 404) return "Page doesn't exist"
            if (link.statusCode === 410) return 'Page permanently removed'
            if (link.statusCode && link.statusCode >= 500) return 'Server error'
            if (err.includes('dns') || err.includes('enotfound')) return 'Domain not found'
            if (err === 'timeout') return 'Request timed out'
            return 'Broken link'
        }
        return ''
    }

    // Summary stat items
    const statItems = summary ? [
        { Icon: LinkIcon, label: 'Total', val: summary.total, color: '#0f172a' },
        { Icon: CheckCircle, label: 'Working', val: summary.working, color: '#16a34a' },
        { Icon: XmarkCircle, label: 'Broken', val: summary.broken, color: '#dc2626' },
        { Icon: WarningTriangle, label: 'Unverified', val: summary.unverified ?? 0, color: '#64748b' },
        { Icon: HomeSimple, label: 'Internal', val: summary.internal, color: '#6366f1' },
        { Icon: Internet, label: 'External', val: summary.external, color: '#0ea5e9' },
    ] : []

    return (
        <div style={{
            background: '#fff',
            border: '1px solid #ebebeb',
            borderRadius: 20,
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            padding: '22px 24px',
            marginTop: 0,
        }}>
            {/* ── Section header ── */}
            <div style={{ marginBottom: 18, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <LinkIcon width={16} height={16} color="#A3FF3F" />
                    </div>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>All Scanned Links</h3>
                        <p style={{ margin: '2px 0 0', fontSize: '0.7rem', color: '#9ca3af' }}>
                            Every link found during the last scan of {websiteName} — working and broken.
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => load()}
                    disabled={loading}
                    style={{
                        flexShrink: 0, padding: '5px 14px', borderRadius: 8,
                        border: '1.5px solid #e5e5e5', background: '#fff',
                        color: '#475569', fontSize: '0.72rem', fontWeight: 700,
                        cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                        display: 'flex', alignItems: 'center', gap: 5,
                    }}
                >
                    <Refresh width={13} height={13} />
                    {loading ? 'Loading…' : 'Refresh'}
                </button>
            </div>

            {/* ── API error banner ── */}
            {apiError && (
                <div style={{
                    padding: '10px 14px', marginBottom: 14, borderRadius: 8,
                    background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)',
                    fontSize: '0.78rem', color: '#dc2626', fontWeight: 600,
                    display: 'flex', alignItems: 'center', gap: 8,
                }}>
                    <WarningTriangle width={14} height={14} />
                    Error loading links: {apiError}
                </div>
            )}

            {/* ── Summary stats ── */}
            {summary && (
                <div style={{
                    display: 'flex', flexWrap: 'wrap',
                    background: '#f8fafc', border: '1.5px solid #e8e8e8',
                    borderRadius: 12, padding: '12px 16px', marginBottom: 14,
                    alignItems: 'center',
                }}>
                    {statItems.map((s, i) => (
                        <div key={s.label} style={{
                            display: 'flex', alignItems: 'center', gap: 8,
                            padding: '0 16px', borderRight: i < statItems.length - 1 ? '1px solid #e2e8f0' : 'none',
                            ...(i === 0 ? { paddingLeft: 0 } : {}),
                        }}>
                            <s.Icon width={STAT_ICON_SIZE} height={STAT_ICON_SIZE} color={s.color} strokeWidth={1.8} />
                            <div>
                                <div style={{ fontSize: '1rem', fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.val.toLocaleString()}</div>
                                <div style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{s.label}</div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ── Filter bar ── */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                {/* Status filter */}
                <div style={{ display: 'flex', border: '1.5px solid #e5e5e5', borderRadius: 10, overflow: 'hidden' }}>
                    {([
                        { val: 'all', label: 'All', Icon: LinkIcon },
                        { val: 'broken', label: 'Broken', Icon: XmarkCircle },
                        { val: 'working', label: 'Working', Icon: CheckCircle },
                    ] as { val: FilterValue; label: string; Icon: React.FC<React.SVGProps<SVGSVGElement>> }[]).map(f => (
                        <button key={f.val} onClick={() => changeFilter(f.val)}
                            style={{
                                padding: '6px 13px', fontSize: '0.73rem', fontWeight: 700,
                                background: filter === f.val ? '#111' : '#fff',
                                color: filter === f.val ? '#fff' : '#64748b',
                                border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                                transition: 'all 120ms', display: 'flex', alignItems: 'center', gap: 5,
                            }}
                        >
                            <f.Icon width={12} height={12} />
                            {f.label}
                        </button>
                    ))}
                </div>
                {/* Type filter */}
                <div style={{ display: 'flex', border: '1.5px solid #e5e5e5', borderRadius: 10, overflow: 'hidden' }}>
                    {([
                        { val: 'all', label: 'All Types', Icon: LinkIcon },
                        { val: 'internal', label: 'Internal', Icon: HomeSimple },
                        { val: 'external', label: 'External', Icon: Internet },
                    ] as { val: TypeValue; label: string; Icon: React.FC<React.SVGProps<SVGSVGElement>> }[]).map(t => (
                        <button key={t.val} onClick={() => changeType(t.val)}
                            style={{
                                padding: '6px 13px', fontSize: '0.73rem', fontWeight: 700,
                                background: type === t.val ? '#111' : '#fff',
                                color: type === t.val ? '#fff' : '#64748b',
                                border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                                transition: 'all 120ms', display: 'flex', alignItems: 'center', gap: 5,
                            }}
                        >
                            <t.Icon width={12} height={12} />
                            {t.label}
                        </button>
                    ))}
                </div>
                {loading && (
                    <span style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Refresh width={12} height={12} /> Loading…
                    </span>
                )}
            </div>

            {/* ── Links table ── */}
            {!loading && links.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8' }}>
                    <LinkIcon width={32} height={32} color="#cbd5e1" style={{ marginBottom: 8, display: 'block', margin: '0 auto 8px' }} />
                    <p style={{ margin: 0, fontWeight: 600, fontSize: '0.875rem', color: '#475569' }}>
                        {summary && summary.total === 0
                            ? 'No links found yet — run a scan to discover all links'
                            : `No ${filter !== 'all' ? filter : ''} ${type !== 'all' ? type : ''} links found`.trim()}
                    </p>
                    {summary && summary.total === 0 && (
                        <p style={{ margin: '6px 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
                            Auto-checking every 10 seconds for scan results…
                        </p>
                    )}
                </div>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
                                {['Status', 'URL', 'Found On', 'Anchor Text', 'Type', 'Actions'].map(h => (
                                    <th key={h} style={{
                                        padding: '8px 10px', textAlign: 'left', fontSize: '0.65rem',
                                        fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase',
                                        letterSpacing: '0.05em', whiteSpace: 'nowrap',
                                    }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {links.map(link => {
                                const badge = statusBadge(link)
                                const bg = rowBg(link)
                                const isExp = expanded.has(link.id)
                                const wasCopied = copied === link.id
                                const short = shortUrl(link.url, websiteUrl)
                                const foundOn = pageLabel(link.sourceUrl)
                                const isInternal = link.linkType === 'INTERNAL'

                                return (
                                    <>
                                        <tr key={link.id} style={{ background: bg, borderBottom: '1px solid #f1f5f9' }}>
                                            {/* Status */}
                                            <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                                                <span style={{
                                                    fontSize: '0.68rem', fontWeight: 700, padding: '3px 8px',
                                                    borderRadius: 999, background: badge.bg, color: badge.color,
                                                    display: 'inline-flex', alignItems: 'center', gap: 4,
                                                }}>
                                                    {badge.icon}
                                                    {badge.label}
                                                </span>
                                            </td>
                                            {/* URL */}
                                            <td style={{ padding: '9px 10px', maxWidth: 220 }}>
                                                <a href={link.url} target="_blank" rel="noopener noreferrer"
                                                    style={{
                                                        color: link.isWorking ? '#0ea5e9' : '#dc2626',
                                                        textDecoration: 'none', fontFamily: 'monospace',
                                                        fontSize: '0.72rem', wordBreak: 'break-all',
                                                        display: 'flex', alignItems: 'flex-start', gap: 4,
                                                    }}
                                                >
                                                    <span>{short}</span>
                                                    <OpenNewWindow width={10} height={10} style={{ flexShrink: 0, marginTop: 2 }} />
                                                </a>
                                            </td>
                                            {/* Found On */}
                                            <td style={{ padding: '9px 10px', maxWidth: 140, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                <span title={link.sourceUrl}>{foundOn}</span>
                                            </td>
                                            {/* Anchor Text */}
                                            <td style={{ padding: '9px 10px', maxWidth: 120, color: '#475569' }}>
                                                <span style={{ fontStyle: link.linkText ? 'normal' : 'italic', color: link.linkText ? '#475569' : '#cbd5e1' }}>
                                                    {link.linkText || '(no text)'}
                                                </span>
                                            </td>
                                            {/* Type badge */}
                                            <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                                                <span style={{
                                                    fontSize: '0.62rem', fontWeight: 700, padding: '2px 7px',
                                                    borderRadius: 999,
                                                    background: isInternal ? 'rgba(99,102,241,0.08)' : 'rgba(14,165,233,0.08)',
                                                    color: isInternal ? '#6366f1' : '#0ea5e9',
                                                    display: 'inline-flex', alignItems: 'center', gap: 3,
                                                }}>
                                                    {isInternal
                                                        ? <HomeSimple width={10} height={10} />
                                                        : <Internet width={10} height={10} />}
                                                    {isInternal ? 'Internal' : 'External'}
                                                </span>
                                            </td>
                                            {/* Actions */}
                                            <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                                                <div style={{ display: 'flex', gap: 5 }}>
                                                    {!link.isWorking && (
                                                        <button onClick={() => toggleExpand(link.id)}
                                                            style={{
                                                                padding: '3px 9px', borderRadius: 7, border: '1px solid #e2e8f0',
                                                                background: 'white', color: '#475569', fontSize: '0.65rem',
                                                                cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600,
                                                                display: 'flex', alignItems: 'center', gap: 4,
                                                            }}
                                                        >
                                                            <LightBulb width={11} height={11} />
                                                            {isExp ? <NavArrowUp width={10} height={10} /> : <NavArrowDown width={10} height={10} />}
                                                        </button>
                                                    )}
                                                    <button onClick={() => copy(link.url, link.id)}
                                                        style={{
                                                            padding: '3px 9px', borderRadius: 7, border: '1px solid #e2e8f0',
                                                            background: 'white', color: wasCopied ? '#16a34a' : '#475569',
                                                            fontSize: '0.65rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600,
                                                            display: 'flex', alignItems: 'center', gap: 4,
                                                        }}
                                                    >
                                                        {wasCopied ? <CheckCircle width={11} height={11} /> : <Copy width={11} height={11} />}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                        {/* Expandable fix guide */}
                                        {isExp && !link.isWorking && (
                                            <tr key={`${link.id}-exp`} style={{ background: 'rgba(239,68,68,0.03)' }}>
                                                <td colSpan={6} style={{ padding: '0 10px 12px 10px' }}>
                                                    <div style={{
                                                        padding: '10px 14px', background: 'white', borderRadius: 8,
                                                        border: '1px solid rgba(239,68,68,0.15)', fontSize: '0.75rem',
                                                    }}>
                                                        <div style={{ fontWeight: 700, color: '#dc2626', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
                                                            <XmarkCircle width={13} height={13} />
                                                            {errorLabel(link)}
                                                        </div>
                                                        <div style={{ color: '#475569', marginBottom: 6 }}>
                                                            {link.statusCode === 404
                                                                ? 'This page has been removed or moved without a redirect.'
                                                                : link.statusCode === 403 || link.statusCode === 401
                                                                    ? 'The page exists but is refusing connections. Visitors see a "Forbidden" error.'
                                                                    : link.statusCode && link.statusCode >= 500
                                                                        ? 'The destination server is having technical problems.'
                                                                        : 'This URL is completely unreachable — the page may have been deleted or never existed.'}
                                                        </div>
                                                        <div style={{ color: '#3f6212', fontWeight: 600, display: 'flex', alignItems: 'flex-start', gap: 5 }}>
                                                            <LightBulb width={13} height={13} style={{ flexShrink: 0, marginTop: 1 }} />
                                                            {link.statusCode === 404
                                                                ? 'Create the missing page or update this link to point to a working URL.'
                                                                : link.statusCode === 403 || link.statusCode === 401
                                                                    ? 'Check page permissions or remove this link if it points to a private resource.'
                                                                    : link.statusCode && link.statusCode >= 500
                                                                        ? 'Check again in a few hours. If it persists, contact the destination site.'
                                                                        : 'Remove this link or redirect it to a working page.'}
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ── Pagination ── */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: '0.73rem', color: '#94a3b8' }}>
                        Showing {from}–{to} of {total.toLocaleString()} links
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                        <button
                            onClick={() => setPage(p => Math.max(p - 1, 1))}
                            disabled={page <= 1}
                            style={{
                                padding: '6px 14px', borderRadius: 8, border: '1.5px solid #e5e5e5',
                                background: page <= 1 ? '#f8f8f8' : '#fff', color: page <= 1 ? '#cbd5e1' : '#111',
                                fontSize: '0.75rem', fontWeight: 700, cursor: page <= 1 ? 'not-allowed' : 'pointer',
                                fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 5,
                            }}
                        >
                            <ArrowLeft width={13} height={13} /> Prev
                        </button>
                        <span style={{ fontSize: '0.73rem', padding: '6px 10px', color: '#111', fontWeight: 700 }}>
                            {page} / {totalPages}
                        </span>
                        <button
                            onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                            disabled={page >= totalPages}
                            style={{
                                padding: '6px 14px', borderRadius: 8, border: '1.5px solid #e5e5e5',
                                background: page >= totalPages ? '#f8f8f8' : '#fff', color: page >= totalPages ? '#cbd5e1' : '#111',
                                fontSize: '0.75rem', fontWeight: 700, cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                                fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 5,
                            }}
                        >
                            Next <ArrowRight width={13} height={13} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
