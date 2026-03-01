'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface RegionHealth {
    id: string
    region: string
    isHealthy: boolean
    lastCheckAt: string | null
    avgResponseTime: number | null
    consecutiveFailures: number
    consecutiveSuccesses: number
}

const REGION_META: Record<string, { label: string; flag: string }> = {
    'asia-south': { label: 'Mumbai', flag: '🇮🇳' },
    'asia-east': { label: 'Singapore', flag: '🇸🇬' },
    'eu-central': { label: 'Frankfurt', flag: '🇩🇪' },
    'eu-west': { label: 'London', flag: '🇬🇧' },
    'us-east': { label: 'New York', flag: '🇺🇸' },
    'sa-east': { label: 'São Paulo', flag: '🇧🇷' },
}
const ALL_REGIONS = Object.keys(REGION_META)

const PLAN_REGIONS: Record<string, number> = {
    FREE: 0, BETA: 0, STARTER: 0,
    SOLO: 2, FREELANCER: 3, AGENCY: 4, PRO_AGENCY: 5, ENTERPRISE: 6,
}

// Auto-check every 5 minutes, display-refresh every 30s
const CHECK_INTERVAL_MS = 5 * 60_000
const POLL_INTERVAL_MS = 30_000

interface Props { websiteId: string; planTier: string; websiteName: string }

