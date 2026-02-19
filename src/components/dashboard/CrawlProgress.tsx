'use client'

import { useEffect, useRef, useState } from 'react'
import { Link2, CheckCircle, XCircle, TrendingUp, TrendingDown, Zap, RefreshCw } from 'lucide-react'
import styles from './CrawlProgress.module.css'

interface LinkHealthData {
    totalLinks: number
    workingLinks: number
    brokenLinks: number
    lastUpdated: Date
    isScanning: boolean
    scanStartedAt: Date | null
}

// How long we assume a full scan takes (seconds) — used to animate the bar.
// The bar fills from 0→95% over this duration, then holds at 95% until done.
const ESTIMATED_SCAN_DURATION_S = 120

export default function CrawlProgress({ websiteId }: { websiteId: string }) {
    const [healthData, setHealthData] = useState<LinkHealthData>({
        totalLinks: 0,
        workingLinks: 0,
        brokenLinks: 0,
        lastUpdated: new Date(),
        isScanning: false,
        scanStartedAt: null,
    })
    const [previousData, setPreviousData] = useState<LinkHealthData | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [autoRefresh, setAutoRefresh] = useState(true)

    // Animated progress bar value (0–100)
    const [displayProgress, setDisplayProgress] = useState(0)
    const animFrameRef = useRef<number | null>(null)
    const prevWasScanningRef = useRef(false)

    const fetchLinkHealth = async () => {
        try {
            const res = await fetch(`/api/websites/${websiteId}/link-health`)
            if (res.ok) {
                const data = await res.json()
                setHealthData(prev => {
                    setPreviousData(prev.totalLinks > 0 ? prev : null)
                    return {
                        totalLinks: data.total || 0,
                        workingLinks: data.working || 0,
                        brokenLinks: data.broken || 0,
                        lastUpdated: new Date(data.lastUpdated || Date.now()),
                        isScanning: data.isScanning || false,
                        scanStartedAt: data.scanStartedAt ? new Date(data.scanStartedAt) : null,
                    }
                })
            }
        } catch (error) {
            console.error('Failed to fetch link health:', error)
        } finally {
            setIsLoading(false)
        }
    }

    // Poll: every 2s while scanning, every 30s otherwise
    useEffect(() => {
        fetchLinkHealth()
        if (!autoRefresh) return

        const interval = setInterval(
            fetchLinkHealth,
            healthData.isScanning ? 2000 : 30000
        )
        return () => clearInterval(interval)
    }, [websiteId, autoRefresh, healthData.isScanning])

    // Animate the progress bar
    useEffect(() => {
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)

        if (healthData.isScanning && healthData.scanStartedAt) {
            prevWasScanningRef.current = true

            const tick = () => {
                const elapsedS = (Date.now() - healthData.scanStartedAt!.getTime()) / 1000
                // Fill to 95% over ESTIMATED_SCAN_DURATION_S, then hold
                const raw = Math.min(elapsedS / ESTIMATED_SCAN_DURATION_S, 0.95)
                // Ease-out curve so it slows down as it approaches 95%
                const eased = 1 - Math.pow(1 - raw / 0.95, 2)
                setDisplayProgress(Math.round(eased * 95))
                animFrameRef.current = requestAnimationFrame(tick)
            }
            animFrameRef.current = requestAnimationFrame(tick)
        } else {
            // Scan just finished — flash to 100% briefly then reset to 0
            if (prevWasScanningRef.current) {
                prevWasScanningRef.current = false
                setDisplayProgress(100)
                const t = setTimeout(() => setDisplayProgress(0), 800)
                return () => clearTimeout(t)
            } else {
                setDisplayProgress(0)
            }
        }

        return () => {
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
        }
    }, [healthData.isScanning, healthData.scanStartedAt])

    const healthPercentage = healthData.totalLinks > 0
        ? Math.round((healthData.workingLinks / healthData.totalLinks) * 100)
        : 100

    const getTrend = () => {
        if (!previousData || previousData.totalLinks === 0) return null
        const cur = healthPercentage
        const prev = Math.round((previousData.workingLinks / previousData.totalLinks) * 100)
        if (cur > prev) return 'up'
        if (cur < prev) return 'down'
        return 'stable'
    }

    const trend = getTrend()

    const getHealthStatus = () => {
        if (healthPercentage >= 95) return 'excellent'
        if (healthPercentage >= 80) return 'good'
        if (healthPercentage >= 60) return 'fair'
        return 'poor'
    }

    const healthStatus = getHealthStatus()

    if (isLoading) {
        return (
            <div className={styles.container}>
                <div className={styles.loadingState}>
                    <RefreshCw className={styles.spinner} size={24} />
                    <span>Loading link health data...</span>
                </div>
            </div>
        )
    }

    return (
        <div className={styles.container}>
            {/* Header */}
            <div className={styles.header}>
                <div className={styles.titleRow}>
                    <Link2 className={styles.icon} size={18} />
                    <span className={styles.title}>Link Health Analysis</span>
                    {healthData.isScanning && (
                        <span className={styles.scanningBadge}>
                            <Zap size={12} />
                            Scanning…
                        </span>
                    )}
                </div>
                <button
                    className={styles.refreshButton}
                    onClick={() => fetchLinkHealth()}
                    title="Refresh data"
                >
                    <RefreshCw size={14} />
                </button>
            </div>

            {/* Scan Progress Bar — only shown while scanning or just finished */}
            {(healthData.isScanning || displayProgress > 0) && (
                <div className={styles.progressSection}>
                    <div className={styles.progressLabel}>
                        {healthData.isScanning
                            ? `Scanning… ${displayProgress}%`
                            : displayProgress === 100
                                ? 'Scan complete!'
                                : `${displayProgress}%`}
                    </div>
                    <div className={styles.progressBar}>
                        <div
                            className={`${styles.progressFill} ${displayProgress === 100 ? styles.progressComplete : ''}`}
                            style={{ width: `${displayProgress}%` }}
                        >
                            <div className={styles.progressShine} />
                        </div>
                    </div>
                </div>
            )}

            {/* Stats Cards */}
            <div className={styles.statsGrid}>
                <div className={`${styles.statCard} ${styles.totalCard}`}>
                    <div className={styles.statIcon}>
                        <Link2 size={20} />
                    </div>
                    <div className={styles.statContent}>
                        <div className={styles.statValue}>{healthData.totalLinks}</div>
                        <div className={styles.statLabel}>Total Links</div>
                    </div>
                </div>

                <div className={`${styles.statCard} ${styles.workingCard}`}>
                    <div className={styles.statIcon}>
                        <CheckCircle size={20} />
                    </div>
                    <div className={styles.statContent}>
                        <div className={styles.statValue}>{healthData.workingLinks}</div>
                        <div className={styles.statLabel}>Working</div>
                        {healthData.totalLinks > 0 && (
                            <div className={styles.percentage}>
                                {Math.round((healthData.workingLinks / healthData.totalLinks) * 100)}%
                            </div>
                        )}
                    </div>
                </div>

                <div className={`${styles.statCard} ${styles.brokenCard}`}>
                    <div className={styles.statIcon}>
                        <XCircle size={20} />
                    </div>
                    <div className={styles.statContent}>
                        <div className={styles.statValue}>{healthData.brokenLinks}</div>
                        <div className={styles.statLabel}>Broken</div>
                        {healthData.totalLinks > 0 && (
                            <div className={styles.percentage}>
                                {Math.round((healthData.brokenLinks / healthData.totalLinks) * 100)}%
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Health Score */}
            <div className={styles.healthScore}>
                <div className={styles.healthHeader}>
                    <div className={styles.healthLabel}>Link Health Score</div>
                    {trend && (
                        <div className={`${styles.trend} ${styles[`trend${trend}`]}`}>
                            {trend === 'up' && <TrendingUp size={14} />}
                            {trend === 'down' && <TrendingDown size={14} />}
                            {trend === 'up' ? 'Improving' : trend === 'down' ? 'Declining' : 'Stable'}
                        </div>
                    )}
                </div>
                <div className={styles.healthBarContainer}>
                    <div className={`${styles.healthBar} ${styles[`health${healthStatus}`]}`}>
                        <div
                            className={styles.healthFill}
                            style={{ width: `${healthPercentage}%` }}
                        >
                            <span className={styles.healthPercentage}>{healthPercentage}%</span>
                            <div className={styles.healthShine} />
                        </div>
                    </div>
                </div>
                <div className={styles.healthStatus}>
                    {healthStatus === 'excellent' && '🎉 Excellent'}
                    {healthStatus === 'good' && '✅ Good'}
                    {healthStatus === 'fair' && '⚠️ Needs Attention'}
                    {healthStatus === 'poor' && '❌ Critical'}
                </div>
            </div>

            {/* Footer */}
            <div className={styles.footer}>
                <span className={styles.lastUpdated}>
                    Last updated: {healthData.lastUpdated.toLocaleString('en-GB', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                    })}
                </span>
                <label className={styles.autoRefreshToggle}>
                    <input
                        type="checkbox"
                        checked={autoRefresh}
                        onChange={(e) => setAutoRefresh(e.target.checked)}
                    />
                    <span>Auto-refresh</span>
                </label>
            </div>
        </div>
    )
}
