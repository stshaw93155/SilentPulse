'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import {
    ArrowLeft, ExternalLink, CheckCircle, XCircle, Clock,
    Link2, AlertTriangle, Play, Settings, Share2, Loader2, TrendingUp
} from '@/lib/icons'
import { formatDistanceToNow, format } from 'date-fns'
import styles from './WebsiteDetail.module.css'
import { ResponseTimeChart } from './analytics/ResponseTimeChart'
import { UptimeGauge } from './analytics/UptimeGauge'
import { TrafficOverview } from './analytics/TrafficOverview'
import { TrackingSnippet } from './analytics/TrackingSnippet'
import CrawlProgress from './CrawlProgress'
import RegionalHealthPanel from './RegionalHealthPanel'
import BrokenLinksPanel, { RevenueBanner } from './BrokenLinksPanel'
import AllLinksTable from './AllLinksTable'
import { SslCard, DnsCard, ApdexCard } from './MonitoringCards'



interface WebsiteData {
    id: string
    name: string
    url: string
    checkInterval: number
    isActive: boolean
    statusPageSlug: string | null
    publicSlug: string | null
    isUp: boolean
    lastCheck: Date | null
    stats: {
        uptime24h: number
        uptime7d: number
        uptime30d: number
        avgResponse24h: number | null
        currentResponseTime: number | null
    }
    recentChecks: Array<{
        id: string
        checkedAt: Date
        isUp: boolean
        responseTime: number | null
        statusCode: number | null
    }>
    brokenLinks: Array<{
        id: string
        sourceUrl: string
        brokenUrl: string
        linkText: string | null
        errorType: string
        statusCode: number | null
        discoveredAt: Date
    }>
    incidents: Array<{
        id: string
        type: string
        startedAt: Date
        resolvedAt: Date | null
        duration: number | null
    }>
    planTier?: string
    siteProfile?: string | null
    monthlyRevenueEstimate?: number | null
    totalLinksScanned?: number
    firstDetectedAt?: Date | null
}

