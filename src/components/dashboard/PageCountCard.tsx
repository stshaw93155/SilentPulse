'use client'

import { useState, useEffect, useCallback } from 'react'
import { FileText, RefreshCw, ExternalLink } from '@/lib/icons'

interface PageCountCardProps {
    websiteId: string
    initialCount?: number
    lastScannedAt?: string | null
}

// ── Same base tokens as MonitoringCards.tsx ──────────────────────────────────
const cardBase: React.CSSProperties = {
    background: '#fff',
    borderRadius: 16,
    border: '1px solid #e2e8f0',
    padding: '16px 20px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
    minHeight: 100,
}
const labelStyle: React.CSSProperties = {
    fontSize: '0.65rem', color: '#94a3b8',
    textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600,
}
const valueStyle: React.CSSProperties = { fontSize: '0.82rem', fontWeight: 600, color: '#0f172a' }
const rowStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }

// Dashboard accent colours (from WebsiteDetail.module.css)
const ACCENT = '#A3FF3F'   // lime green — same as "Scan Links" button
const ACCENT_TEXT = '#3a7d00'   // dark green — same as statusUp text
const ACCENT_BG = 'rgba(163,255,63,0.15)'

function Skeleton() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
            {[80, 60, 70].map((w, i) => (
                <div key={i} style={{
                    height: 12, borderRadius: 6, width: `${w}%`,
                    background: 'linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)',
                    backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite',
                }} />
            ))}
            <style>{`@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
        </div>
    )
}

export default function PageCountCard({ websiteId, initialCount = 0, lastScannedAt }: PageCountCardProps) {
    const [count, setCount] = useState(initialCount)
    const [scanning, setScanning] = useState(false)
    const [scanTime, setScanTime] = useState<number | null>(null)
    const [lastScan, setLastScan] = useState<string | null>(lastScannedAt ?? null)
    const [pages, setPages] = useState<string[]>([])
    const [showPages, setShowPages] = useState(false)
    const [loading, setLoading] = useState(true)
    const [source, setSource] = useState<'sitemap' | 'crawl' | null>(null)

    // Derived from actual crawled pages — always correct regardless of DB state
    const scannedOrigin = pages.length > 0
        ? (() => { try { return new URL(pages[0]).hostname } catch { return null } })()
        : null

    const fetchCount = useCallback(async () => {
        try {
            const res = await fetch(`/api/websites/${websiteId}/page-count`)
            if (!res.ok) return
            const data = await res.json()
            setCount(data.totalPages ?? 0)
            setLastScan(data.lastScannedAt ?? null)
        } catch { /* silent */ } finally { setLoading(false) }
    }, [websiteId])

    // Hard reset when website changes
    useEffect(() => {
        setCount(0); setScanning(false); setScanTime(null); setLastScan(null)
        setPages([]); setShowPages(false); setLoading(true); setSource(null)
    }, [websiteId])

    useEffect(() => { fetchCount() }, [fetchCount])

    const handleScan = async () => {
        setScanning(true); setScanTime(null); setPages([])
        try {
            const res = await fetch(`/api/websites/${websiteId}/page-count`, { method: 'POST' })
            if (!res.ok) throw new Error('Failed')
            const data = await res.json()
            setCount(data.totalPages ?? 0)
            setPages(data.pagesDiscovered ?? [])
            setScanTime(data.scanDurationMs ?? null)
            setSource(data.source ?? null)
            setLastScan(new Date().toISOString())
        } catch { /* silent */ } finally { setScanning(false) }
    }

    const fmt = (d: string | null) => {
        if (!d) return '—'
        return new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    }

    const dotColor = count > 0 ? ACCENT_TEXT : '#94a3b8'

    return (
        <div style={cardBase}>
            {/* ── Header (matches SSL / DNS card pattern) ── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: dotColor, flexShrink: 0, transition: 'background 0.3s' }} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Page Counter</span>
                {count > 0 && (
                    <span style={{ marginLeft: 'auto', fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: ACCENT_BG, color: ACCENT_TEXT }}>
                        {count.toLocaleString()} pages
                    </span>
                )}
                <button
                    onClick={handleScan}
                    disabled={scanning}
                    title={scanning ? 'Scanning…' : 'Scan now'}
                    style={{
                        marginLeft: count > 0 ? 6 : 'auto',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        width: 26, height: 26, borderRadius: 6,
                        background: scanning ? '#f1f5f9' : '#f0f0f0',
                        border: '1px solid #e2e8f0',
                        cursor: scanning ? 'not-allowed' : 'pointer',
                        color: '#555', flexShrink: 0, transition: 'all 0.15s',
                    }}
                >
                    <RefreshCw size={13} style={{ animation: scanning ? 'spin 0.8s linear infinite' : 'none' }} />
                </button>
            </div>

            {/* ── Body ── */}
            {loading ? <Skeleton /> : (
                <>
                    <div style={rowStyle}>
                        <span style={labelStyle}>Total pages</span>
                        <span style={{ ...valueStyle, color: count > 0 ? ACCENT_TEXT : '#94a3b8' }}>
                            {count > 0 ? count.toLocaleString() : '—'}
                        </span>
                    </div>

                    <div style={rowStyle}>
                        <span style={labelStyle}>Detected via</span>
                        <span style={valueStyle}>{source === 'sitemap' ? 'Sitemap' : source === 'crawl' ? 'Crawl' : '—'}</span>
                    </div>

                    <div style={rowStyle}>
                        <span style={labelStyle}>Last scan</span>
                        <span style={valueStyle}>{fmt(lastScan)}</span>
                    </div>

                    {scanTime !== null && (
                        <div style={rowStyle}>
                            <span style={labelStyle}>Scan duration</span>
                            <span style={{ ...valueStyle, color: '#22c55e' }}>{(scanTime / 1000).toFixed(1)}s</span>
                        </div>
                    )}

                    {scannedOrigin && (
                        <div style={rowStyle}>
                            <span style={labelStyle}>Scanned URL</span>
                            <span style={{ ...valueStyle, fontSize: '0.72rem', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                title={scannedOrigin}>
                                {scannedOrigin}
                            </span>
                        </div>
                    )}

                    {count === 0 && !scanning && (
                        <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0' }}>
                            Click <RefreshCw size={10} style={{ display: 'inline', verticalAlign: 'middle' }} /> to count pages
                        </p>
                    )}

                    {/* Pages list */}
                    {pages.length > 0 && (
                        <>
                            <button
                                onClick={() => setShowPages(v => !v)}
                                style={{
                                    marginTop: 8, width: '100%', padding: '5px 0',
                                    background: '#f8fafc', border: '1px solid #e2e8f0',
                                    borderRadius: 8, cursor: 'pointer',
                                    fontSize: '0.7rem', fontWeight: 600, color: '#64748b',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                                }}
                            >
                                <FileText size={11} />
                                {showPages ? 'Hide pages' : `View all ${pages.length.toLocaleString()} pages`}
                            </button>
                            {showPages && (
                                <div style={{
                                    marginTop: 8, maxHeight: 200, overflowY: 'auto',
                                    background: '#f8fafc', borderRadius: 8,
                                    border: '1px solid #e2e8f0', padding: '6px 10px',
                                    display: 'flex', flexDirection: 'column', gap: 2,
                                }}>
                                    {pages.map((p, i) => (
                                        <a key={i} href={p} target="_blank" rel="noopener noreferrer"
                                            style={{ fontSize: '0.68rem', color: ACCENT_TEXT, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}
                                            onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
                                            onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
                                        >
                                            <ExternalLink size={10} style={{ flexShrink: 0 }} />
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {p.replace(/^https?:\/\//, '')}
                                            </span>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </>
            )}

            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    )
}
