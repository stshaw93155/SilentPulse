'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
    Globe, CheckCircle, XCircle, Link2, AlertTriangle,
    TrendingUp, Clock, ArrowRight, Plus, Activity,
    RefreshCw, Bell, Mail, MessageSquare, Phone, Webhook,
    Power, Trash2, Settings, Zap, BarChart2
} from '@/lib/icons'
import { formatDistanceToNow } from 'date-fns'
import OnboardingModal from './OnboardingModal'
import OverviewMetrics from './OverviewMetrics'

interface DashboardData {
    stats: {
        totalWebsites: number
        websitesUp: number
        websitesDown: number
        totalBrokenLinks: number
        activeIncidents: number
        overallUptime: number
    }
    hourlyUptime: boolean[]
    websites: Array<{
        id: string
        name: string
        url: string
        isUp: boolean
        lastCheck: Date | null
        responseTime: number | null
        brokenLinksCount: number
        hasActiveIncident: boolean
    }>
    recentIncidents: Array<{
        id: string
        websiteName: string
        websiteUrl: string
        type: string
        startedAt: Date
        resolvedAt: Date | null
        duration: number | null
    }>
    alertConfigs: Array<{
        id: string
        channel: string
        destination: string
        alertTypes: string[]
        isEnabled: boolean
        websiteId: string | null
        websiteName: string
    }>
}

// ── Shared card style ─────────────────────────────────────────────────────────
const card: React.CSSProperties = {
    background: '#fff',
    borderRadius: 20,
    border: '1px solid #ebebeb',
    boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
    overflow: 'hidden',
}

const cardPad: React.CSSProperties = { padding: '18px 20px' }