function _ShareHealthButton({ slug, siteName }: { slug: string; siteName: string }) {
    const [copied, setCopied] = useState(false)
    const [open, setOpen] = useState(false)
    const url = typeof window !== 'undefined'
        ? `${window.location.origin}/site/${slug}/health`
        : `/site/${slug}/health`

    const copy = () => {
        navigator.clipboard.writeText(url).catch(() => { })
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div style={{ position: 'relative' }}>
            <button
                onClick={() => { copy(); setOpen(o => !o) }}
                title="Share Health Page"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 9999, background: copied ? '#A3FF3F' : '#fff', border: '1px solid #ebebeb', color: '#111111', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: '0.78rem' }}
            >
                <Share2 size={13} />
                {copied ? 'Copied!' : 'Health Page'}
            </button>
            {open && (
                <div style={{ position: 'absolute', top: 44, right: 0, zIndex: 999, background: '#fff', border: '1px solid #ebebeb', borderRadius: 12, padding: '12px 14px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: 260 }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#8B8B8B', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Public Health Page</div>
                    <div style={{ background: '#f8f8f8', borderRadius: 8, padding: '8px 10px', fontSize: '0.72rem', fontFamily: 'monospace', color: '#111', wordBreak: 'break-all', marginBottom: 10 }}>{url}</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={copy} style={{ flex: 1, padding: '7px 10px', borderRadius: 8, background: '#111', color: '#A3FF3F', border: 'none', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                            {copied ? '✓ Copied' : 'Copy link'}
                        </button>
                        <a href={url} target="_blank" rel="noopener noreferrer" style={{ flex: 1, padding: '7px 10px', borderRadius: 8, background: '#A3FF3F', color: '#111', border: 'none', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', textAlign: 'center' }}>
                            Open ↗
                        </a>
                    </div>
                    <button onClick={() => setOpen(false)} style={{ position: 'absolute', top: 8, right: 10, background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: '#8B8B8B', fontWeight: 700 }}>×</button>
                </div>
            )}
        </div>
    )
}

export default function WebsiteDetail({

    website,
    initialTab = 'overview',
    sslCheck = null,
    dnsCheck = null,
    apdexScore = null,
}: {
    website: WebsiteData
    initialTab?: string
    sslCheck?: object | null
    dnsCheck?: object | null
    apdexScore?: object | null
}) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const pathname = usePathname()

    // Get active tab from URL or use the initialTab prop passed from server
    const activeTab = (searchParams.get('tab') as 'overview' | 'analytics' | 'settings') || (initialTab as 'overview' | 'analytics' | 'settings')

    const [isChecking, setIsChecking] = useState(false)
    const [isScanning, setIsScanning] = useState(false)
    // const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'settings'>('overview') // Replaced by URL state
    const [checkResult, setCheckResult] = useState<{ isUp: boolean; message: string } | null>(null)
    const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

    // Analytics Data
    const [analyticsData, setAnalyticsData] = useState<any>(null)
    const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false)

    // Fetch Analytics when tab changes
    const loadAnalytics = async () => {
        setIsLoadingAnalytics(true)
        try {
            const res = await fetch(`/api/websites/${website.id}/analytics`)
            const data = await res.json()
            setAnalyticsData(data)
        } catch (error) {
            console.error('Failed to load analytics', error)
        } finally {
            setIsLoadingAnalytics(false)
        }
    }

    // Effect to check analytics data loading if initial load is 'analytics' tab
    // Effect to check analytics data loading if initial load is 'analytics' tab
    useEffect(() => {
        let interval: NodeJS.Timeout

        if (activeTab === 'analytics') {
            if (!analyticsData) loadAnalytics()

            // Poll every 10 seconds for live data
            interval = setInterval(loadAnalytics, 10000)
        }

        return () => clearfix(interval)
    }, [activeTab, analyticsData])

    function clearfix(i: NodeJS.Timeout) {
        if (i) clearInterval(i)
    }

    const handleSendTestSignal = async () => {
        try {
            setScanMessage({ type: 'success', message: 'Sending test signal...' })
            await fetch('/api/analytics/track', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    websiteId: website.id,
                    url: website.url,
                    referrer: 'http://test-signal.com'
                })
            })
            setScanMessage({ type: 'success', message: 'Test signal sent! Refreshing stats...' })
            loadAnalytics()
            // Clear success message after 3s
            setTimeout(() => setScanMessage(null), 3000)
        } catch (e) {
            setScanMessage({ type: 'error', message: 'Failed to send test signal' })
        }
    }

    const handleTabChange = (tab: 'overview' | 'analytics' | 'settings') => {
        // Update URL shallowly
        const params = new URLSearchParams(searchParams)
        params.set('tab', tab)
        router.push(`${pathname}?${params.toString()}`, { scroll: false })

        if (tab === 'analytics' && !analyticsData) {
            loadAnalytics()
        }
    }

    const handleCheckNow = async () => {
        setIsChecking(true)
        setCheckResult(null)
        try {
            const res = await fetch(`/api/websites/${website.id}/check`, { method: 'POST' })
            const data = await res.json()
            if (res.ok) {
                setCheckResult({ isUp: data.isUp, message: data.message })
            }
            router.refresh()
        } catch (error) {
            console.error('Check failed:', error)
        } finally {
            setIsChecking(false)
        }
    }

    const handleScanLinks = async () => {
        setIsScanning(true)
        setScanMessage(null)
        try {
            const res = await fetch(`/api/websites/${website.id}/crawl`, { method: 'POST' })
            const data = await res.json()

            if (res.ok) {
                setScanMessage({
                    type: 'success',
                    message: 'Link scan started! This may take a few minutes. Results will appear below.'
                })
                // Refresh page after 5 seconds to show results
                setTimeout(() => router.refresh(), 5000)
            } else if (res.status === 403) {
                // Plan doesn't allow scanning
                setScanMessage({
                    type: 'error',
                    message: data.message || 'Upgrade your plan to unlock broken link scanning'
                })
            } else if (res.status === 429) {
                // Frequency limit reached
                const nextScanDate = data.nextScanAvailable ? new Date(data.nextScanAvailable) : null
                const message = data.message || 'Scan frequency limit reached. Please try again later.'
                setScanMessage({
                    type: 'error',
                    message: nextScanDate
                        ? `${message} Next scan available: ${format(nextScanDate, 'MMM d, yyyy HH:mm')}`
                        : message
                })
            } else {
                setScanMessage({
                    type: 'error',
                    message: data.error || 'Failed to start scan'
                })
            }
        } catch (error) {
            console.error('Scan failed:', error)
            setScanMessage({
                type: 'error',
                message: 'Failed to start scan. Please try again.'
            })
        } finally {
            setIsScanning(false)
        }
    }

    // Prepare chart data
    const responseTimeData = website.recentChecks
        .slice(0, 24)
        .reverse()
        .map(c => ({
            time: format(new Date(c.checkedAt), 'HH:mm'),
            value: c.responseTime || 0,
        }))

    return (
        <div style={{ padding: '24px 28px', minHeight: '100vh', background: '#f0f0f0', fontFamily: '"Inter", sans-serif', boxSizing: 'border-box' }}>

            {/* ── Page Header ──────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
                {/* Left: back + title */}
                <div>
                    <Link href="/dashboard/websites" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', fontWeight: 600, color: '#9ca3af', textDecoration: 'none', marginBottom: 8 }}>
                        <ArrowLeft size={13} />
                        Back to Websites
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {/* Live pulse dot */}
                        <span style={{ position: 'relative', display: 'inline-flex' }}>
                            <span style={{ width: 10, height: 10, borderRadius: '50%', background: website.isUp ? '#A3FF3F' : '#ef4444', display: 'block' }} />
                            <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: website.isUp ? '#A3FF3F' : '#ef4444', animation: 'ping 1.5s ease-in-out infinite', opacity: 0.4 }} />
                        </span>
                        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, color: '#111111', letterSpacing: '-0.04em' }}>{website.name}</h1>
                        <a href={website.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.72rem', color: '#9ca3af', textDecoration: 'none', fontWeight: 500 }}>
                            {website.url.replace(/^https?:\/\//, '')}
                            <ExternalLink size={11} />
                        </a>
                    </div>
                </div>

                {/* Right: action buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {checkResult && (
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '5px 12px', borderRadius: 999, background: checkResult.isUp ? 'rgba(163,255,63,0.15)' : 'rgba(239,68,68,0.1)', color: checkResult.isUp ? '#3a7d00' : '#ef4444' }}>
                            {checkResult.isUp ? '✓ Up' : '✗ Down'} · {checkResult.message}
                        </span>
                    )}
                    {scanMessage && (
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, padding: '5px 12px', borderRadius: 999, background: scanMessage.type === 'success' ? 'rgba(163,255,63,0.12)' : 'rgba(239,68,68,0.08)', color: scanMessage.type === 'success' ? '#3a7d00' : '#ef4444', maxWidth: 280 }}>
                            {scanMessage.message}
                            <button onClick={() => setScanMessage(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 6, fontWeight: 800, color: 'inherit', fontSize: '0.85rem' }}>×</button>
                        </span>
                    )}
                    <button onClick={handleCheckNow} disabled={isChecking} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 9999, background: isChecking ? '#e5e5e5' : '#111111', color: isChecking ? '#888' : '#A3FF3F', fontWeight: 700, fontSize: '0.82rem', border: 'none', cursor: isChecking ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                        {isChecking ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Play size={13} />}
                        Check Now
                    </button>
                    <button onClick={handleScanLinks} disabled={isScanning} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 9999, background: '#A3FF3F', color: '#111111', fontWeight: 800, fontSize: '0.82rem', border: 'none', cursor: isScanning ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                        {isScanning ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Link2 size={13} />}
                        Scan Links
                    </button>
                    {website.statusPageSlug && (
                        <Link href={`/status/${website.statusPageSlug}`} target="_blank" title="Status page" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 38, height: 38, borderRadius: 9999, background: '#fff', border: '1px solid #ebebeb', color: '#111111', textDecoration: 'none' }}>
                            <Share2 size={15} />
                        </Link>
                    )}
                    {website.publicSlug && (
                        <_ShareHealthButton slug={website.publicSlug} siteName={website.name} />
                    )}
                    <Link href={`/dashboard/websites/${website.id}/settings`} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 38, height: 38, borderRadius: 9999, background: '#fff', border: '1px solid #ebebeb', color: '#111111', textDecoration: 'none' }}>
                        <Settings size={15} />
                    </Link>
                </div>
            </div>

            {/* ── Tabs ─────────────────────────────────────────── */}
            <div style={{ display: 'inline-flex', background: '#e8e8e8', borderRadius: 9999, padding: 3, marginBottom: 18, gap: 2 }}>
                {([['overview', 'Overview'], ['analytics', 'Analytics']] as const).map(([key, label]) => (
                    <button key={key} onClick={() => handleTabChange(key)}
                        style={{ padding: '6px 18px', borderRadius: 9999, border: 'none', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', transition: 'all 150ms', background: activeTab === key ? '#111111' : 'transparent', color: activeTab === key ? '#A3FF3F' : '#6b7280' }}>
                        {label}
                    </button>
                ))}
            </div>

            {activeTab === 'analytics' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ background: '#fff', borderRadius: 20, padding: '18px 20px', border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: 10 }}>
                        <button onClick={handleSendTestSignal} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 9999, background: '#111111', color: '#A3FF3F', fontWeight: 700, fontSize: '0.8rem', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
                            <TrendingUp size={14} />
                            Send Test Signal
                        </button>
                    </div>
                    <div style={{ background: '#fff', borderRadius: 20, border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                        <TrackingSnippet websiteId={website.id} />
                    </div>
                    {isLoadingAnalytics ? (
                        <div style={{ background: '#fff', borderRadius: 20, border: '1px solid #ebebeb', padding: '40px', textAlign: 'center' }}>
                            <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: '#9ca3af' }} />
                            <p style={{ color: '#9ca3af', marginTop: 12 }}>Loading analytics...</p>
                        </div>
                    ) : (
                        <div style={{ background: '#fff', borderRadius: 20, border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                            <TrafficOverview pageViews={analyticsData?.pageViews} stats={analyticsData?.stats} />
                        </div>
                    )}
                </div>
            ) : (
                <>
                    {/* ── ROW 1: Hero Stat Cards (Donezo style) ─────────────────── */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 18 }}>

                        {/* Card 1 — HERO (dark/filled like Donezo's "Total Projects") */}
                        <div style={{
                            background: '#111111', borderRadius: 20, padding: '22px 24px',
                            position: 'relative', overflow: 'hidden',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.18)',
                        }}>
                            {/* Decorative circle */}
                            <div style={{ position: 'absolute', top: -18, right: -18, width: 80, height: 80, borderRadius: '50%', background: 'rgba(163,255,63,0.12)' }} />
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Uptime 24h</span>
                                <div style={{ width: 28, height: 28, borderRadius: 9, background: 'rgba(163,255,63,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <TrendingUp size={14} color="#A3FF3F" />
                                </div>
                            </div>
                            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#ffffff', letterSpacing: '-0.04em', lineHeight: 1 }}>
                                {website.stats.uptime24h}%
                            </div>
                            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <div style={{ width: 7, height: 7, borderRadius: '50%', background: website.isUp ? '#A3FF3F' : '#ef4444', boxShadow: website.isUp ? '0 0 6px #A3FF3F' : '0 0 6px #ef4444' }} />
                                <span style={{ fontSize: '0.72rem', color: website.isUp ? '#A3FF3F' : '#ef4444', fontWeight: 600 }}>
                                    {website.isUp ? 'Currently Online' : 'Currently Offline'}
                                </span>
                            </div>
                        </div>

                        {/* Card 2 — Response Time */}
                        <div style={{ background: '#fff', borderRadius: 20, padding: '22px 24px', border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Avg Response</span>
                                <div style={{ width: 28, height: 28, borderRadius: 9, background: 'rgba(139,92,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Clock size={14} color="#8B5CF6" />
                                </div>
                            </div>
                            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#111111', letterSpacing: '-0.04em', lineHeight: 1 }}>
                                {website.stats.avgResponse24h ?? '—'}<span style={{ fontSize: '1rem', fontWeight: 600, color: '#9ca3af' }}>ms</span>
                            </div>
                            <div style={{ marginTop: 10, fontSize: '0.72rem', color: '#9ca3af', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
                                <TrendingUp size={12} color="#A3FF3F" />
                                Current: {website.stats.currentResponseTime ?? '—'}ms
                            </div>
                        </div>

                        {/* Card 3 — Broken Links */}
                        <div style={{ background: '#fff', borderRadius: 20, padding: '22px 24px', border: `1px solid ${website.brokenLinks.length > 0 ? 'rgba(239,68,68,0.2)' : '#ebebeb'}`, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Broken Links</span>
                                <div style={{ width: 28, height: 28, borderRadius: 9, background: website.brokenLinks.length > 0 ? 'rgba(239,68,68,0.1)' : 'rgba(163,255,63,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Link2 size={14} color={website.brokenLinks.length > 0 ? '#ef4444' : '#3a7d00'} />
                                </div>
                            </div>
                            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: website.brokenLinks.length > 0 ? '#ef4444' : '#111111', letterSpacing: '-0.04em', lineHeight: 1 }}>
                                {website.brokenLinks.length}
                            </div>
                            <div style={{ marginTop: 10, fontSize: '0.72rem', color: website.brokenLinks.length > 0 ? '#ef4444' : '#9ca3af', fontWeight: 600 }}>
                                {website.brokenLinks.length > 0 ? '⚠ Needs attention' : '✓ All links working'}
                            </div>
                        </div>

                        {/* Card 4 — Incidents */}
                        <div style={{ background: '#fff', borderRadius: 20, padding: '22px 24px', border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Incidents</span>
                                <div style={{ width: 28, height: 28, borderRadius: 9, background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <AlertTriangle size={14} color="#f59e0b" />
                                </div>
                            </div>
                            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#111111', letterSpacing: '-0.04em', lineHeight: 1 }}>
                                {website.incidents.length}
                            </div>
                            <div style={{ marginTop: 10, fontSize: '0.72rem', color: '#9ca3af', fontWeight: 500 }}>
                                Last checked {website.lastCheck ? formatDistanceToNow(new Date(website.lastCheck), { addSuffix: true }) : 'never'}
                            </div>
                        </div>
                    </div>

                    {/* ── ROW 2: Chart Left + Uptime Breakdown Right ────────────── */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 14, marginBottom: 14 }}>

                        {/* Response Time Chart */}
                        <div style={{ background: '#fff', borderRadius: 20, padding: '22px 24px', border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                                <div style={{ width: 32, height: 32, borderRadius: 10, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <TrendingUp size={16} color="#A3FF3F" />
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>Response Time</div>
                                    <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>Last 24 hours · ms</div>
                                </div>
                            </div>
                            <ResponseTimeChart data={responseTimeData} />
                        </div>

                        {/* Uptime Breakdown */}
                        <div style={{ background: '#fff', borderRadius: 20, padding: '22px 24px', border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                                <div style={{ width: 32, height: 32, borderRadius: 10, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Clock size={16} color="#A3FF3F" />
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>Uptime Score</div>
                                    <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>30-day breakdown</div>
                                </div>
                            </div>

                            {/* Big uptime number */}
                            <div style={{ textAlign: 'center', marginBottom: 20 }}>
                                <div style={{ fontSize: '3rem', fontWeight: 900, color: '#111111', letterSpacing: '-0.05em', lineHeight: 1 }}>
                                    {website.stats.uptime30d}
                                    <span style={{ fontSize: '1.2rem', color: '#9ca3af' }}>%</span>
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: 2 }}>30-day uptime</div>
                            </div>

                            {/* Bars */}
                            {[
                                { label: '24h', val: website.stats.uptime24h },
                                { label: '7d', val: website.stats.uptime7d },
                                { label: '30d', val: website.stats.uptime30d },
                            ].map(({ label, val }) => (
                                <div key={label} style={{ marginBottom: 14 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#9ca3af' }}>{label}</span>
                                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#111111' }}>{val}%</span>
                                    </div>
                                    <div style={{ height: 7, background: '#f0f0f0', borderRadius: 99 }}>
                                        <div style={{
                                            height: '100%', borderRadius: 99, width: `${val}%`,
                                            background: val >= 99 ? '#A3FF3F' : val >= 95 ? '#f59e0b' : '#ef4444',
                                            transition: 'width 0.6s ease',
                                        }} />
                                    </div>
                                </div>
                            ))}

                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 8, borderTop: '1px solid #f0f0f0' }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: website.isUp ? '#A3FF3F' : '#ef4444' }} />
                                <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: 500 }}>
                                    {website.isUp ? 'Online now' : 'Offline now'}
                                    {' · '}Every {website.checkInterval}m
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* ── ROW 3: SSL / DNS / Apdex + Recent Checks ─────────────── */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 14, marginBottom: 14 }}>

                        {/* Left: SSL, DNS, Apdex in a sub-grid */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
                                <SslCard ssl={sslCheck as Parameters<typeof SslCard>[0]['ssl']} />
                                <DnsCard dns={dnsCheck as Parameters<typeof DnsCard>[0]['dns']} />
                                <ApdexCard apdex={apdexScore as Parameters<typeof ApdexCard>[0]['apdex']} />
                            </div>
                            {/* Crawl Progress under SSL/DNS */}
                            <CrawlProgress websiteId={website.id} />
                            <RegionalHealthPanel websiteId={website.id} planTier={website.planTier || 'FREE'} websiteName={website.name} />
                        </div>

                        {/* Right: Recent Checks */}
                        <div style={{ background: '#fff', borderRadius: 20, padding: '22px 24px', border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                                <div style={{ width: 32, height: 32, borderRadius: 10, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <CheckCircle size={16} color="#A3FF3F" />
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>Recent Checks</div>
                                    <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>Last 10 uptime checks</div>
                                </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {website.recentChecks.slice(0, 10).map(check => (
                                    <div key={check.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 12, background: '#fafafa' }}>
                                        <div style={{ width: 28, height: 28, borderRadius: 8, background: check.isUp ? 'rgba(163,255,63,0.15)' : 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            {check.isUp ? <CheckCircle size={13} color="#3a7d00" /> : <XCircle size={13} color="#ef4444" />}
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#111111' }}>
                                                {format(new Date(check.checkedAt), 'HH:mm:ss')}
                                            </div>
                                            <div style={{ fontSize: '0.65rem', color: '#9ca3af' }}>
                                                {check.statusCode ? `HTTP ${check.statusCode}` : 'Error'}
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#111111', flexShrink: 0 }}>
                                            {check.responseTime ? `${check.responseTime}ms` : '—'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* ── ROW 4: Revenue Impact (full width, only if profile set) ── */}
                    {website.siteProfile && website.brokenLinks.length > 0 && (
                        <div style={{
                            background: '#fff',
                            borderRadius: 20, padding: '22px 24px',
                            border: '1px solid #ebebeb',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                            marginBottom: 14,
                        }}>
                            {/* Card header — same style as other cards */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                                <div style={{ width: 32, height: 32, borderRadius: 10, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <TrendingUp size={16} color="#A3FF3F" />
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>
                                        Estimated Revenue Impact
                                    </div>
                                    <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>
                                        {website.brokenLinks.length} confirmed broken link{website.brokenLinks.length !== 1 ? 's' : ''} · estimates only
                                    </div>
                                </div>
                            </div>

                            <RevenueBanner
                                links={website.brokenLinks}
                                websiteUrl={website.url}
                                siteProfile={website.siteProfile as import('@/lib/revenue-loss').SiteProfile}
                                monthlyRevenueEstimate={website.monthlyRevenueEstimate}
                                totalLinksScanned={website.totalLinksScanned}
                                firstDetectedAt={website.firstDetectedAt ? new Date(website.firstDetectedAt) : null}
                            />
                        </div>
                    )}

                    {/* ── ROW 5: Broken Links (full width) ────────────────────────── */}
                    <div style={{ background: '#fff', borderRadius: 20, padding: '22px 24px', border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 10, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Link2 size={16} color="#A3FF3F" />
                            </div>
                            <div>
                                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>
                                    Broken Links
                                    {website.brokenLinks.length > 0 && (
                                        <span style={{ marginLeft: 8, background: '#ef4444', color: '#fff', fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderRadius: 999 }}>
                                            {website.brokenLinks.length}
                                        </span>
                                    )}
                                </div>
                                <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>Confirmed broken links found on {website.name}</div>
                            </div>
                        </div>
                        <BrokenLinksPanel
                            links={website.brokenLinks}
                            websiteName={website.name}
                            websiteUrl={website.url}
                            siteProfile={website.siteProfile}
                            monthlyRevenueEstimate={website.monthlyRevenueEstimate}
                            totalLinksScanned={website.totalLinksScanned}
                            firstDetectedAt={website.firstDetectedAt ? new Date(website.firstDetectedAt) : null}
                        />
                    </div>

                    {/* ── ROW 5: Recent Incidents (full width) ──────────────────── */}
                    <div style={{ background: '#fff', borderRadius: 20, padding: '22px 24px', border: '1px solid #ebebeb', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 10, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <AlertTriangle size={16} color="#A3FF3F" />
                            </div>
                            <div>
                                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111111' }}>Recent Incidents</div>
                                <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>Downtime and performance incidents</div>
                            </div>
                        </div>
                        {website.incidents.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '28px 0', color: '#9ca3af' }}>
                                <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(163,255,63,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                                    <CheckCircle size={24} color="#A3FF3F" />
                                </div>
                                <p style={{ fontWeight: 600, color: '#111111', margin: '0 0 4px', fontSize: '0.9rem' }}>No incidents recorded</p>
                                <p style={{ fontSize: '0.75rem', color: '#9ca3af', margin: 0 }}>Your site has been running without incidents</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {website.incidents.map(incident => (
                                    <div key={incident.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 14, background: '#fafafa', border: '1px solid #f0f0f0' }}>
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: incident.resolvedAt ? '#A3FF3F' : '#ef4444', flexShrink: 0, boxShadow: incident.resolvedAt ? 'none' : '0 0 6px rgba(239,68,68,0.5)' }} />
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#111111' }}>
                                                {incident.type === 'DOWNTIME' ? 'Downtime' : incident.type}
                                            </span>
                                            <span style={{ fontSize: '0.72rem', color: '#9ca3af', marginLeft: 8 }}>
                                                {format(new Date(incident.startedAt), 'MMM d, yyyy HH:mm')}
                                                {incident.resolvedAt && ` – ${format(new Date(incident.resolvedAt), 'HH:mm')}`}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: incident.resolvedAt ? '#6b7280' : '#ef4444', flexShrink: 0 }}>
                                            {incident.duration ? formatDuration(incident.duration) : incident.resolvedAt ? 'Resolved' : 'Ongoing'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* ── ROW 6: All Scanned Links (self-contained card) ─────────── */}
                    <AllLinksTable
                        websiteId={website.id}
                        websiteUrl={website.url}
                        websiteName={website.name}
                    />
                </>
            )}
        </div>
    )
}

function generateUptimeBar(checks: WebsiteData['recentChecks']) {
    const now = Date.now()
    const hourAgo = now - 24 * 60 * 60 * 1000
    const bars = 48 // 30-minute intervals

    return Array.from({ length: bars }, (_, i) => {
        const barTime = hourAgo + (i * (24 * 60 * 60 * 1000 / bars))
        const barEnd = barTime + (24 * 60 * 60 * 1000 / bars)

        const checksInBar = checks.filter(c => {
            const checkTime = new Date(c.checkedAt).getTime()
            return checkTime >= barTime && checkTime < barEnd
        })

        const isUp = checksInBar.length === 0 || checksInBar.some(c => c.isUp)

        return { time: barTime, isUp }
    })
}

function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds}s`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}
