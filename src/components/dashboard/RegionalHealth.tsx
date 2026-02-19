'use client'

import { useEffect, useState } from 'react'
import { Globe, Zap, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import styles from './RegionalHealth.module.css'

interface RegionalStatus {
    region: string
    regionName: string
    isHealthy: boolean
    avgResponseTime: number | null
    lastCheckAt: Date | null
    emoji: string
}

interface RegionalHealthData {
    overall: 'HEALTHY' | 'DEGRADED' | 'DOWN'
    healthyRegions: number
    totalRegions: number
    regions: RegionalStatus[]
    trend: 'IMPROVING' | 'STABLE' | 'DEGRADING'
}

const REGION_CONFIG = {
    'us-east': { name: 'US East', emoji: '🇺🇸', color: '#4F46E5' },
    'us-west': { name: 'US West', emoji: '🌉', color: '#7C3AED' },
    'eu-west': { name: 'EU West', emoji: '🇪🇺', color: '#2563EB' },
    'asia-pacific': { name: 'Asia Pacific', emoji: '🌏', color: '#0891B2' },
}

export default function RegionalHealth() {
    const [data, setData] = useState<RegionalHealthData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchRegionalHealth = async () => {
            try {
                const res = await fetch('/api/dashboard/regional-health')
                if (res.ok) {
                    const healthData = await res.json()
                    setData(healthData)
                }
            } catch (error) {
                console.error('Failed to fetch regional health:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchRegionalHealth()
        const interval = setInterval(fetchRegionalHealth, 30000) // Refresh every 30s

        return () => clearInterval(interval)
    }, [])

    if (loading || !data || data.totalRegions === 0) {
        return null // Don't show if no regional data yet
    }

    const healthPercentage = Math.round((data.healthyRegions / data.totalRegions) * 100)

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div className={styles.titleRow}>
                    <Globe className={styles.icon} size={20} />
                    <h3 className={styles.title}>Global Health Status</h3>
                    <div className={`${styles.badge} ${styles[`badge${data.overall}`]}`}>
                        {data.overall}
                    </div>
                </div>

                <div className={styles.summary}>
                    <div className={styles.stat}>
                        <span className={styles.statValue}>{healthPercentage}%</span>
                        <span className={styles.statLabel}>Healthy</span>
                    </div>
                    <div className={styles.stat}>
                        <span className={styles.statValue}>{data.healthyRegions}/{data.totalRegions}</span>
                        <span className={styles.statLabel}>Regions</span>
                    </div>
                    <div className={styles.stat}>
                        {data.trend === 'IMPROVING' && <TrendingUp size={16} className={styles.trendUp} />}
                        {data.trend === 'DEGRADING' && <TrendingDown size={16} className={styles.trendDown} />}
                        {data.trend === 'STABLE' && <Minus size={16} className={styles.trendStable} />}
                        <span className={styles.statLabel}>{data.trend.toLowerCase()}</span>
                    </div>
                </div>
            </div>

            <div className={styles.regionGrid}>
                {data.regions.map((region) => (
                    <div
                        key={region.region}
                        className={`${styles.regionCard} ${region.isHealthy ? styles.healthy : styles.down}`}
                    >
                        <div className={styles.regionHeader}>
                            <span className={styles.regionEmoji}>{region.emoji}</span>
                            <span className={styles.regionName}>{region.regionName}</span>
                        </div>

                        <div className={styles.regionStatus}>
                            {region.isHealthy ? (
                                <span className={styles.statusUp}>
                                    <Zap size={14} />
                                    Online
                                </span>
                            ) : (
                                <span className={styles.statusDown}>Offline</span>
                            )}
                        </div>

                        {region.avgResponseTime && (
                            <div className={styles.responseTime}>
                                {region.avgResponseTime}ms
                            </div>
                        )}

                        <div className={styles.pulse} />
                    </div>
                ))}
            </div>
        </div>
    )
}
