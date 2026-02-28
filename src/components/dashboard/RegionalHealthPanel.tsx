'use client'

import { useState, useEffect, useCallback } from 'react'

interface RegionHealth {
    id: string
    region: string
    isHealthy: boolean
    lastCheckAt: string | null
    avgResponseTime: number | null
    consecutiveFailures: number
    consecutiveSuccesses: number
}

interface RegionMeta {
    id: string
    label: string
    flag: string
}

const REGION_META: Record<string, RegionMeta> = {
    'asia-south': { id: 'asia-south', label: 'Mumbai', flag: '🇮🇳' },
    'asia-east': { id: 'asia-east', label: 'Singapore', flag: '🇸🇬' },
    'eu-central': { id: 'eu-central', label: 'Frankfurt', flag: '🇩🇪' },
    'eu-west': { id: 'eu-west', label: 'London', flag: '🇬🇧' },
    'us-east': { id: 'us-east', label: 'New York', flag: '🇺🇸' },
    'sa-east': { id: 'sa-east', label: 'São Paulo', flag: '🇧🇷' },
}

const ALL_REGIONS = Object.keys(REGION_META)

interface Props {
    websiteId: string
    planTier: string
    websiteName: string
}

export default function RegionalHealthPanel({ websiteId, planTier, websiteName }: Props) {
    const [regions, setRegions] = useState<RegionHealth[]>([])
    const [checking, setChecking] = useState(false)
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
    const [error, setError] = useState('')

    // Plan gating
    const PLAN_REGIONS: Record<string, number> = {
        FREE: 0, BETA: 0, STARTER: 0,
        SOLO: 2, FREELANCER: 3, AGENCY: 4, PRO_AGENCY: 5, ENTERPRISE: 6,
    }
    const allowedRegions = PLAN_REGIONS[planTier] ?? 0
    const canUseCdn = allowedRegions > 0

    const fetchHealth = useCallback(async () => {
        try {
            const res = await fetch(`/api/websites/${websiteId}/cdn-check`)
            if (!res.ok) return
            const data = await res.json() as { regions: RegionHealth[] }
            setRegions(data.regions || [])
            setLastUpdated(new Date())
        } catch {/* silent */ }
    }, [websiteId])

    useEffect(() => {
        if (canUseCdn) fetchHealth()
    }, [canUseCdn, fetchHealth])

    const triggerCheck = async () => {
        setChecking(true)
        setError('')
        try {
            const res = await fetch(`/api/websites/${websiteId}/cdn-check`, { method: 'POST' })
            const data = await res.json() as { regions?: RegionHealth[]; error?: string }
            if (!res.ok) { setError(data.error || 'Check failed'); return }
            setRegions(data.regions || [])
            setLastUpdated(new Date())
        } catch { setError('Network error') }
        finally { setChecking(false) }
    }

    // Map DB regions → display
    const activeRegionIds = ALL_REGIONS.slice(0, allowedRegions)
    const lockedRegionIds = ALL_REGIONS.slice(allowedRegions)

    function getRegionData(regionId: string): RegionHealth | null {
        return regions.find(r => r.region === regionId) ?? null
    }

    function statusColor(h: RegionHealth | null) {
        if (!h) return '#94a3b8'
        if (h.isHealthy) return h.avgResponseTime && h.avgResponseTime > 2000 ? '#f59e0b' : '#22c55e'
        return '#ef4444'
    }

    function statusLabel(h: RegionHealth | null) {
        if (!h) return '—'
        if (h.isHealthy) {
            if (h.avgResponseTime && h.avgResponseTime > 2000) return 'SLOW'
            return 'UP'
        }
        return 'DOWN'
    }

    function latencyLabel(h: RegionHealth | null) {
        if (!h || h.avgResponseTime === null) return '—'
        return `${h.avgResponseTime}ms`
    }

    const upCount = regions.filter(r => r.isHealthy).length
    const downCount = regions.filter(r => !r.isHealthy).length

    return (
        <div style={{
            background: '#ffffff', borderRadius: 20, border: '1px solid #e2e8f0',
            boxShadow: '0 1px 8px rgba(0,0,0,0.06)', padding: '20px 24px', marginTop: 16,
        }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#84cc16', boxShadow: '0 0 8px rgba(132,204,22,0.5)' }} />
                        <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
                            Regional Health Monitor
                        </h3>
                        <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(132,204,22,0.12)', color: '#3f6212' }}>
                            CDN
                        </span>
                    </div>
                    {lastUpdated && (
                        <p style={{ margin: '2px 0 0 16px', fontSize: '0.68rem', color: '#94a3b8' }}>
                            Last checked {lastUpdated.toLocaleTimeString()}
                        </p>
                    )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {canUseCdn && regions.length > 0 && (
                        <div style={{ display: 'flex', gap: 8 }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#22c55e' }}>
                                🟢 {upCount} UP
                            </span>
                            {downCount > 0 && (
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#ef4444' }}>
                                    🔴 {downCount} DOWN
                                </span>
                            )}
                        </div>
                    )}
                    {canUseCdn && (
                        <button
                            onClick={triggerCheck}
                            disabled={checking}
                            style={{
                                padding: '6px 14px', borderRadius: 10, border: '1px solid #e2e8f0',
                                background: checking ? '#f1f5f9' : '#ffffff', color: '#475569',
                                fontSize: '0.75rem', fontWeight: 600, cursor: checking ? 'not-allowed' : 'pointer',
                                display: 'flex', alignItems: 'center', gap: 6,
                                fontFamily: 'inherit',
                            }}
                        >
                            {checking ? (
                                <>
                                    <span style={{ display: 'inline-block', width: 12, height: 12, border: '2px solid #e2e8f0', borderTopColor: '#84cc16', borderRadius: '50%', animation: 'cdnspin 0.8s linear infinite' }} />
                                    Checking...
                                </>
                            ) : '⟳ Check Now'}
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, padding: '8px 14px', fontSize: '0.75rem', color: '#dc2626', marginBottom: 12 }}>
                    {error}
                </div>
            )}

            {/* Not available on current plan */}
            {!canUseCdn && (
                <div style={{ textAlign: 'center', padding: '28px 0' }}>
                    <div style={{ fontSize: '2rem', marginBottom: 8 }}>🌐</div>
                    <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0f172a', margin: '0 0 4px' }}>
                        Multi-Region Monitoring
                    </p>
                    <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '0 0 16px' }}>
                        Check how your website performs from Mumbai, Singapore, Frankfurt, London, New York & São Paulo.
                    </p>
                    <a href="/pricing" style={{
                        display: 'inline-block', padding: '8px 20px', borderRadius: 10,
                        background: '#84cc16', color: '#1a2e05', fontSize: '0.78rem', fontWeight: 700,
                        textDecoration: 'none',
                    }}>
                        Upgrade to SOLO or higher →
                    </a>
                </div>
            )}

            {/* Region grid */}
            {canUseCdn && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
                    {/* Active regions */}
                    {activeRegionIds.map(regionId => {
                        const meta = REGION_META[regionId]
                        const health = getRegionData(regionId)
                        const color = statusColor(health)
                        const label = statusLabel(health)
                        const latency = latencyLabel(health)

                        return (
                            <div key={regionId} style={{
                                background: '#f8fafc', border: `1px solid ${health ? (health.isHealthy ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)') : '#e2e8f0'}`,
                                borderRadius: 14, padding: '12px 14px', position: 'relative', overflow: 'hidden',
                            }}>
                                {/* Status top-right dot */}
                                <div style={{ position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: health ? `0 0 8px ${color}60` : 'none' }} />

                                <div style={{ fontSize: '1.4rem', marginBottom: 4 }}>{meta.flag}</div>
                                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{meta.label}</div>
                                <div style={{ fontSize: '0.68rem', fontWeight: 600, color }}>
                                    {checking ? '...' : label}
                                </div>
                                {latency !== '—' && (
                                    <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: 2 }}>{latency}</div>
                                )}
                                {!health && !checking && (
                                    <div style={{ fontSize: '0.6rem', color: '#cbd5e1', marginTop: 4 }}>No data yet</div>
                                )}
                            </div>
                        )
                    })}

                    {/* Locked regions (upgrade required) */}
                    {lockedRegionIds.map(regionId => {
                        const meta = REGION_META[regionId]
                        return (
                            <div key={regionId} style={{
                                background: '#f8fafc', border: '1px solid #e2e8f0', opacity: 0.5,
                                borderRadius: 14, padding: '12px 14px', position: 'relative',
                            }}>
                                <div style={{ position: 'absolute', top: 10, right: 10, fontSize: '0.65rem' }}>🔒</div>
                                <div style={{ fontSize: '1.4rem', marginBottom: 4, filter: 'grayscale(1)' }}>{meta.flag}</div>
                                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#94a3b8' }}>{meta.label}</div>
                                <div style={{ fontSize: '0.65rem', color: '#cbd5e1', marginTop: 4 }}>Upgrade to unlock</div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Legend */}
            {canUseCdn && (
                <div style={{ display: 'flex', gap: 16, marginTop: 14, paddingTop: 14, borderTop: '1px solid #f1f5f9' }}>
                    {[['#22c55e', 'Healthy (<2s)'], ['#f59e0b', 'Slow (>2s)'], ['#ef4444', 'Down']].map(([clr, lbl]) => (
                        <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.65rem', color: '#94a3b8' }}>
                            <div style={{ width: 7, height: 7, borderRadius: '50%', background: clr }} />
                            {lbl}
                        </div>
                    ))}
                    <div style={{ marginLeft: 'auto', fontSize: '0.65rem', color: '#cbd5e1' }}>
                        Powered by check-host.net
                    </div>
                </div>
            )}

            <style>{`
                @keyframes cdnspin { to { transform: rotate(360deg); } }
            `}</style>
        </div>
    )
}
