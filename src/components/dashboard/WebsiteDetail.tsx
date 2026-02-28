'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import {
    ArrowLeft, ExternalLink, CheckCircle, XCircle, Clock,
    Link2, AlertTriangle, Play, Settings, Share2, Loader2, TrendingUp
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import styles from './WebsiteDetail.module.css'
import { ResponseTimeChart } from './analytics/ResponseTimeChart'
import { UptimeGauge } from './analytics/UptimeGauge'
import { TrafficOverview } from './analytics/TrafficOverview'
import { TrackingSnippet } from './analytics/TrackingSnippet'
import CrawlProgress from './CrawlProgress'
import RegionalHealthPanel from './RegionalHealthPanel'



interface WebsiteData {
    id: string
    name: string
    url: string
    checkInterval: number
    isActive: boolean
    statusPageSlug: string | null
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
}

export default function WebsiteDetail({ website, initialTab = 'overview' }: { website: WebsiteData, initialTab?: string }) {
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
        <div className={styles.container}>
            <div className={styles.header}>
                <Link href="/dashboard/websites" className={styles.backLink}>
                    <ArrowLeft size={18} />
                    Back to Websites
                </Link>

                <div className={styles.headerMain}>
                    <div className={styles.titleSection}>
                        <div className={styles.status}>
                            <div className={`${styles.pulseDot} ${website.isUp ? styles.pulseUp : styles.pulseDown}`} />
                            {website.isUp ? (
                                <CheckCircle size={20} className={styles.statusUp} />
                            ) : (
                                <XCircle size={20} className={styles.statusDown} />
                            )}
                        </div>
                        <h1 className={styles.title}>{website.name}</h1>
                        <a href={website.url} target="_blank" rel="noopener noreferrer" className={styles.url}>
                            {website.url.replace(/^https?:\/\//, '')}
                            <ExternalLink size={12} />
                        </a>
                    </div>

                    <div className={styles.headerActions}>
                        <button onClick={handleCheckNow} className={styles.checkBtn} disabled={isChecking}>
                            {isChecking ? <Loader2 size={14} className={styles.spinner} /> : <Play size={14} />}
                            Check Now
                        </button>
                        <button onClick={handleScanLinks} className={styles.scanBtn} disabled={isScanning}>
                            {isScanning ? <Loader2 size={14} className={styles.spinner} /> : <Link2 size={14} />}
                            Scan Links
                        </button>
                        {website.statusPageSlug && (
                            <Link href={`/status/${website.statusPageSlug}`} className={styles.shareBtn} target="_blank">
                                <Share2 size={14} />
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            {checkResult && (
                <div className={`${styles.checkResultBanner} ${checkResult.isUp ? styles.success : styles.error}`}>
                    {checkResult.isUp ? <CheckCircle size={18} /> : <XCircle size={18} />}
                    {checkResult.message}
                </div>
            )}

            {scanMessage && (
                <div className={`${styles.checkResultBanner} ${scanMessage.type === 'success' ? styles.success : styles.error}`}>
                    {scanMessage.type === 'success' ? <CheckCircle size={18} /> : <XCircle size={18} />}
                    {scanMessage.message}
                    <button
                        className={styles.dismissBtn}
                        onClick={() => setScanMessage(null)}
                        aria-label="Dismiss"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Tabs */}
            <div className={styles.tabs}>
                <button
                    className={`${styles.tab} ${activeTab === 'overview' ? styles.activeTab : ''}`}
                    onClick={() => handleTabChange('overview')}
                >
                    Overview
                </button>
                <button
                    className={`${styles.tab} ${activeTab === 'analytics' ? styles.activeTab : ''}`}
                    onClick={() => handleTabChange('analytics')}
                >
                    Analytics
                </button>
            </div>

            {activeTab === 'analytics' ? (
                <div className={styles.tabContent}>
                    <div className={styles.analyticsActions}>
                        <button onClick={handleSendTestSignal} className={styles.testBtn}>
                            <TrendingUp size={16} />
                            Send Test Signal
                        </button>
                    </div>
                    <TrackingSnippet websiteId={website.id} />
                    {isLoadingAnalytics ? (
                        <div className={styles.loadingState}>
                            <Loader2 size={32} className={styles.spinner} />
                            <p>Loading stats...</p>
                        </div>
                    ) : (
                        <TrafficOverview
                            pageViews={analyticsData?.pageViews}
                            stats={analyticsData?.stats}
                        />
                    )}
                </div>
            ) : (
                <>
                    {/* Analytics Grid */}
                    <div className={styles.analyticsGrid}>
                        {/* Response Time Chart */}
                        <div className={`${styles.card} ${styles.chartCard}`}>
                            <div className={styles.cardHeader}>
                                <h2 className={styles.cardTitle}>
                                    <TrendingUp size={18} />
                                    Response Time (24h)
                                </h2>
                            </div>
                            <ResponseTimeChart data={responseTimeData} />
                        </div>

                        {/* Uptime Gauge + Breakdown */}
                        <div className={`${styles.card} ${styles.gaugeCard}`}>
                            <div className={styles.cardHeader}>
                                <h2 className={styles.cardTitle}>
                                    <Clock size={18} />
                                    Uptime score
                                </h2>
                            </div>
                            <UptimeGauge value={website.stats.uptime30d} />
                            {/* Uptime breakdown bars */}
                            <div className={styles.uptimeBreakdown}>
                                <div className={styles.uptimeRow}>
                                    <span className={styles.uptimeRowLabel}>24h</span>
                                    <div className={styles.uptimeBarTrack}>
                                        <div className={styles.uptimeBarFill} style={{ width: `${website.stats.uptime24h}%`, background: website.stats.uptime24h >= 99 ? '#A3FF3F' : website.stats.uptime24h >= 95 ? '#eab308' : '#ef4444' }} />
                                    </div>
                                    <span className={styles.uptimeRowVal}>{website.stats.uptime24h}%</span>
                                </div>
                                <div className={styles.uptimeRow}>
                                    <span className={styles.uptimeRowLabel}>7d</span>
                                    <div className={styles.uptimeBarTrack}>
                                        <div className={styles.uptimeBarFill} style={{ width: `${website.stats.uptime7d}%`, background: website.stats.uptime7d >= 99 ? '#A3FF3F' : website.stats.uptime7d >= 95 ? '#eab308' : '#ef4444' }} />
                                    </div>
                                    <span className={styles.uptimeRowVal}>{website.stats.uptime7d}%</span>
                                </div>
                                <div className={styles.uptimeRow}>
                                    <span className={styles.uptimeRowLabel}>30d</span>
                                    <div className={styles.uptimeBarTrack}>
                                        <div className={styles.uptimeBarFill} style={{ width: `${website.stats.uptime30d}%`, background: website.stats.uptime30d >= 99 ? '#A3FF3F' : website.stats.uptime30d >= 95 ? '#eab308' : '#ef4444' }} />
                                    </div>
                                    <span className={styles.uptimeRowVal}>{website.stats.uptime30d}%</span>
                                </div>
                            </div>
                            <div className={styles.uptimeStatus}>
                                <span className={`${styles.uptimeDot} ${website.isUp ? styles.pulseUp : styles.pulseDown}`} />
                                <span className={styles.uptimeStatusLabel}>{website.isUp ? 'Currently Online' : 'Currently Offline'}</span>
                            </div>
                        </div>

                        {/* Quick Stats */}
                        <div className={`${styles.card} ${styles.quickStatsCard}`}>
                            <div className={styles.cardHeader}>
                                <h2 className={styles.cardTitle}>Quick Stats</h2>
                            </div>
                            <div className={styles.quickStatsGrid}>
                                <div className={styles.quickStat}>
                                    <div className={styles.qsIcon} style={{ background: 'rgba(139,92,246,0.12)', color: '#8B5CF6' }}>
                                        <TrendingUp size={16} />
                                    </div>
                                    <div className={styles.qsContent}>
                                        <span className={styles.quickStatLabel}>Avg Response</span>
                                        <span className={styles.quickStatValue}>{website.stats.avgResponse24h || '—'}ms</span>
                                    </div>
                                </div>
                                <div className={styles.quickStat}>
                                    <div className={styles.qsIcon} style={{ background: 'rgba(59,130,246,0.12)', color: '#3b82f6' }}>
                                        <Clock size={16} />
                                    </div>
                                    <div className={styles.qsContent}>
                                        <span className={styles.quickStatLabel}>Current Response</span>
                                        <span className={styles.quickStatValue}>{website.stats.currentResponseTime || '—'}ms</span>
                                    </div>
                                </div>
                                <div className={styles.quickStat}>
                                    <div className={styles.qsIcon} style={{ background: website.brokenLinks.length > 0 ? 'rgba(239,68,68,0.12)' : 'rgba(163,255,63,0.15)', color: website.brokenLinks.length > 0 ? '#ef4444' : '#3a7d00' }}>
                                        <Link2 size={16} />
                                    </div>
                                    <div className={styles.qsContent}>
                                        <span className={styles.quickStatLabel}>Broken Links</span>
                                        <span className={`${styles.quickStatValue} ${website.brokenLinks.length > 0 ? styles.textError : ''}`}>
                                            {website.brokenLinks.length}
                                        </span>
                                    </div>
                                </div>
                                <div className={styles.quickStat}>
                                    <div className={styles.qsIcon} style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
                                        <AlertTriangle size={16} />
                                    </div>
                                    <div className={styles.qsContent}>
                                        <span className={styles.quickStatLabel}>Incidents</span>
                                        <span className={styles.quickStatValue}>{website.incidents.length}</span>
                                    </div>
                                </div>
                                <div className={styles.quickStat}>
                                    <div className={styles.qsIcon} style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                                        <CheckCircle size={16} />
                                    </div>
                                    <div className={styles.qsContent}>
                                        <span className={styles.quickStatLabel}>Last Check</span>
                                        <span className={styles.quickStatValue}>
                                            {website.lastCheck
                                                ? formatDistanceToNow(new Date(website.lastCheck), { addSuffix: true })
                                                : 'Never'}
                                        </span>
                                    </div>
                                </div>
                                <div className={styles.quickStat}>
                                    <div className={styles.qsIcon} style={{ background: 'rgba(107,114,128,0.12)', color: '#6b7280' }}>
                                        <Settings size={16} />
                                    </div>
                                    <div className={styles.qsContent}>
                                        <span className={styles.quickStatLabel}>Check Interval</span>
                                        <span className={styles.quickStatValue}>Every {website.checkInterval}m</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* CDN Regional Health Panel */}
                    <RegionalHealthPanel
                        websiteId={website.id}
                        planTier={website.planTier || 'FREE'}
                        websiteName={website.name}
                    />

                    {/* Crawl Progress Visualization */}
                    <CrawlProgress websiteId={website.id} />

                    <div className={styles.mainGrid}>
                        {/* Recent Checks */}
                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <h2 className={styles.cardTitle}>Recent Checks</h2>
                            </div>
                            <div className={styles.checksList}>
                                {website.recentChecks.slice(0, 10).map(check => (
                                    <div key={check.id} className={styles.checkItem}>
                                        <div className={styles.checkStatus}>
                                            {check.isUp ? (
                                                <CheckCircle size={16} className={styles.statusUp} />
                                            ) : (
                                                <XCircle size={16} className={styles.statusDown} />
                                            )}
                                        </div>
                                        <div className={styles.checkInfo}>
                                            <span className={styles.checkTime}>
                                                {format(new Date(check.checkedAt), 'MMM d, HH:mm:ss')}
                                            </span>
                                            <span className={styles.checkCode}>
                                                {check.statusCode ? `HTTP ${check.statusCode}` : 'Error'}
                                            </span>
                                        </div>
                                        <div className={styles.checkResponse}>
                                            {check.responseTime ? `${check.responseTime}ms` : '-'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Broken Links */}
                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <h2 className={styles.cardTitle}>
                                    <Link2 size={18} />
                                    Broken Links ({website.brokenLinks.length})
                                </h2>
                            </div>
                            {website.brokenLinks.length === 0 ? (
                                <div className={styles.emptyState}>
                                    <CheckCircle size={32} className={styles.emptyIcon} />
                                    <p>No broken links found</p>
                                </div>
                            ) : (
                                <div className={styles.brokenLinksList}>
                                    {website.brokenLinks.slice(0, 10).map(link => (
                                        <div key={link.id} className={styles.brokenLinkItem}>
                                            <div className={styles.brokenLinkBadge}>
                                                {link.statusCode
                                                    ? `HTTP ${link.statusCode}`
                                                    : (link.errorType || 'Error').replace(/_/g, ' ')}
                                            </div>
                                            <div className={styles.brokenLinkInfo}>
                                                <span className={styles.brokenUrl}>{link.brokenUrl}</span>
                                                <span className={styles.sourceUrl}>
                                                    Found on: {link.sourceUrl}
                                                    {link.linkText ? ` • "${link.linkText}"` : ''}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Incidents */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>
                                <AlertTriangle size={18} />
                                Recent Incidents
                            </h2>
                        </div>
                        {website.incidents.length === 0 ? (
                            <div className={styles.emptyState}>
                                <CheckCircle size={32} className={styles.emptyIcon} />
                                <p>No incidents recorded</p>
                            </div>
                        ) : (
                            <div className={styles.incidentsList}>
                                {website.incidents.map(incident => (
                                    <div key={incident.id} className={styles.incidentItem}>
                                        <div className={`${styles.incidentDot} ${incident.resolvedAt ? styles.resolved : styles.active}`} />
                                        <div className={styles.incidentInfo}>
                                            <span className={styles.incidentType}>
                                                {incident.type === 'DOWNTIME' ? 'Downtime' : incident.type}
                                            </span>
                                            <span className={styles.incidentTime}>
                                                {format(new Date(incident.startedAt), 'MMM d, yyyy HH:mm')}
                                                {incident.resolvedAt && ` - ${format(new Date(incident.resolvedAt), 'HH:mm')}`}
                                            </span>
                                        </div>
                                        <div className={styles.incidentDuration}>
                                            {incident.duration
                                                ? formatDuration(incident.duration)
                                                : incident.resolvedAt
                                                    ? 'Resolved'
                                                    : 'Ongoing'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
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
