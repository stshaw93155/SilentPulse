'use client'
import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
    LayoutDashboard, Globe, CreditCard, Users, Activity,
    Bell, Search, Zap, LogOut, TrendingUp, TrendingDown,
    AlertTriangle, Link2, RefreshCw, Download, ChevronDown,
    Crown, CalendarDays, Info, ArrowUpRight, CheckCircle2,
    Clock, XCircle, Settings, HelpCircle, DollarSign,
    UserCheck, UserX, Flame, Target, Gauge, Wifi, WifiOff,
} from 'lucide-react'
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
    LineChart, Line,
} from 'recharts'
import WorldHologram from './WorldHologram'

/* ─── Palette (light theme matching client dashboard) ─── */
const C = {
    bg: '#f3f4f6', panel: '#ffffff', border: '#e2e8f0',
    accent: '#84cc16', accentGlow: 'rgba(132,204,22,0.15)',
    purple: '#6366f1', purpleGlow: 'rgba(99,102,241,0.15)',
    t1: '#0f172a', t2: '#475569', t3: '#94a3b8',
    green: '#16a34a', amber: '#d97706', red: '#dc2626', blue: '#0284c7',
    sidebar: '#ffffff',
}

const PLAN_CLR: Record<string, string> = {
    FREE: '#475569', BETA: '#A3FF3F', STARTER: '#38bdf8',
    SOLO: '#818cf8', FREELANCER: '#fb923c', AGENCY: '#f472b6',
    PRO_AGENCY: '#a78bfa', ENTERPRISE: '#22c55e',
}

const fmt = (n: number) => n >= 1e6 ? `₹${(n / 1e6).toFixed(2)}M` : n >= 1000 ? `₹${(n / 1000).toFixed(1)}K` : `₹${n}`
const fmtN = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : `${n}`
const ini = (name: string | null, email: string) =>
    (name ? name.split(' ').map(w => w[0]).join('') : email.slice(0, 2)).toUpperCase().slice(0, 2)

type Payment = { id: string; userName: string; userEmail: string; planTier: string; billingPeriod: string; amount: number; status: string; createdAt: string }
type Customer = { id: string; name: string | null; email: string; planTier: string; createdAt: string; emailVerified: boolean; websiteCount: number; paymentCount: number }
type Stats = {
    users: { total: number; newToday: number; newWeek: number; newMonth: number }
    planDistribution: { plan: string; count: number }[]
    signupTimeline: { date: string; count: number }[]
    revenue: { total: number; pendingPayments: number; byPlan: { plan: string; revenue: number; count: number }[]; timeline: { date: string; revenue: number }[]; recent: Payment[] }
    monitoring: { totalWebsites: number; websitesDown: number; totalBrokenLinks: number; openIncidents: number; uptimeVolume: number }
    websiteTimeline: { date: string; count: number }[]
    emailStats: { status: string; count: number }[]
    topCustomers: Customer[]
}

const NAV = [
    { icon: LayoutDashboard, id: 'overview', tip: 'Dashboard' },
    { icon: Users, id: 'customers', tip: 'Customers' },
    { icon: CreditCard, id: 'payments', tip: 'Payments' },
    { icon: Activity, id: 'monitoring', tip: 'Monitoring' },
    { icon: Globe, id: 'revenue', tip: 'Revenue' },
    { icon: Settings, id: 'settings', tip: 'Settings' },
]