export default function RegionalHealthPanel({ websiteId, planTier }: Props) {
    const [regions, setRegions] = useState<RegionHealth[]>([])
    const [checking, setChecking] = useState(false)
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
    const [error, setError] = useState('')
    const [nextCheckIn, setNextCheckIn] = useState(CHECK_INTERVAL_MS / 1000)
    const checkingRef = useRef(false)   // avoid concurrent silent checks

    const allowedRegions = PLAN_REGIONS[planTier] ?? 0
    const canUseCdn = allowedRegions > 0
    const activeRegionIds = ALL_REGIONS.slice(0, allowedRegions)
    const lockedRegionIds = ALL_REGIONS.slice(allowedRegions)

    /* ── Fetch latest data from DB — returns remaining cooldown ms ── */
    const fetchHealth = useCallback(async (): Promise<number> => {
        try {
            const res = await fetch(`/api/websites/${websiteId}/cdn-check`)
            if (!res.ok) return 0
            const data = await res.json() as { regions: RegionHealth[]; lastCooldownMs?: number }
            setRegions(data.regions || [])
            setLastUpdated(new Date())
            return data.lastCooldownMs ?? 0
        } catch { return 0 }
    }, [websiteId])

    /* ── Run CDN probe (manual or auto) ── */
    const runCheck = useCallback(async (silent = false) => {
        if (checkingRef.current) return   // skip if already running
        checkingRef.current = true
        if (!silent) { setChecking(true); setError('') }
        try {
            const res = await fetch(`/api/websites/${websiteId}/cdn-check`, { method: 'POST' })
            const data = await res.json() as { regions?: RegionHealth[]; error?: string }
            if (!res.ok) {
                if (!silent) setError(data.error || 'Check failed')
                return
            }
            setRegions(data.regions || [])
            setLastUpdated(new Date())
            setNextCheckIn(CHECK_INTERVAL_MS / 1000) // reset countdown
        } catch {
            if (!silent) setError('Network error')
        } finally {
            checkingRef.current = false
            if (!silent) setChecking(false)
        }
    }, [websiteId])

    /* ── Live polling setup ── */
    useEffect(() => {
        if (!canUseCdn) return

        let initialDelay: ReturnType<typeof setTimeout>

        // Initial load: fetch DB data, then only fire a probe if not in cooldown
        fetchHealth().then(cooldownMs => {
            if (cooldownMs > 0) {
                // Server is still in cooldown — update countdown and wait it out
                setNextCheckIn(Math.ceil(cooldownMs / 1000))
                initialDelay = setTimeout(() => runCheck(true), cooldownMs + 1000)
            } else {
                runCheck(true)
            }
        })

        // Poll DB every 30s for fresh display
        const pollTimer = setInterval(fetchHealth, POLL_INTERVAL_MS)

        // Re-probe all regions every 5 min
        const checkTimer = setInterval(() => {
            setNextCheckIn(CHECK_INTERVAL_MS / 1000)
            runCheck(true)
        }, CHECK_INTERVAL_MS)

        // Countdown ticker (every second)
        const countdownTimer = setInterval(() => {
            setNextCheckIn(prev => prev <= 1 ? CHECK_INTERVAL_MS / 1000 : prev - 1)
        }, 1000)

        return () => {
            clearTimeout(initialDelay)
            clearInterval(pollTimer)
            clearInterval(checkTimer)
            clearInterval(countdownTimer)
        }
    }, [canUseCdn, fetchHealth, runCheck])

    /* ── Helpers ── */
    const statusColor = (h: RegionHealth | null) => {
        if (!h) return '#94a3b8'
        if (h.isHealthy) return h.avgResponseTime && h.avgResponseTime > 2000 ? '#f59e0b' : '#22c55e'
        return '#ef4444'
    }
    const statusLabel = (h: RegionHealth | null) => {
        if (!h) return '—'
        if (h.isHealthy) return h.avgResponseTime && h.avgResponseTime > 2000 ? 'SLOW' : 'UP'
        return 'DOWN'
    }
    const latencyLabel = (h: RegionHealth | null) =>
        !h || h.avgResponseTime === null ? '—' : `${h.avgResponseTime}ms`
    const getRegionData = (id: string) => regions.find(r => r.region === id) ?? null

    const upCount = regions.filter(r => r.isHealthy).length
    const downCount = regions.filter(r => !r.isHealthy).length
    const fmtCountdown = (s: number) =>
        s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`

    return (
        <div style={{
            background: '#ffffff', borderRadius: 20, border: '1px solid #e2e8f0',
            boxShadow: '0 1px 8px rgba(0,0,0,0.06)', padding: '20px 24px', marginTop: 16,
        }}>
            {/* ── Header ── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {/* Pulsing LIVE dot */}
                        <div style={{ position: 'relative', width: 10, height: 10 }}>
                            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: canUseCdn ? '#22c55e' : '#94a3b8', animation: canUseCdn ? 'cdnpulse 2s ease-in-out infinite' : 'none' }} />
                        </div>
                        <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
                            Regional Health Monitor
                        </h3>
                        <span style={{ fontSize: '0.62rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(132,204,22,0.12)', color: '#3f6212' }}>CDN</span>
                        {canUseCdn && (
                            <span style={{ fontSize: '0.62rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(34,197,94,0.1)', color: '#16a34a' }}>● LIVE</span>
                        )}
                    </div>
                    <p style={{ margin: '3px 0 0 18px', fontSize: '0.67rem', color: '#94a3b8' }}>
                        {lastUpdated
                            ? <>Updated {lastUpdated.toLocaleTimeString()} · Next check in <strong style={{ color: '#64748b' }}>{fmtCountdown(nextCheckIn)}</strong></>
                            : 'Initialising…'
                        }
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {canUseCdn && regions.length > 0 && (
                        <div style={{ display: 'flex', gap: 8 }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#22c55e' }}>🟢 {upCount} UP</span>
                            {downCount > 0 && <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#ef4444' }}>🔴 {downCount} DOWN</span>}
                        </div>
                    )}
                    {canUseCdn && (
                        <button
                            onClick={() => runCheck(false)}
                            disabled={checking}
                            style={{
                                padding: '6px 14px', borderRadius: 10, border: '1px solid #e2e8f0',
                                background: checking ? '#f1f5f9' : '#fff', color: '#475569',
                                fontSize: '0.75rem', fontWeight: 600,
                                cursor: checking ? 'not-allowed' : 'pointer',
                                display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'inherit',
                            }}
                        >
                            {checking
                                ? <><span style={{ display: 'inline-block', width: 12, height: 12, border: '2px solid #e2e8f0', borderTopColor: '#84cc16', borderRadius: '50%', animation: 'cdnspin 0.8s linear infinite' }} /> Checking...</>
                                : '⟳ Check Now'
                            }
                        </button>
                    )}
                </div>
            </div>

            {/* Error banner */}
            {error && (
                <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, padding: '8px 14px', fontSize: '0.75rem', color: '#dc2626', marginBottom: 12 }}>
                    {error} <button onClick={() => setError('')} style={{ marginLeft: 8, background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontWeight: 700 }}>×</button>
                </div>
            )}

            {/* Plan upgrade prompt */}
            {!canUseCdn && (
                <div style={{ textAlign: 'center', padding: '28px 0' }}>
                    <div style={{ fontSize: '2rem', marginBottom: 8 }}>🌐</div>
                    <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0f172a', margin: '0 0 4px' }}>Multi-Region Monitoring</p>
                    <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '0 0 16px' }}>
                        Check how your site performs from 6 global locations — live, every 5 minutes.
                    </p>
                    <a href="/pricing" style={{ display: 'inline-block', padding: '8px 20px', borderRadius: 10, background: '#84cc16', color: '#1a2e05', fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none' }}>
                        Upgrade to SOLO or higher →
                    </a>
                </div>
            )}

            {/* Region grid */}
            {canUseCdn && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(152px, 1fr))', gap: 10 }}>
                    {activeRegionIds.map(regionId => {
                        const meta = REGION_META[regionId]
                        const health = getRegionData(regionId)
                        const color = statusColor(health)
                        const label = statusLabel(health)
                        const latency = latencyLabel(health)
                        return (
                            <div key={regionId} style={{
                                background: '#f8fafc',
                                border: `1px solid ${health ? (health.isHealthy ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)') : '#e2e8f0'}`,
                                borderRadius: 14, padding: '12px 14px', position: 'relative', overflow: 'hidden',
                                transition: 'border-color 0.4s',
                            }}>
                                {/* Pulsing status dot */}
                                <div style={{ position: 'absolute', top: 10, right: 10 }}>
                                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: health ? `0 0 8px ${color}70` : 'none', animation: health?.isHealthy ? 'cdnpulse 2s ease-in-out infinite' : 'none' }} />
                                </div>
                                <div style={{ fontSize: '1.4rem', marginBottom: 4 }}>{meta.flag}</div>
                                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{meta.label}</div>
                                <div style={{ fontSize: '0.68rem', fontWeight: 600, color }}>
                                    {checking ? <span style={{ color: '#94a3b8' }}>…</span> : label}
                                </div>
                                {latency !== '—' && (
                                    <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: 2 }}>{latency}</div>
                                )}
                                {!health && !checking && (
                                    <div style={{ fontSize: '0.6rem', color: '#cbd5e1', marginTop: 4 }}>Awaiting data</div>
                                )}
                            </div>
                        )
                    })}

                    {lockedRegionIds.map(regionId => {
                        const meta = REGION_META[regionId]
                        return (
                            <div key={regionId} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', opacity: 0.45, borderRadius: 14, padding: '12px 14px', position: 'relative' }}>
                                <div style={{ position: 'absolute', top: 10, right: 10, fontSize: '0.65rem' }}>🔒</div>
                                <div style={{ fontSize: '1.4rem', marginBottom: 4, filter: 'grayscale(1)' }}>{meta.flag}</div>
                                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#94a3b8' }}>{meta.label}</div>
                                <div style={{ fontSize: '0.65rem', color: '#cbd5e1', marginTop: 4 }}>Upgrade to unlock</div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Footer legend */}
            {canUseCdn && (
                <div style={{ display: 'flex', gap: 16, marginTop: 14, paddingTop: 14, borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' }}>
                    {[['#22c55e', 'Healthy (<2s)'], ['#f59e0b', 'Slow (>2s)'], ['#ef4444', 'Down']].map(([clr, lbl]) => (
                        <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.65rem', color: '#94a3b8' }}>
                            <div style={{ width: 7, height: 7, borderRadius: '50%', background: clr }} />
                            {lbl}
                        </div>
                    ))}
                    <div style={{ marginLeft: 'auto', fontSize: '0.65rem', color: '#cbd5e1' }}>Auto-checks every 5 min · Powered by check-host.net</div>
                </div>
            )}

            <style>{`
                @keyframes cdnspin  { to { transform: rotate(360deg); } }
                @keyframes cdnpulse { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.5; transform:scale(1.3); } }
            `}</style>
        </div>
    )
}