// ── Card header ───────────────────────────────────────────────────────────────
function CardHeader({ icon: Icon, label, href }: { icon: React.ElementType; label: string; href?: string }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 30, height: 30, borderRadius: 9, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={14} color="#A3FF3F" />
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#111111' }}>{label}</span>
            </div>
            {href && (
                <Link href={href} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.72rem', color: '#9ca3af', textDecoration: 'none', fontWeight: 600 }}>
                    View all <ArrowRight size={12} />
                </Link>
            )}
        </div>
    )
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
    const { stats, hourlyUptime, websites, recentIncidents, alertConfigs } = data
    const [showOnboarding, setShowOnboarding] = useState(false)
    const [isCheckingAll, setIsCheckingAll] = useState(false)
    const [checkAllResult, setCheckAllResult] = useState<{ sitesUp: number; sitesDown: number } | null>(null)
    const [perSiteChecking, setPerSiteChecking] = useState<Record<string, boolean>>({})
    const [perSiteResult, setPerSiteResult] = useState<Record<string, { isUp: boolean }>>({})

    const channelIcons: Record<string, React.ElementType> = {
        EMAIL: Mail, SLACK: MessageSquare, DISCORD: MessageSquare, SMS: Phone, WEBHOOK: Webhook,
    }

    const handleToggle = async (id: string, enabled: boolean) => {
        try {
            await fetch(`/api/alerts/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isEnabled: !enabled }),
            })
            window.location.reload()
        } catch { alert('Failed to update alert') }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this alert configuration?')) return
        try {
            await fetch(`/api/alerts/${id}`, { method: 'DELETE' })
            window.location.reload()
        } catch { alert('Failed to delete alert') }
    }

    const handleCheckAll = async () => {
        setIsCheckingAll(true)
        setCheckAllResult(null)
        try {
            const res = await fetch('/api/websites/check-all', { method: 'POST' })
            const json = await res.json()
            setCheckAllResult({ sitesUp: json.sitesUp, sitesDown: json.sitesDown })
        } catch { alert('Check failed') } finally { setIsCheckingAll(false) }
    }

    const handleCheckNow = async (e: React.MouseEvent, websiteId: string) => {
        e.preventDefault(); e.stopPropagation()
        setPerSiteChecking(prev => ({ ...prev, [websiteId]: true }))
        try {
            const res = await fetch(`/api/websites/${websiteId}/check-now`, { method: 'POST' })
            const json = await res.json()
            setPerSiteResult(prev => ({ ...prev, [websiteId]: { isUp: json.isUp } }))
        } catch { } finally { setPerSiteChecking(prev => ({ ...prev, [websiteId]: false })) }
    }

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const done = localStorage.getItem('SilentPulse_onboarding_complete')
            if (stats.totalWebsites === 0 && !done) setShowOnboarding(true)
        }
    }, [stats.totalWebsites])

    const avgResponseTime = websites.length > 0
        ? Math.round(websites.reduce((acc, w) => acc + (w.responseTime || 0), 0) / websites.length)
        : 0

    return (
        <>
            <OnboardingModal isOpen={showOnboarding} onClose={() => setShowOnboarding(false)} />

            <div style={{ padding: '24px 28px', minHeight: '100vh', background: '#f0f0f0', fontFamily: '"Inter", sans-serif', boxSizing: 'border-box' }}>

                {/* ── Page header ─────────────────────────────── */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                    <div>
                        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, color: '#111111', letterSpacing: '-0.04em' }}>Dashboard</h1>
                        <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#9ca3af', fontWeight: 500 }}>Monitor your websites at a glance</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {checkAllResult && (
                            <span style={{ fontSize: '0.75rem', color: checkAllResult.sitesDown > 0 ? '#ef4444' : '#3a7d00', fontWeight: 700, background: checkAllResult.sitesDown > 0 ? 'rgba(239,68,68,0.08)' : 'rgba(163,255,63,0.15)', padding: '5px 12px', borderRadius: 999 }}>
                                {checkAllResult.sitesDown > 0 ? `${checkAllResult.sitesDown} down` : 'All sites up'}
                            </span>
                        )}
                        {websites.length > 0 && (
                            <button onClick={handleCheckAll} disabled={isCheckingAll} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 9999, background: isCheckingAll ? '#e5e5e5' : '#111111', color: isCheckingAll ? '#888' : '#A3FF3F', fontWeight: 700, fontSize: '0.82rem', border: 'none', cursor: isCheckingAll ? 'not-allowed' : 'pointer', fontFamily: 'inherit', transition: 'all 150ms' }}>
                                <RefreshCw size={13} style={{ animation: isCheckingAll ? 'spin 1s linear infinite' : 'none' }} />
                                {isCheckingAll ? 'Checking…' : 'Check All'}
                            </button>
                        )}
                        <Link href="/dashboard/websites/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 9999, background: '#A3FF3F', color: '#111111', fontWeight: 800, fontSize: '0.82rem', textDecoration: 'none', transition: 'all 150ms' }}>
                            <Plus size={14} />
                            Add Website
                        </Link>
                    </div>
                </div>

                {/* ── ROW 1: Hero + 4 mini stat cards ─────────── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', gap: 14, marginBottom: 14 }}>

                    {/* Hero — Uptime (dark) */}
                    <div style={{ background: '#111111', borderRadius: 20, padding: '20px 22px', position: 'relative', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.18)' }}>
                        <div style={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, borderRadius: '50%', background: 'rgba(163,255,63,0.1)' }} />
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Overall Uptime · 24h</span>
                            <div style={{ background: 'rgba(163,255,63,0.18)', borderRadius: 8, padding: '3px 8px', fontSize: '0.68rem', fontWeight: 700, color: '#A3FF3F' }}>
                                <TrendingUp size={10} style={{ display: 'inline', marginRight: 3 }} />
                                Live
                            </div>
                        </div>
                        <div style={{ fontSize: '3rem', fontWeight: 900, color: '#fff', letterSpacing: '-0.05em', lineHeight: 1, marginBottom: 14 }}>
                            {stats.overallUptime}<span style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,0.4)' }}>%</span>
                        </div>
                        {/* Mini uptime bar strip */}
                        <div style={{ display: 'flex', gap: 2, height: 20 }}>
                            {hourlyUptime.map((up, i) => (
                                <div key={i} style={{ flex: 1, borderRadius: 3, background: up ? '#A3FF3F' : '#ef4444', opacity: up ? 1 : 0.8 }} title={`${up ? 'Up' : 'Down'}`} />
                            ))}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
                            <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)' }}>24h ago</span>
                            <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)' }}>Now</span>
                        </div>
                    </div>

                    {/* Mini card — Websites */}
                    <div style={{ ...card, padding: '20px 22px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Websites</span>
                            <div style={{ width: 26, height: 26, borderRadius: 8, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Globe size={13} color="#A3FF3F" />
                            </div>
                        </div>
                        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#111111', letterSpacing: '-0.04em', lineHeight: 1, marginBottom: 8 }}>{stats.totalWebsites}</div>
                        <div style={{ display: 'flex', gap: 6 }}>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#3a7d00', background: 'rgba(163,255,63,0.15)', padding: '2px 8px', borderRadius: 999 }}>{stats.websitesUp} up</span>
                            {stats.websitesDown > 0 && <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#ef4444', background: 'rgba(239,68,68,0.1)', padding: '2px 8px', borderRadius: 999 }}>{stats.websitesDown} down</span>}
                        </div>
                    </div>

                    {/* Mini card — Broken Links */}
                    <div style={{ ...card, padding: '20px 22px', border: stats.totalBrokenLinks > 0 ? '1px solid rgba(239,68,68,0.2)' : '1px solid #ebebeb' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Broken Links</span>
                            <div style={{ width: 26, height: 26, borderRadius: 8, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Link2 size={13} color="#A3FF3F" />
                            </div>
                        </div>
                        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: stats.totalBrokenLinks > 0 ? '#ef4444' : '#111111', letterSpacing: '-0.04em', lineHeight: 1, marginBottom: 8 }}>{stats.totalBrokenLinks}</div>
                        <Link href="/dashboard/broken-links" style={{ fontSize: '0.68rem', fontWeight: 600, color: '#9ca3af', textDecoration: 'none' }}>
                            {stats.totalBrokenLinks > 0 ? 'View & fix →' : 'All links healthy'}
                        </Link>
                    </div>

                    {/* Mini card — Response */}
                    <div style={{ ...card, padding: '20px 22px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Avg Response</span>
                            <div style={{ width: 26, height: 26, borderRadius: 8, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Clock size={13} color="#A3FF3F" />
                            </div>
                        </div>
                        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#111111', letterSpacing: '-0.04em', lineHeight: 1, marginBottom: 8 }}>{avgResponseTime}<span style={{ fontSize: '0.9rem', color: '#9ca3af' }}>ms</span></div>
                        <div style={{ fontSize: '0.68rem', color: '#9ca3af', fontWeight: 500 }}>
                            {stats.activeIncidents > 0 ? <span style={{ color: '#ef4444', fontWeight: 700 }}>{stats.activeIncidents} active incident{stats.activeIncidents > 1 ? 's' : ''}</span> : 'No active incidents'}
                        </div>
                    </div>
                </div>

                {/* ── ROW 2: Websites table + right column ──────── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 14, marginBottom: 14 }}>

                    {/* LEFT: Websites table */}
                    <div style={card}>
                        <div style={{ ...cardPad, borderBottom: '1px solid #f5f5f5' }}>
                            <CardHeader icon={Globe} label="Your Websites" href="/dashboard/websites" />
                        </div>

                        {websites.length === 0 ? (
                            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                                <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(163,255,63,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                                    <Globe size={22} color="#A3FF3F" />
                                </div>
                                <p style={{ fontWeight: 700, color: '#111111', margin: '0 0 4px', fontSize: '0.9rem' }}>No websites yet</p>
                                <p style={{ fontSize: '0.75rem', color: '#9ca3af', margin: '0 0 16px' }}>Add your first website to start monitoring</p>
                                <Link href="/dashboard/websites/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 9999, background: '#111111', color: '#A3FF3F', fontWeight: 700, fontSize: '0.8rem', textDecoration: 'none' }}>
                                    <Plus size={14} /> Add Website
                                </Link>
                            </div>
                        ) : (
                            <div>
                                {/* Table header */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 90px 70px 90px', gap: 0, padding: '8px 20px', borderBottom: '1px solid #f5f5f5' }}>
                                    {['Website', 'Status', 'Response', 'Links', 'Action'].map(h => (
                                        <span key={h} style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</span>
                                    ))}
                                </div>
                                {/* Rows */}
                                {websites.map((w, i) => {
                                    const isUp = perSiteResult[w.id] !== undefined ? perSiteResult[w.id].isUp : w.isUp
                                    return (
                                        <Link key={w.id} href={`/dashboard/websites/${w.id}`} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 90px 70px 90px', gap: 0, padding: '12px 20px', borderBottom: i < websites.length - 1 ? '1px solid #f5f5f5' : 'none', textDecoration: 'none', background: '#fff', transition: 'background 150ms' }}
                                            onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                                            onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                                        >
                                            {/* Name + URL */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                                <div style={{ width: 32, height: 32, borderRadius: 10, background: isUp ? 'rgba(163,255,63,0.12)' : 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    <Globe size={14} color={isUp ? '#3a7d00' : '#ef4444'} />
                                                </div>
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#111111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.name}</div>
                                                    <div style={{ fontSize: '0.65rem', color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.url.replace(/^https?:\/\//, '')}</div>
                                                </div>
                                            </div>
                                            {/* Status */}
                                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem', fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: isUp ? 'rgba(163,255,63,0.15)' : 'rgba(239,68,68,0.1)', color: isUp ? '#3a7d00' : '#ef4444' }}>
                                                    <span style={{ width: 5, height: 5, borderRadius: '50%', background: isUp ? '#A3FF3F' : '#ef4444' }} />
                                                    {isUp ? 'Up' : 'Down'}
                                                </span>
                                            </div>
                                            {/* Response */}
                                            <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.78rem', fontWeight: 700, color: '#111111' }}>
                                                {w.responseTime ? `${w.responseTime}ms` : '—'}
                                            </div>
                                            {/* Broken links */}
                                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                                {w.brokenLinksCount > 0
                                                    ? <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#ef4444', background: 'rgba(239,68,68,0.1)', padding: '2px 7px', borderRadius: 999 }}>{w.brokenLinksCount}</span>
                                                    : <span style={{ fontSize: '0.68rem', color: '#9ca3af' }}>—</span>
                                                }
                                            </div>
                                            {/* Check Now button */}
                                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                                <button
                                                    onClick={(e) => handleCheckNow(e, w.id)}
                                                    disabled={perSiteChecking[w.id]}
                                                    style={{ padding: '4px 12px', borderRadius: 9999, border: '1px solid #ebebeb', background: perSiteResult[w.id] ? (perSiteResult[w.id].isUp ? 'rgba(163,255,63,0.15)' : 'rgba(239,68,68,0.1)') : '#f8f8f8', color: perSiteResult[w.id] ? (perSiteResult[w.id].isUp ? '#3a7d00' : '#ef4444') : '#555', fontSize: '0.68rem', fontWeight: 700, cursor: perSiteChecking[w.id] ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}
                                                >
                                                    {perSiteChecking[w.id] ? '…' : perSiteResult[w.id] ? (perSiteResult[w.id].isUp ? '✓ Up' : '✗ Down') : 'Check'}
                                                </button>
                                            </div>
                                        </Link>
                                    )
                                })}
                            </div>
                        )}
                    </div>

                    {/* RIGHT column: Incidents + Alerts stacked */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                        {/* Incidents */}
                        <div style={card}>
                            <div style={{ ...cardPad, paddingBottom: 12 }}>
                                <CardHeader icon={AlertTriangle} label="Recent Incidents" href="/dashboard/incidents" />
                                {recentIncidents.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '16px 0' }}>
                                        <div style={{ width: 36, height: 36, borderRadius: 11, background: 'rgba(163,255,63,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
                                            <CheckCircle size={18} color="#A3FF3F" />
                                        </div>
                                        <p style={{ fontSize: '0.75rem', color: '#111111', fontWeight: 700, margin: '0 0 2px' }}>All clear</p>
                                        <p style={{ fontSize: '0.68rem', color: '#9ca3af', margin: 0 }}>No incidents in the last 7 days</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        {recentIncidents.slice(0, 5).map(inc => (
                                            <div key={inc.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 12, background: '#fafafa' }}>
                                                <div style={{ width: 7, height: 7, borderRadius: '50%', background: inc.resolvedAt ? '#A3FF3F' : '#ef4444', flexShrink: 0 }} />
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#111111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inc.websiteName}</div>
                                                    <div style={{ fontSize: '0.62rem', color: '#9ca3af' }}>
                                                        {formatDistanceToNow(new Date(inc.startedAt), { addSuffix: true })}
                                                    </div>
                                                </div>
                                                <span style={{ fontSize: '0.62rem', fontWeight: 700, color: inc.resolvedAt ? '#9ca3af' : '#ef4444', flexShrink: 0 }}>
                                                    {inc.resolvedAt ? 'Resolved' : 'Ongoing'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Alerts */}
                        <div style={card}>
                            <div style={{ ...cardPad, paddingBottom: 12 }}>
                                <CardHeader icon={Bell} label="Alert Channels" href="/dashboard/alerts" />
                                {alertConfigs.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '12px 0' }}>
                                        <p style={{ fontSize: '0.72rem', color: '#9ca3af', margin: '0 0 10px' }}>No alerts configured</p>
                                        <Link href="/dashboard/alerts" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#111111', textDecoration: 'none', background: '#f0f0f0', padding: '5px 14px', borderRadius: 999 }}>Set up alerts</Link>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        {alertConfigs.map(alert => {
                                            const Icon = channelIcons[alert.channel] || Bell
                                            return (
                                                <div key={alert.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 12, background: '#fafafa', opacity: alert.isEnabled ? 1 : 0.5 }}>
                                                    <div style={{ width: 28, height: 28, borderRadius: 8, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                        <Icon size={12} color="#A3FF3F" />
                                                    </div>
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#111111' }}>{alert.channel}</div>
                                                        <div style={{ fontSize: '0.62rem', color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{alert.destination}</div>
                                                    </div>
                                                    <div style={{ display: 'flex', gap: 4 }}>
                                                        <button onClick={() => handleToggle(alert.id, alert.isEnabled)} title={alert.isEnabled ? 'Disable' : 'Enable'} style={{ width: 24, height: 24, borderRadius: 7, border: 'none', background: alert.isEnabled ? 'rgba(163,255,63,0.2)' : '#e5e5e5', color: alert.isEnabled ? '#3a7d00' : '#9ca3af', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            <Power size={11} />
                                                        </button>
                                                        <button onClick={() => handleDelete(alert.id)} title="Delete" style={{ width: 24, height: 24, borderRadius: 7, border: 'none', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            <Trash2 size={11} />
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Quick actions */}
                        <div style={card}>
                            <div style={{ ...cardPad, paddingBottom: 12 }}>
                                <CardHeader icon={Zap} label="Quick Actions" />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    {[
                                        { href: '/dashboard/websites/new', icon: Plus, label: 'Add Website' },
                                        { href: '/dashboard/broken-links', icon: Link2, label: 'Fix Broken Links' },
                                        { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
                                        { href: '/dashboard/billing', icon: BarChart2, label: 'Billing & Plan' },
                                    ].map(({ href, icon: Icon, label }) => (
                                        <Link key={href} href={href} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 12, textDecoration: 'none', color: '#111111', transition: 'background 150ms' }}
                                            onMouseEnter={e => (e.currentTarget.style.background = '#f5f5f5')}
                                            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                                            <Icon size={14} color="#9ca3af" />
                                            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>{label}</span>
                                            <ArrowRight size={12} color="#9ca3af" style={{ marginLeft: 'auto' }} />
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── ROW 3: OverviewMetrics full width ─────────── */}
                <div style={{ ...card, marginBottom: 0 }}>
                    <div style={{ ...cardPad, borderBottom: '1px solid #f5f5f5' }}>
                        <CardHeader icon={Activity} label="Performance Metrics" />
                    </div>
                    <div style={{ padding: '0 4px 4px' }}>
                        <OverviewMetrics websites={websites} stats={stats} />
                    </div>
                </div>

            </div>
        </>
    )
}