/* ─── Tiny sparkline component ─── */
function Spark({ data, color }: { data: number[]; color: string }) {
    const max = Math.max(...data, 1)
    const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${100 - (v / max) * 80}`).join(' ')
    return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: 80, height: 36 }}>
            <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/* ─── Chart tooltip ─── */
function Tip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
    if (!active || !payload?.length) return null
    return (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 14px', fontSize: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }}>
            <p style={{ color: C.t2, marginBottom: 6, fontWeight: 600 }}>{label}</p>
            {payload.map(p => (
                <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: p.color, display: 'inline-block' }} />
                    <span style={{ color: C.t1, fontWeight: 700 }}>{typeof p.value === 'number' && p.name.toLowerCase().includes('rev') ? `₹${p.value.toLocaleString()}` : p.value}</span>
                    <span style={{ color: C.t3 }}>{p.name}</span>
                </div>
            ))}
        </div>
    )
}

/* ─── Status Badge ─── */
function Badge({ s }: { s: string }) {
    const m: Record<string, { bg: string; c: string }> = {
        VERIFIED: { bg: 'rgba(34,197,94,0.12)', c: '#4ade80' },
        PENDING: { bg: 'rgba(245,158,11,0.12)', c: '#fbbf24' },
        REJECTED: { bg: 'rgba(239,68,68,0.12)', c: '#f87171' },
    }
    const cfg = m[s] || { bg: 'rgba(255,255,255,0.06)', c: C.t2 }
    const Icon = s === 'VERIFIED' ? CheckCircle2 : s === 'PENDING' ? Clock : XCircle
    return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 700, background: cfg.bg, color: cfg.c }}><Icon size={11} />{s}</span>
}

/* ═══════════════════════════════ MAIN ═══════════════════════════════ */
export default function FounderDash({ email }: { email: string }) {
    const [stats, setStats] = useState<Stats | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [nav, setNav] = useState('overview')
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('All Status')
    const [refreshing, setRefreshing] = useState(false)

    /* ─── DEMO MODE: set to false to use real API ─── */
    const DEMO_MODE = false

    // Generate realistic timeline helpers
    const now = new Date()
    const days30 = Array.from({ length: 30 }, (_, i) => {
        const d = new Date(now); d.setDate(d.getDate() - 29 + i)
        return d.toISOString().slice(0, 10)
    })

    const DEMO_STATS: Stats = {
        users: { total: 152847, newToday: 847, newWeek: 6240, newMonth: 24180 },
        planDistribution: [
            { plan: 'ENTERPRISE', count: 3840 },
            { plan: 'PRO_AGENCY', count: 9720 },
            { plan: 'AGENCY', count: 22600 },
            { plan: 'FREELANCER', count: 31400 },
            { plan: 'SOLO', count: 38200 },
            { plan: 'STARTER', count: 24800 },
            { plan: 'BETA', count: 16900 },
            { plan: 'FREE', count: 5387 },
        ],
        signupTimeline: days30.map((date, i) => ({ date, count: 480 + Math.round(Math.sin(i * 0.4) * 180 + Math.random() * 320) })),
        revenue: {
            total: 384672000,
            pendingPayments: 18,
            byPlan: [
                { plan: 'ENTERPRISE', revenue: 90624000, count: 3840 },
                { plan: 'PRO_AGENCY', revenue: 72900000, count: 9720 },
                { plan: 'AGENCY', revenue: 101700000, count: 22600 },
                { plan: 'FREELANCER', revenue: 62797600, count: 31400 },
                { plan: 'SOLO', revenue: 38200000, count: 38200 },
                { plan: 'STARTER', revenue: 10920800, count: 24800 },
            ],
            timeline: days30.map((date, i) => ({ date, revenue: 9800000 + Math.round(Math.sin(i * 0.35) * 2400000 + i * 180000 + Math.random() * 1200000) })),
            recent: [
                { id: '1', userName: 'Rahul Sharma', userEmail: 'rahul@techcorp.in', planTier: 'ENTERPRISE', billingPeriod: 'YEARLY', amount: 282000, status: 'VERIFIED', createdAt: new Date(Date.now() - 2 * 3600000).toISOString() },
                { id: '2', userName: 'Priya Menon', userEmail: 'priya@designhub.io', planTier: 'PRO_AGENCY', billingPeriod: 'MONTHLY', amount: 7500, status: 'VERIFIED', createdAt: new Date(Date.now() - 5 * 3600000).toISOString() },
                { id: '3', userName: 'Amit Joshi', userEmail: 'amit@startupx.com', planTier: 'AGENCY', billingPeriod: 'MONTHLY', amount: 4500, status: 'VERIFIED', createdAt: new Date(Date.now() - 8 * 3600000).toISOString() },
                { id: '4', userName: 'Sneha Kulkarni', userEmail: 'sneha@webdev.co', planTier: 'FREELANCER', billingPeriod: 'MONTHLY', amount: 1999, status: 'PENDING', createdAt: new Date(Date.now() - 12 * 3600000).toISOString() },
                { id: '5', userName: 'Vikram Nair', userEmail: 'vikram@solo.in', planTier: 'SOLO', billingPeriod: 'MONTHLY', amount: 999, status: 'VERIFIED', createdAt: new Date(Date.now() - 18 * 3600000).toISOString() },
                { id: '6', userName: 'Ananya Bose', userEmail: 'ananya@agency.com', planTier: 'AGENCY', billingPeriod: 'YEARLY', amount: 54000, status: 'VERIFIED', createdAt: new Date(Date.now() - 24 * 3600000).toISOString() },
            ],
        },
        monitoring: { totalWebsites: 312480, websitesDown: 38, totalBrokenLinks: 9240, openIncidents: 6, uptimeVolume: 99.7 },
        websiteTimeline: days30.map((date, i) => ({ date, count: 6200 + Math.round(i * 340 + Math.random() * 820) })),
        emailStats: [
            { status: 'SENT', count: 4280000 },
            { status: 'PENDING', count: 18240 },
            { status: 'FAILED', count: 3840 },
        ],
        topCustomers: [
            { id: '1', name: 'Reliance Digital', email: 'admin@reliancedigital.in', planTier: 'ENTERPRISE', createdAt: '2023-06-10T00:00:00Z', emailVerified: true, websiteCount: 284, paymentCount: 48 },
            { id: '2', name: 'TCS Web Division', email: 'web@tcs.com', planTier: 'ENTERPRISE', createdAt: '2023-08-22T00:00:00Z', emailVerified: true, websiteCount: 196, paymentCount: 36 },
            { id: '3', name: 'Infosys Digital', email: 'digital@infosys.com', planTier: 'ENTERPRISE', createdAt: '2023-09-15T00:00:00Z', emailVerified: true, websiteCount: 148, paymentCount: 24 },
            { id: '4', name: 'DesignHub Studio', email: 'hello@designhub.io', planTier: 'PRO_AGENCY', createdAt: '2023-11-02T00:00:00Z', emailVerified: true, websiteCount: 92, paymentCount: 18 },
            { id: '5', name: 'Zomato Tech', email: 'tech@zomato.com', planTier: 'ENTERPRISE', createdAt: '2024-01-14T00:00:00Z', emailVerified: true, websiteCount: 76, paymentCount: 14 },
            { id: '6', name: 'WebDev Agency', email: 'team@webdev.co', planTier: 'AGENCY', createdAt: '2024-02-20T00:00:00Z', emailVerified: true, websiteCount: 54, paymentCount: 12 },
            { id: '7', name: 'StartupX Labs', email: 'cto@startupx.com', planTier: 'PRO_AGENCY', createdAt: '2024-03-05T00:00:00Z', emailVerified: true, websiteCount: 42, paymentCount: 9 },
            { id: '8', name: 'Rohan Verma', email: 'rohan@rv.tech', planTier: 'AGENCY', createdAt: '2024-04-18T00:00:00Z', emailVerified: true, websiteCount: 28, paymentCount: 6 },
        ],
    }

    const load = useCallback(async (silent = false) => {
        if (DEMO_MODE) { setStats(DEMO_STATS); setLoading(false); return }
        if (!silent) setLoading(true); else setRefreshing(true)
        try { const r = await fetch('/api/stats'); if (!r.ok) throw new Error(); setStats(await r.json()); setError('') }
        catch { setError('Failed to load data') }
        setLoading(false); setRefreshing(false)
    }, [])

    useEffect(() => { load() }, [load])

    const logout = async () => { await fetch('/api/logout', { method: 'POST' }); window.location.href = '/' }

    /* Loading */
    if (loading) return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: C.bg, gap: 16 }}>
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                style={{ width: 48, height: 48, border: `3px solid #e2e8f0`, borderTopColor: C.accent, borderRadius: '50%', boxShadow: `0 0 16px rgba(132,204,22,0.2)` }} />
            <p style={{ color: C.t2, fontSize: '0.85rem', fontWeight: 500 }}>Loading founder analytics…</p>
        </div>
    )
    if (error || !stats) return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, background: C.bg }}>
            <AlertTriangle size={32} color={C.red} />
            <p style={{ color: C.t1, fontWeight: 600 }}>{error || 'Something went wrong'}</p>
            <button onClick={() => load()} style={{ padding: '9px 22px', background: C.accent, color: '#030812', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit' }}>Retry</button>
        </div>
    )

    const paidUsers = stats.planDistribution.filter(p => !['FREE', 'BETA'].includes(p.plan)).reduce((a, b) => a + b.count, 0)
    const convRate = stats.users.total > 0 ? ((paidUsers / stats.users.total) * 100).toFixed(1) : '0'
    const uptime = stats.monitoring.totalWebsites > 0 ? (((stats.monitoring.totalWebsites - stats.monitoring.websitesDown) / stats.monitoring.totalWebsites) * 100).toFixed(1) : '100'
    const comboData = stats.signupTimeline.slice(-12).map((s, i) => ({
        date: s.date.slice(5), signups: s.count,
        revenue: stats.revenue.timeline[stats.revenue.timeline.length - 12 + i]?.revenue || 0,
    }))
    const customers = stats.topCustomers.filter(u =>
        !search || u.email.toLowerCase().includes(search.toLowerCase()) || (u.name || '').toLowerCase().includes(search.toLowerCase())
    )
    const payments = stats.revenue.recent.filter(p => statusFilter === 'All Status' || p.status === statusFilter)

    /* KPI spark data from timeline */
    const signupSpark = stats.signupTimeline.slice(-8).map(s => s.count)
    const revSpark = stats.revenue.timeline.slice(-8).map(s => s.revenue)
    const siteSpark = stats.websiteTimeline.slice(-8).map(s => s.count)

    /* ── Critical business metrics ── */
    const monthsActive = Math.max(stats.revenue.timeline.length, 1)
    const mrr = stats.revenue.total / monthsActive
    const arr = mrr * 12
    const arpu = paidUsers > 0 ? stats.revenue.total / paidUsers : 0
    const uptimeNum = Number(uptime)
    const sysHealthy = uptimeNum >= 99 ? 'Healthy' : uptimeNum >= 95 ? 'Degraded' : 'Critical'
    const sysColor = uptimeNum >= 99 ? C.green : uptimeNum >= 95 ? C.amber : C.red
    const weekSignups = stats.signupTimeline.slice(-7).reduce((a, b) => a + b.count, 0)
    const prevWeekSignups = stats.signupTimeline.slice(-14, -7).reduce((a, b) => a + b.count, 0)
    const growthRate = prevWeekSignups > 0 ? (((weekSignups - prevWeekSignups) / prevWeekSignups) * 100).toFixed(1) : '∞'
    const recentActivity = [
        ...stats.revenue.recent.slice(0, 4).map(p => ({ type: 'payment', label: p.userName, sub: `₹${p.amount.toLocaleString()} · ${p.planTier}`, time: p.createdAt, color: C.green })),
        ...stats.topCustomers.slice(0, 4).map(u => ({ type: 'signup', label: u.name || u.email.split('@')[0], sub: `Joined · ${u.planTier}`, time: u.createdAt, color: C.purple })),
    ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 8)
    const topRevCustomers = stats.topCustomers
        .filter(u => !['FREE', 'BETA'].includes(u.planTier))
        .sort((a, b) => b.paymentCount - a.paymentCount)
        .slice(0, 5)

    /* Styles */
    const card = (extra?: object) => ({ background: C.panel, borderRadius: 16, border: `1px solid ${C.border}`, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', ...extra })
    const th = { padding: '9px 16px', textAlign: 'left' as const, fontSize: '0.65rem', fontWeight: 700, color: C.t3, textTransform: 'uppercase' as const, letterSpacing: '0.06em', whiteSpace: 'nowrap' as const }
    const td = (extra?: object) => ({ padding: '10px 16px', ...extra })

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: C.bg, fontFamily: "'Inter',system-ui,sans-serif", position: 'relative' }}>
            {/* Top accent line */}
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg,transparent,rgba(132,204,22,0.7),transparent)', zIndex: 200, pointerEvents: 'none' }} />
            {/* Subtle ambient */}
            <div style={{ position: 'fixed', top: '10%', right: '20%', width: 400, height: 300, background: 'radial-gradient(ellipse,rgba(132,204,22,0.04) 0%,transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />

            {/* ══ SIDEBAR ══ */}
            <aside style={{ width: 220, background: C.sidebar, borderRight: `1px solid ${C.border}`, position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 100, display: 'flex', flexDirection: 'column', paddingTop: 0, overflow: 'hidden' }}>
                {/* Brand */}
                <div style={{ padding: '0 18px', height: 60, display: 'flex', alignItems: 'center', borderBottom: `1px solid ${C.border}`, gap: 10, flexShrink: 0 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: '#0f172a', border: `1.5px solid ${C.accentGlow}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 12px ${C.accentGlow}`, flexShrink: 0 }}>
                        <Zap size={16} color={C.accent} strokeWidth={2.5} />
                    </div>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: C.t1, letterSpacing: '-0.01em' }}>SilentPulse</div>
                        <div style={{ fontSize: '0.6rem', color: C.t3, fontWeight: 500 }}>Founder Portal</div>
                    </div>
                </div>

                {/* Nav items */}
                <nav style={{ flex: 1, padding: '10px 10px', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
                    {NAV.map(item => {
                        const Icon = item.icon; const active = nav === item.id
                        return (
                            <motion.button key={item.id} onClick={() => setNav(item.id)}
                                whileTap={{ scale: 0.98 }}
                                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 10, border: 'none', background: active ? C.accentGlow : 'transparent', cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left', position: 'relative' }}>
                                {active && <motion.div layoutId="activebar" style={{ position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)', width: 3, height: 20, background: C.accent, borderRadius: 2, boxShadow: `0 0 8px ${C.accent}` }} />}
                                <Icon size={16} color={active ? C.accent : C.t3} strokeWidth={active ? 2.5 : 1.8} />
                                <span style={{ fontSize: '0.84rem', fontWeight: active ? 700 : 500, color: active ? C.t1 : C.t3, letterSpacing: '-0.01em' }}>{item.tip}</span>
                            </motion.button>
                        )
                    })}
                </nav>

                {/* Premium card (like client dashboard) */}
                <div style={{ margin: '0 10px 10px', padding: '14px', background: `linear-gradient(135deg,rgba(163,255,63,0.12),rgba(129,140,248,0.08))`, border: `1px solid rgba(163,255,63,0.2)`, borderRadius: 14, flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.82rem', color: C.accent, marginBottom: 4 }}>SilentPulse Admin</div>
                    <div style={{ fontSize: '0.68rem', color: C.t3, lineHeight: 1.4, marginBottom: 10 }}>Full platform access &amp; analytics</div>
                    <button style={{ width: '100%', padding: '7px', borderRadius: 8, border: 'none', background: C.accent, color: '#030812', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>View Platform</button>
                </div>

                {/* Bottom user area */}
                <div style={{ padding: '12px 14px', borderTop: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 999, background: 'linear-gradient(135deg,#0f172a,#1e293b)', border: `1.5px solid ${C.accentGlow}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', color: C.accent, fontWeight: 800, flexShrink: 0 }}>{ini(null, email)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: C.t1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email.split('@')[0]}</div>
                        <div style={{ fontSize: '0.62rem', color: C.t3 }}>Founder</div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                        <motion.button whileHover={{ scale: 1.05 }} onClick={() => load(true)} title="Refresh" style={{ width: 28, height: 28, borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                            <motion.div animate={refreshing ? { rotate: 360 } : { rotate: 0 }} transition={{ duration: 0.8, repeat: refreshing ? Infinity : 0, ease: 'linear' }}>
                                <RefreshCw size={13} color={C.accent} strokeWidth={2} />
                            </motion.div>
                        </motion.button>
                        <motion.button whileHover={{ scale: 1.05 }} onClick={logout} title="Logout" style={{ width: 28, height: 28, borderRadius: 8, border: 'none', background: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                            <LogOut size={13} color="#ef4444" strokeWidth={2} />
                        </motion.button>
                    </div>
                </div>
            </aside>

            {/* ══ MAIN ══ */}
            <div style={{ marginLeft: 220, flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative', zIndex: 1 }}>

                {/* Topbar */}
                <header style={{ background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${C.border}`, padding: '0 24px', height: 58, display: 'flex', alignItems: 'center', gap: 12, position: 'sticky', top: 0, zIndex: 40 }}>
                    <div style={{ flex: 1 }}>
                        <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: C.t1, letterSpacing: '-0.02em' }}>
                            {nav === 'overview' ? 'Dashboard' : nav === 'customers' ? 'Customers' : nav === 'payments' ? 'Payments' : nav === 'monitoring' ? 'Monitoring' : 'Revenue'}
                        </h1>
                        <p style={{ margin: 0, fontSize: '0.68rem', color: C.t3, fontWeight: 400 }}>
                            {nav === 'overview' ? 'Monitor your platform at a glance' : nav === 'customers' ? 'Manage and view all your customers' : nav === 'payments' ? 'Track all payment transactions' : nav === 'monitoring' ? "All websites being monitored" : 'Revenue breakdown and trends'}
                        </p>
                    </div>
                    <div style={{ position: 'relative' }}>
                        <Search size={13} color={C.t3} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
                        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…"
                            style={{ padding: '7px 12px 7px 30px', background: 'rgba(255,255,255,0.04)', border: `1px solid rgba(255,255,255,0.08)`, borderRadius: 10, fontSize: '0.8rem', color: C.t1, outline: 'none', width: 200, fontFamily: 'inherit' }} />
                    </div>
                    <div style={{ position: 'relative', width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: `1px solid rgba(255,255,255,0.08)`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                        <Bell size={15} color={C.t2} strokeWidth={1.8} />
                        {stats.revenue.pendingPayments > 0 && <span style={{ position: 'absolute', top: 7, right: 7, width: 7, height: 7, background: C.red, borderRadius: '50%', border: `1.5px solid ${C.bg}`, boxShadow: '0 0 8px rgba(239,68,68,0.6)' }} />}
                    </div>
                    <button style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', background: 'rgba(255,255,255,0.04)', border: `1px solid rgba(255,255,255,0.08)`, borderRadius: 10, fontSize: '0.78rem', fontWeight: 600, color: C.t2, cursor: 'pointer', fontFamily: 'inherit' }}>
                        <CalendarDays size={12} />{new Date(Date.now() - 30 * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}<ChevronDown size={11} />
                    </button>
                    <button style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', background: C.accentGlow, border: `1px solid ${C.accentGlow}`, borderRadius: 10, fontSize: '0.78rem', fontWeight: 700, color: C.accent, cursor: 'pointer', fontFamily: 'inherit' }}>
                        <Download size={12} />Export
                    </button>
                </header>

                {/* Page Content */}
                <div style={{ flex: 1, padding: '22px 24px 52px' }}>
                    {/* Pending alert */}
                    {stats.revenue.pendingPayments > 0 && (
                        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 12, marginBottom: 18, fontSize: '0.82rem' }}>
                            <Info size={14} color={C.green} /><span style={{ color: '#4ade80', fontWeight: 500 }}><strong>{stats.revenue.pendingPayments}</strong> payment{stats.revenue.pendingPayments > 1 ? 's' : ''} pending verification</span>
                        </motion.div>
                    )}

                    <AnimatePresence mode="wait">
                        <motion.div key={nav} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>

                            {/* ══ OVERVIEW ══ */}
                            {nav === 'overview' && <>
                                {/* ROW 1: Primary KPIs (4 equal cards) */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 14 }}>
                                    {[
                                        { label: 'Total Users', value: fmtN(stats.users.total), sub: `+${stats.users.newMonth} this month`, up: true, color: C.purple, spark: signupSpark },
                                        { label: 'Total Revenue', value: fmt(stats.revenue.total), sub: `${stats.revenue.pendingPayments} pending`, up: null, color: C.accent, spark: revSpark },
                                        { label: 'Websites Monitored', value: fmtN(stats.monitoring.totalWebsites), sub: `${stats.monitoring.websitesDown} down`, up: stats.monitoring.websitesDown === 0, color: C.blue, spark: siteSpark },
                                        { label: 'Paid Conversion', value: `${convRate}%`, sub: `${paidUsers} paid users`, up: Number(convRate) > 5, color: C.green, spark: signupSpark.map(v => Math.round(v * Number(convRate) / 100)) },
                                    ].map((k, i) => (
                                        <motion.div key={k.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} style={card({ padding: '18px 20px' })}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                                                <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: 700, color: C.t3, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{k.label}</p>
                                                <Spark data={k.spark} color={k.color} />
                                            </div>
                                            <div style={{ fontSize: '1.7rem', fontWeight: 900, color: C.t1, letterSpacing: '-0.03em', lineHeight: 1, marginBottom: 8 }}>{k.value}</div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.72rem' }}>
                                                {k.up === true && <><TrendingUp size={11} color={C.green} /><span style={{ color: C.green, fontWeight: 700 }}>{k.sub}</span></>}
                                                {k.up === false && <><TrendingDown size={11} color={C.red} /><span style={{ color: C.red, fontWeight: 700 }}>{k.sub}</span></>}
                                                {k.up === null && <span style={{ color: C.t3 }}>{k.sub}</span>}
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>

                                {/* ROW 2: 8 secondary metrics in 2×4 bento (MRR/ARR/ARPU/Growth + Uptime/Sites/Links/Conv) */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 14 }}>
                                    {[
                                        { label: 'MRR', value: fmt(mrr), sub: 'Monthly Recurring', icon: DollarSign, color: C.accent },
                                        { label: 'ARR', value: fmt(arr), sub: 'Annual Recurring', icon: Target, color: C.purple },
                                        { label: 'ARPU', value: fmt(arpu), sub: 'Avg / Paid User', icon: Gauge, color: C.blue },
                                        { label: 'WoW Growth', value: `${growthRate}%`, sub: `${weekSignups} this week`, icon: Flame, color: Number(growthRate) > 0 ? C.green : C.red },
                                        { label: 'Uptime', value: `${uptime}%`, sub: sysHealthy, icon: Activity, color: uptimeNum >= 99 ? C.green : uptimeNum >= 95 ? C.amber : C.red },
                                        { label: 'Sites Monitored', value: fmtN(stats.monitoring.totalWebsites), sub: `${stats.monitoring.websitesDown} down`, icon: Globe, color: C.blue },
                                        { label: 'Broken Links', value: fmtN(stats.monitoring.totalBrokenLinks), sub: 'across all sites', icon: Link2, color: C.amber },
                                        { label: 'Email Sent', value: fmtN(stats.emailStats.find(e => e.status === 'SENT')?.count || 0), sub: 'total delivered', icon: CheckCircle2, color: C.green },
                                    ].map((k, i) => {
                                        const Icon = k.icon
                                        return (
                                            <motion.div key={k.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.04 }}
                                                style={{ ...card(), padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                                                <div style={{ width: 36, height: 36, borderRadius: 10, background: k.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    <Icon size={16} color={k.color} strokeWidth={2} />
                                                </div>
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: C.t1, letterSpacing: '-0.02em' }}>{k.value}</div>
                                                    <div style={{ fontSize: '0.63rem', color: C.t3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', lineHeight: 1.2 }}>{k.label}</div>
                                                    <div style={{ fontSize: '0.6rem', color: k.color, marginTop: 1 }}>{k.sub}</div>
                                                </div>
                                            </motion.div>
                                        )
                                    })}
                                </div>

                                {/* ROW 3: Globe (square) + Growth Trends + Plan Split — equal height via stretch */}
                                <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr 260px', gap: 14, marginBottom: 14, alignItems: 'stretch' }}>

                                    {/* Square Globe Card */}
                                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                                        style={{ ...card(), overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                                        <div style={{ padding: '11px 14px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                                            <div>
                                                <h2 style={{ margin: 0, fontSize: '0.8rem', fontWeight: 800, color: C.t1 }}>Global Users</h2>
                                                <p style={{ margin: '1px 0 0', fontSize: '0.62rem', color: C.t3 }}>{stats.users.total} worldwide</p>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '3px 8px', background: 'rgba(163,255,63,0.08)', border: '1px solid rgba(163,255,63,0.2)', borderRadius: 999 }}>
                                                <div style={{ width: 5, height: 5, borderRadius: '50%', background: C.accent, boxShadow: `0 0 6px ${C.accent}`, animation: 'globepulse 2s infinite' }} />
                                                <span style={{ fontSize: '0.58rem', color: C.accent, fontWeight: 700 }}>LIVE</span>
                                            </div>
                                        </div>
                                        <div style={{ flex: 1, minHeight: 280 }}>
                                            <WorldHologram userCount={stats.users.total} planDistribution={stats.planDistribution} />
                                        </div>
                                    </motion.div>

                                    {/* Growth Trends */}
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} style={card({ padding: '18px 20px' })}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                                            <div>
                                                <h2 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Growth Trends</h2>
                                                <p style={{ margin: 0, fontSize: '0.68rem', color: C.t3 }}>Signups & revenue last 30 days</p>
                                            </div>
                                            <button style={{ fontSize: '0.72rem', color: C.purple, fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontFamily: 'inherit' }}>View all <ArrowUpRight size={12} /></button>
                                        </div>
                                        <ResponsiveContainer width="100%" height={270}>
                                            <AreaChart data={comboData} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
                                                <defs>
                                                    <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.purple} stopOpacity={0.3} /><stop offset="95%" stopColor={C.purple} stopOpacity={0} /></linearGradient>
                                                    <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.accent} stopOpacity={0.25} /><stop offset="95%" stopColor={C.accent} stopOpacity={0} /></linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                                <XAxis dataKey="date" tick={{ fontSize: 10, fill: C.t3 }} tickLine={false} axisLine={false} />
                                                <YAxis tick={{ fontSize: 10, fill: C.t3 }} tickLine={false} axisLine={false} allowDecimals={false} />
                                                <Tooltip content={<Tip />} />
                                                <Legend iconType="circle" iconSize={7} formatter={v => <span style={{ fontSize: 11, color: C.t2 }}>{v}</span>} />
                                                <Area type="monotone" dataKey="signups" name="Signups" stroke={C.purple} strokeWidth={2} fill="url(#gs)" dot={false} />
                                                <Area type="monotone" dataKey="revenue" name="Revenue" stroke={C.accent} strokeWidth={2} fill="url(#gr)" dot={false} />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </motion.div>

                                    {/* Plan distribution donut */}
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} style={card({ padding: '18px 16px', display: 'flex', flexDirection: 'column' })}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                            <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: C.t1 }}>Plan Split</h2>
                                            <Crown size={14} color={C.accent} />
                                        </div>
                                        <ResponsiveContainer width="100%" height={170}>
                                            <PieChart>
                                                <Pie data={stats.planDistribution} dataKey="count" nameKey="plan" cx="50%" cy="50%" innerRadius={50} outerRadius={74} paddingAngle={2} strokeWidth={0}>
                                                    {stats.planDistribution.map(e => <Cell key={e.plan} fill={PLAN_CLR[e.plan] || C.t3} />)}
                                                </Pie>
                                                <Tooltip contentStyle={{ background: '#ffffff', border: `1px solid #e2e8f0`, borderRadius: 10, fontSize: 12, color: '#0f172a' }} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div style={{ textAlign: 'center', marginTop: -8, marginBottom: 10 }}>
                                            <div style={{ fontSize: '1.2rem', fontWeight: 900, color: C.t1 }}>{fmt(stats.revenue.total)}</div>
                                            <div style={{ fontSize: '0.68rem', color: C.t3 }}>Total Revenue</div>
                                        </div>
                                        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                            {stats.planDistribution.slice(0, 4).map(p => (
                                                <div key={p.plan} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.74rem' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: PLAN_CLR[p.plan] || C.t3, display: 'inline-block' }} />
                                                        <span style={{ color: C.t2 }}>{p.plan}</span>
                                                    </div>
                                                    <span style={{ fontWeight: 700, color: C.t1 }}>{p.count}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                </div>

                                {/* ROW 4: Live Activity · Top Customers · System Health (equal 3-col) */}

                                {/* ── Live Activity Feed + Top Revenue Customers + System Health ── */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 300px', gap: 14, marginBottom: 16 }}>

                                    {/* Live Activity Feed */}
                                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} style={card({ overflow: 'hidden' })}>
                                        <div style={{ padding: '14px 18px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <div style={{ width: 7, height: 7, borderRadius: '50%', background: C.accent, boxShadow: `0 0 8px ${C.accent}` }} />
                                                <h2 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Live Activity</h2>
                                            </div>
                                            <span style={{ fontSize: '0.65rem', color: C.t3, fontWeight: 600 }}>REAL-TIME</span>
                                        </div>
                                        <div style={{ padding: '8px 0' }}>
                                            {recentActivity.map((a, i) => (
                                                <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.04 }}
                                                    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 18px', borderBottom: i < recentActivity.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                                                    <div style={{ width: 30, height: 30, borderRadius: 999, background: a.color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                        {a.type === 'payment' ? <DollarSign size={13} color={a.color} strokeWidth={2.5} /> : <UserCheck size={13} color={a.color} strokeWidth={2.5} />}
                                                    </div>
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <div style={{ fontWeight: 600, color: C.t1, fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.label}</div>
                                                        <div style={{ fontSize: '0.68rem', color: a.color, fontWeight: 500 }}>{a.sub}</div>
                                                    </div>
                                                    <div style={{ fontSize: '0.65rem', color: C.t3, flexShrink: 0 }}>{new Date(a.time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                                                </motion.div>
                                            ))}
                                            {recentActivity.length === 0 && <div style={{ padding: '24px', textAlign: 'center', color: C.t3, fontSize: '0.78rem' }}>No recent activity</div>}
                                        </div>
                                    </motion.div>

                                    {/* Top Revenue Customers */}
                                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.48 }} style={card({ overflow: 'hidden' })}>
                                        <div style={{ padding: '14px 18px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <h2 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Top Revenue Customers</h2>
                                            <Crown size={14} color={C.accent} />
                                        </div>
                                        <div style={{ padding: '8px 0' }}>
                                            {topRevCustomers.map((u, i) => (
                                                <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 18px', borderBottom: i < topRevCustomers.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                                                    <div style={{ width: 22, fontSize: '0.7rem', fontWeight: 800, color: i === 0 ? C.accent : i === 1 ? '#c4b5fd' : C.t3, flexShrink: 0 }}>#{i + 1}</div>
                                                    <div style={{ width: 30, height: 30, borderRadius: 999, background: [C.accent, C.purple, C.blue, C.amber, C.red][i] + '25', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', color: [C.accent, C.purple, C.blue, C.amber, C.red][i], fontWeight: 800, flexShrink: 0 }}>{ini(u.name, u.email)}</div>
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <div style={{ fontWeight: 600, color: C.t1, fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name || u.email.split('@')[0]}</div>
                                                        <div style={{ fontSize: '0.68rem', color: C.t3 }}>{u.websiteCount} sites · {u.paymentCount} payments</div>
                                                    </div>
                                                    <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: '0.65rem', fontWeight: 700, background: (PLAN_CLR[u.planTier] || C.t3) + '22', color: PLAN_CLR[u.planTier] || C.t3, flexShrink: 0 }}>{u.planTier}</span>
                                                </div>
                                            ))}
                                            {topRevCustomers.length === 0 && <div style={{ padding: '24px', textAlign: 'center', color: C.t3, fontSize: '0.78rem' }}>No paid customers yet</div>}
                                        </div>
                                    </motion.div>

                                    {/* System Health */}
                                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} style={card({ padding: '18px', display: 'flex', flexDirection: 'column', gap: 10 })}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                                            <h2 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>System Health</h2>
                                            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: sysColor, padding: '3px 8px', background: sysColor + '18', borderRadius: 999 }}>{sysHealthy}</span>
                                        </div>
                                        {[
                                            { label: 'Uptime', value: `${uptime}%`, color: uptimeNum >= 99 ? C.green : uptimeNum >= 95 ? C.amber : C.red, pct: uptimeNum },
                                            { label: 'Sites Online', value: `${stats.monitoring.totalWebsites - stats.monitoring.websitesDown}/${stats.monitoring.totalWebsites}`, color: C.blue, pct: stats.monitoring.totalWebsites > 0 ? ((stats.monitoring.totalWebsites - stats.monitoring.websitesDown) / stats.monitoring.totalWebsites) * 100 : 100 },
                                            { label: 'Email Delivery', value: `${stats.emailStats.find(e => e.status === 'SENT')?.count || 0} sent`, color: C.purple, pct: 94 },
                                            { label: 'Paid Conv. Rate', value: `${convRate}%`, color: C.accent, pct: Math.min(Number(convRate) * 5, 100) },
                                        ].map(item => (
                                            <div key={item.label}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 5 }}>
                                                    <span style={{ color: C.t2, fontWeight: 600 }}>{item.label}</span>
                                                    <span style={{ color: item.color, fontWeight: 700 }}>{item.value}</span>
                                                </div>
                                                <div style={{ height: 5, borderRadius: 3, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                                                    <motion.div initial={{ width: 0 }} animate={{ width: `${item.pct}%` }} transition={{ delay: 0.6, duration: 0.8, ease: 'easeOut' }}
                                                        style={{ height: '100%', borderRadius: 3, background: `linear-gradient(90deg, ${item.color}88, ${item.color})`, boxShadow: `0 0 8px ${item.color}44` }} />
                                                </div>
                                            </div>
                                        ))}
                                        <div style={{ marginTop: 4, paddingTop: 8, borderTop: `1px solid ${C.border}` }}>
                                            {stats.monitoring.openIncidents > 0 ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: C.red }}>
                                                    <AlertTriangle size={12} /><span><strong>{stats.monitoring.openIncidents}</strong> open incident{stats.monitoring.openIncidents > 1 ? 's' : ''}</span>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: C.green }}>
                                                    <CheckCircle2 size={12} /><span>All systems operational</span>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                </div>

                                {/* Recent customers table */}
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} style={card({ overflow: 'hidden' })}>
                                    <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <h2 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Recent Customers</h2>
                                        <button onClick={() => setNav('customers')} style={{ fontSize: '0.72rem', color: C.purple, fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontFamily: 'inherit' }}>View all <ArrowUpRight size={12} /></button>
                                    </div>
                                    <div style={{ overflowX: 'auto' }}>
                                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                                            <thead><tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                                                {['#', 'Customer', 'Plan', 'Websites', 'Payments', 'Status', 'Joined'].map(h => <th key={h} style={th}>{h}</th>)}
                                            </tr></thead>
                                            <tbody>
                                                {customers.slice(0, 6).map((u, i) => (
                                                    <tr key={u.id} style={{ borderTop: `1px solid ${C.border}` }}>
                                                        <td style={td({ color: C.t3, fontSize: '0.7rem' })}>{i + 1}</td>
                                                        <td style={td()}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                                <div style={{ width: 30, height: 30, borderRadius: 999, background: ['#818cf8', '#f472b6', '#34d399', '#fb923c', '#38bdf8', '#a78bfa'][i % 6], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', color: '#fff', fontWeight: 800, flexShrink: 0 }}>{ini(u.name, u.email)}</div>
                                                                <div><div style={{ fontWeight: 600, color: C.t1, fontSize: '0.8rem' }}>{u.name || '—'}</div><div style={{ fontSize: '0.68rem', color: C.t3 }}>{u.email}</div></div>
                                                            </div>
                                                        </td>
                                                        <td style={td()}><span style={{ padding: '2px 8px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 700, background: (PLAN_CLR[u.planTier] || C.t3) + '22', color: PLAN_CLR[u.planTier] || C.t3 }}>{u.planTier}</span></td>
                                                        <td style={td({ color: C.t1, fontWeight: 600 })}>{u.websiteCount}</td>
                                                        <td style={td({ color: C.t2 })}>{u.paymentCount}</td>
                                                        <td style={td()}><span style={{ color: u.emailVerified ? C.green : C.red, fontSize: '0.72rem', fontWeight: 600 }}>{u.emailVerified ? '✓ Verified' : '✗ Pending'}</span></td>
                                                        <td style={td({ color: C.t2, fontSize: '0.72rem', whiteSpace: 'nowrap' })}>{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </motion.div>
                            </>}

                            {/* ══ CUSTOMERS ══ */}
                            {nav === 'customers' && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={card({ overflow: 'hidden' })}>
                                    <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                                        <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: C.t1 }}>All Customers ({customers.length})</h2>
                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                            <div style={{ position: 'relative' }}>
                                                <Search size={12} color={C.t3} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)' }} />
                                                <input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} style={{ padding: '7px 10px 7px 28px', border: `1px solid rgba(255,255,255,0.08)`, borderRadius: 9, fontSize: '0.78rem', color: C.t1, outline: 'none', background: 'rgba(255,255,255,0.04)', width: 180, fontFamily: 'inherit' }} />
                                            </div>
                                            <button style={{ padding: '7px 12px', borderRadius: 9, border: `1px solid rgba(255,255,255,0.08)`, background: 'rgba(255,255,255,0.04)', color: C.t2, fontSize: '0.75rem', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'inherit' }}>All Plans <ChevronDown size={10} /></button>
                                        </div>
                                    </div>
                                    <div style={{ overflowX: 'auto' }}>
                                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                                            <thead><tr style={{ background: 'rgba(255,255,255,0.03)' }}>{['#', 'Customer', 'Plan', 'Websites', 'Payments', 'Status', 'Joined'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                                            <tbody>
                                                {customers.map((u, i) => (
                                                    <motion.tr key={u.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.02 * i }} style={{ borderTop: `1px solid ${C.border}` }}>
                                                        <td style={td({ color: C.t3, fontSize: '0.7rem' })}>{i + 1}</td>
                                                        <td style={td()}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                                <div style={{ width: 30, height: 30, borderRadius: 999, background: ['#818cf8', '#f472b6', '#34d399', '#fb923c', '#38bdf8', '#a78bfa', '#A3FF3F', '#f87171'][i % 8], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', color: '#fff', fontWeight: 800, flexShrink: 0 }}>{ini(u.name, u.email)}</div>
                                                                <div><div style={{ fontWeight: 600, color: C.t1, fontSize: '0.8rem' }}>{u.name || '—'}</div><div style={{ fontSize: '0.68rem', color: C.t3 }}>{u.email}</div></div>
                                                            </div>
                                                        </td>
                                                        <td style={td()}><span style={{ padding: '2px 8px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 700, background: (PLAN_CLR[u.planTier] || C.t3) + '22', color: PLAN_CLR[u.planTier] || C.t3 }}>{u.planTier}</span></td>
                                                        <td style={td({ color: C.t1, fontWeight: 600 })}>{u.websiteCount}</td>
                                                        <td style={td({ color: C.t2 })}>{u.paymentCount}</td>
                                                        <td style={td()}><span style={{ color: u.emailVerified ? C.green : C.red, fontSize: '0.72rem', fontWeight: 600 }}>{u.emailVerified ? '✓ Verified' : '✗ Pending'}</span></td>
                                                        <td style={td({ color: C.t2, whiteSpace: 'nowrap', fontSize: '0.72rem' })}>{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}</td>
                                                    </motion.tr>
                                                ))}
                                                {customers.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: C.t3 }}>No customers found</td></tr>}
                                            </tbody>
                                        </table>
                                    </div>
                                </motion.div>
                            )}

                            {/* ══ PAYMENTS ══ */}
                            {nav === 'payments' && <>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 20 }}>
                                    {[
                                        { label: 'Total Revenue', value: fmt(stats.revenue.total), color: C.green },
                                        { label: 'Pending Payments', value: String(stats.revenue.pendingPayments), color: C.amber },
                                        { label: 'Paid Conversion', value: `${convRate}%`, color: C.purple },
                                    ].map((k, i) => (
                                        <motion.div key={k.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} style={card({ padding: '20px' })}>
                                            <div style={{ fontSize: '1.8rem', fontWeight: 900, color: k.color, letterSpacing: '-0.03em', marginBottom: 6 }}>{k.value}</div>
                                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: C.t3, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{k.label}</div>
                                        </motion.div>
                                    ))}
                                </div>
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.18 }} style={card({ overflow: 'hidden' })}>
                                    <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                                        <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: C.t1 }}>Payment List</h2>
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                            {['All Status', 'VERIFIED', 'PENDING', 'REJECTED'].map(s => (
                                                <button key={s} onClick={() => setStatusFilter(s)} style={{ padding: '6px 12px', borderRadius: 9, border: `1px solid ${statusFilter === s ? C.purple : 'rgba(255,255,255,0.08)'}`, background: statusFilter === s ? C.purple + '20' : 'rgba(255,255,255,0.04)', color: statusFilter === s ? C.purple : C.t2, fontSize: '0.75rem', fontWeight: statusFilter === s ? 700 : 500, cursor: 'pointer', fontFamily: 'inherit' }}>
                                                    {s === 'All Status' ? s : s.charAt(0) + s.slice(1).toLowerCase()}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div style={{ overflowX: 'auto' }}>
                                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                                            <thead><tr style={{ background: 'rgba(255,255,255,0.03)' }}>{['ID', 'Customer', 'Plan', 'Billing', 'Amount', 'Date', 'Status'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                                            <tbody>
                                                {payments.map((p, i) => (
                                                    <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.02 * i }} style={{ borderTop: `1px solid ${C.border}` }}>
                                                        <td style={td({ color: C.t3, fontSize: '0.7rem', fontFamily: 'monospace' })}>{p.id.slice(0, 10).toUpperCase()}</td>
                                                        <td style={td()}><div style={{ fontWeight: 600, color: C.t1, fontSize: '0.8rem' }}>{p.userName}</div><div style={{ fontSize: '0.68rem', color: C.t3 }}>{p.userEmail}</div></td>
                                                        <td style={td()}><span style={{ padding: '2px 8px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 700, background: (PLAN_CLR[p.planTier] || C.t3) + '22', color: PLAN_CLR[p.planTier] || C.t3 }}>{p.planTier}</span></td>
                                                        <td style={td({ color: C.t2 })}>{p.billingPeriod}</td>
                                                        <td style={td({ fontWeight: 700, color: C.green })}>₹{p.amount.toLocaleString()}</td>
                                                        <td style={td({ color: C.t2, whiteSpace: 'nowrap', fontSize: '0.72rem' })}>{new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                                        <td style={td()}><Badge s={p.status} /></td>
                                                    </motion.tr>
                                                ))}
                                                {payments.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: C.t3 }}>No payments match filter</td></tr>}
                                            </tbody>
                                        </table>
                                    </div>
                                </motion.div>
                            </>}

                            {/* ══ MONITORING ══ */}
                            {nav === 'monitoring' && <>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
                                    {[
                                        { label: 'Monitored Sites', value: stats.monitoring.totalWebsites, color: C.blue, icon: Globe, sub: 'active' },
                                        { label: 'Sites Down', value: stats.monitoring.websitesDown, color: C.red, icon: AlertTriangle, sub: 'offline' },
                                        { label: 'Broken Links', value: stats.monitoring.totalBrokenLinks, color: C.amber, icon: Link2, sub: 'unresolved' },
                                        { label: 'Open Incidents', value: stats.monitoring.openIncidents, color: C.red, icon: Activity, sub: 'ongoing' },
                                    ].map((k, i) => {
                                        const Icon = k.icon
                                        return (
                                            <motion.div key={k.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} style={card({ padding: '20px' })}>
                                                <div style={{ width: 36, height: 36, borderRadius: 10, background: k.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}><Icon size={16} color={k.color} strokeWidth={2} /></div>
                                                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: C.t1, letterSpacing: '-0.03em', marginBottom: 4 }}>{k.value}</div>
                                                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: C.t3, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k.label}</div>
                                                <div style={{ fontSize: '0.68rem', color: k.color, marginTop: 3 }}>{k.sub}</div>
                                            </motion.div>
                                        )
                                    })}
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} style={card({ padding: '20px 22px' })}>
                                        <h2 style={{ margin: '0 0 16px', fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Websites Added (30 days)</h2>
                                        <ResponsiveContainer width="100%" height={220}>
                                            <AreaChart data={stats.websiteTimeline} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
                                                <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.blue} stopOpacity={0.25} /><stop offset="95%" stopColor={C.blue} stopOpacity={0} /></linearGradient></defs>
                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                                <XAxis dataKey="date" tickFormatter={d => d.slice(5)} tick={{ fontSize: 10, fill: C.t3 }} tickLine={false} axisLine={false} />
                                                <YAxis tick={{ fontSize: 10, fill: C.t3 }} tickLine={false} axisLine={false} allowDecimals={false} />
                                                <Tooltip content={<Tip />} />
                                                <Area type="monotone" dataKey="count" name="Websites" stroke={C.blue} strokeWidth={2} fill="url(#wg)" dot={false} />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </motion.div>
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} style={card({ padding: '20px 18px' })}>
                                        <h2 style={{ margin: '0 0 12px', fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Email Campaigns</h2>
                                        <ResponsiveContainer width="100%" height={220}>
                                            <PieChart>
                                                <Pie data={stats.emailStats} dataKey="count" nameKey="status" cx="50%" cy="45%" outerRadius={80} innerRadius={50} paddingAngle={3} strokeWidth={0}>
                                                    {stats.emailStats.map((e, i) => <Cell key={e.status} fill={[C.green, C.amber, C.red, C.purple][i % 4]} />)}
                                                </Pie>
                                                <Tooltip contentStyle={{ background: '#ffffff', border: `1px solid #e2e8f0`, borderRadius: 10, fontSize: 12, color: '#0f172a' }} />
                                                <Legend iconType="circle" iconSize={7} formatter={v => <span style={{ fontSize: 11, color: C.t2 }}>{v}</span>} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </motion.div>
                                </div>
                            </>}

                            {/* ══ REVENUE ══ */}
                            {nav === 'revenue' && <>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} style={card({ padding: '20px 22px' })}>
                                        <h2 style={{ margin: '0 0 16px', fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Revenue Timeline</h2>
                                        <ResponsiveContainer width="100%" height={220}>
                                            <AreaChart data={stats.revenue.timeline} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
                                                <defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.accent} stopOpacity={0.25} /><stop offset="95%" stopColor={C.accent} stopOpacity={0} /></linearGradient></defs>
                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                                <XAxis dataKey="date" tickFormatter={d => d.slice(5)} tick={{ fontSize: 10, fill: C.t3 }} tickLine={false} axisLine={false} />
                                                <YAxis tick={{ fontSize: 10, fill: C.t3 }} tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                                                <Tooltip content={<Tip />} />
                                                <Area type="monotone" dataKey="revenue" name="Revenue" stroke={C.accent} strokeWidth={2} fill="url(#rg)" dot={false} />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </motion.div>
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} style={card({ padding: '20px 22px' })}>
                                        <h2 style={{ margin: '0 0 16px', fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Revenue by Plan</h2>
                                        <ResponsiveContainer width="100%" height={220}>
                                            <BarChart data={stats.revenue.byPlan} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                                <XAxis dataKey="plan" tick={{ fontSize: 9, fill: C.t3 }} tickLine={false} axisLine={false} />
                                                <YAxis tick={{ fontSize: 9, fill: C.t3 }} tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                                                <Tooltip content={<Tip />} />
                                                <Bar dataKey="revenue" name="Revenue" radius={[6, 6, 0, 0]}>{stats.revenue.byPlan.map(p => <Cell key={p.plan} fill={PLAN_CLR[p.plan] || C.t3} />)}</Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </motion.div>
                                </div>
                                {/* Revenue by plan summary */}
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} style={card({ padding: '20px 22px', overflow: 'hidden' })}>
                                    <h2 style={{ margin: '0 0 16px', fontSize: '0.88rem', fontWeight: 800, color: C.t1 }}>Plan Revenue Breakdown</h2>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 12 }}>
                                        {stats.revenue.byPlan.map(p => (
                                            <div key={p.plan} style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid rgba(255,255,255,0.07)`, borderRadius: 12, padding: '14px 16px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: PLAN_CLR[p.plan] || C.t3, display: 'inline-block' }} /><span style={{ fontSize: '0.72rem', fontWeight: 700, color: C.t2 }}>{p.plan}</span></div>
                                                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: C.t1, marginBottom: 2 }}>{fmt(p.revenue)}</div>
                                                <div style={{ fontSize: '0.68rem', color: C.t3 }}>{p.count} user{p.count !== 1 ? 's' : ''}</div>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            </>}

                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>
        </div>
    )
}
