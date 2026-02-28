'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
    Users, TrendingUp, Globe, AlertTriangle, DollarSign,
    Mail, Crown, Zap, Activity, Link2, RefreshCw, Clock,
    CheckCircle, XCircle, ArrowUpRight, ShieldCheck
} from 'lucide-react'
import styles from './FounderDashboard.module.css'

// ── Types ──────────────────────────────────────────────────────────────────

interface FounderStats {
    users: { total: number; newToday: number; newWeek: number; newMonth: number }
    planDistribution: Array<{ plan: string; count: number }>
    signupTimeline: Array<{ date: string; count: number }>
    revenue: {
        total: number; pendingPayments: number
        byPlan: Array<{ plan: string; revenue: number; count: number }>
        timeline: Array<{ date: string; revenue: number }>
        recent: Array<{ id: string; userName: string; userEmail: string; planTier: string; billingPeriod: string; amount: number; status: string; createdAt: string }>
    }
    monitoring: { totalWebsites: number; websitesDown: number; totalBrokenLinks: number; openIncidents: number; uptimeVolume: number }
    websiteTimeline: Array<{ date: string; count: number }>
    emailStats: Array<{ status: string; count: number }>
    topCustomers: Array<{ id: string; name: string; email: string; planTier: string; createdAt: string; emailVerified: boolean; websiteCount: number; paymentCount: number }>
}

// ── Constants ──────────────────────────────────────────────────────────────

const PLAN_COLORS: Record<string, string> = {
    FREE: '#e2e8f0', STARTER: '#93c5fd', BETA: '#6ee7b7',
    SOLO: '#A3FF3F', FREELANCER: '#facc15', AGENCY: '#f97316',
    PRO_AGENCY: '#a855f7', ENTERPRISE: '#ef4444',
}

const STATUS_COLORS: Record<string, string> = {
    VERIFIED: '#A3FF3F', PENDING: '#facc15', REJECTED: '#ef4444',
    SENT: '#6ee7b7', FAILED: '#f87171', CANCELLED: '#94a3b8',
}

const NEON = '#A3FF3F'
const CHART_GRID = 'rgba(17,17,17,0.06)'

// ── Animated counter ───────────────────────────────────────────────────────

function Counter({ value, prefix = '', suffix = '', decimals = 0 }: {
    value: number; prefix?: string; suffix?: string; decimals?: number
}) {
    const [display, setDisplay] = useState(0)
    useEffect(() => {
        let start = 0
        const end = value
        const duration = 1200
        const step = 16
        const increment = end / (duration / step)
        const timer = setInterval(() => {
            start += increment
            if (start >= end) { setDisplay(end); clearInterval(timer) }
            else setDisplay(start)
        }, step)
        return () => clearInterval(timer)
    }, [value])
    return <>{prefix}{decimals ? display.toFixed(decimals) : Math.floor(display).toLocaleString()}{suffix}</>
}

// ── Stat card ──────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, color, delay = 0 }: {
    icon: React.ElementType; label: string; value: number | string
    sub?: string; color?: string; delay?: number
}) {
    return (
        <motion.div
            className={styles.statCard}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay, ease: 'easeOut' }}
        >
            <div className={styles.statIcon} style={{ background: color ? `${color}18` : undefined }}>
                <Icon size={20} style={{ color: color || '#111' }} />
            </div>
            <div className={styles.statBody}>
                <div className={styles.statValue}>
                    {typeof value === 'number'
                        ? <Counter value={value} prefix={label.toLowerCase().includes('revenue') ? '$' : ''} />
                        : value}
                </div>
                <div className={styles.statLabel}>{label}</div>
                {sub && <div className={styles.statSub}>{sub}</div>}
            </div>
        </motion.div>
    )
}

// ── Custom tooltip ─────────────────────────────────────────────────────────

const ChartTooltip = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) => {
    if (!active || !payload?.length) return null
    return (
        <div className={styles.tooltip}>
            {label && <div className={styles.tooltipLabel}>{label}</div>}
            {payload.map((p, i) => (
                <div key={i} className={styles.tooltipRow}>
                    <span className={styles.tooltipDot} style={{ background: p.color }} />
                    <span>{p.name}: <strong>{typeof p.value === 'number' && p.name.toLowerCase().includes('revenue') ? `$${p.value.toFixed(2)}` : p.value}</strong></span>
                </div>
            ))}
        </div>
    )
}

// ── Plan badge ─────────────────────────────────────────────────────────────

function PlanBadge({ plan }: { plan: string }) {
    return (
        <span className={styles.planBadge} style={{ background: `${PLAN_COLORS[plan] || '#ddd'}22`, color: PLAN_COLORS[plan] || '#555', borderColor: `${PLAN_COLORS[plan] || '#ccc'}44` }}>
            {plan}
        </span>
    )
}

// ── Status badge ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
    const color = STATUS_COLORS[status] || '#94a3b8'
    return (
        <span className={styles.statusBadge} style={{ background: `${color}22`, color, borderColor: `${color}44` }}>
            {status === 'VERIFIED' ? <CheckCircle size={11} /> : status === 'REJECTED' ? <XCircle size={11} /> : <Clock size={11} />}
            {status}
        </span>
    )
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function FounderDashboard() {
    const [data, setData] = useState<FounderStats | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'overview' | 'customers' | 'payments'>('overview')
    const [refreshing, setRefreshing] = useState(false)
    const [lastRefresh, setLastRefresh] = useState(new Date())

    const load = async (showRefresh = false) => {
        if (showRefresh) setRefreshing(true)
        else setLoading(true)
        setError(null)
        try {
            const res = await fetch('/api/founder/stats', { credentials: 'include' })
            if (res.status === 403) { setError('Access denied — admin only'); return }
            if (!res.ok) { setError('Failed to load stats'); return }
            setData(await res.json())
            setLastRefresh(new Date())
        } catch { setError('Network error') }
        finally { setLoading(false); setRefreshing(false) }
    }

    useEffect(() => { load() }, [])

    if (loading) return (
        <div className={styles.loadingState}>
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                <Zap size={32} color={NEON} />
            </motion.div>
            <p>Loading founder dashboard…</p>
        </div>
    )

    if (error) return (
        <div className={styles.errorState}>
            <ShieldCheck size={40} color="#ef4444" />
            <h2>{error}</h2>
            <button className={styles.retryBtn} onClick={() => load()}>Try again</button>
        </div>
    )

    if (!data) return null

    // ── Derived values ─────────────────────────────────────────────────────
    const mrr = data.revenue.total  // sum of verified
    const conversionRate = data.users.total > 0
        ? ((data.planDistribution.filter(p => p.plan !== 'FREE' && p.plan !== 'BETA').reduce((s, p) => s + p.count, 0) / data.users.total) * 100).toFixed(1)
        : '0'
    const uptimeHealth = data.monitoring.totalWebsites > 0
        ? (((data.monitoring.totalWebsites - data.monitoring.websitesDown) / data.monitoring.totalWebsites) * 100).toFixed(1)
        : '100'

    const tabs = [
        { id: 'overview', label: '📊 Overview' },
        { id: 'customers', label: '👥 Customers' },
        { id: 'payments', label: '💳 Payments' },
    ] as const

    return (
        <div className={styles.page}>
            {/* ── Header ── */}
            <motion.div className={styles.header} initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <div>
                    <h1 className={styles.title}>
                        <Crown size={22} color={NEON} /> Founder Dashboard
                    </h1>
                    <p className={styles.subtitle}>SilentPulse — real-time business intelligence</p>
                </div>
                <div className={styles.headerRight}>
                    <span className={styles.lastRefresh}>
                        <Activity size={11} /> Last updated {lastRefresh.toLocaleTimeString()}
                    </span>
                    <motion.button
                        className={styles.refreshBtn}
                        onClick={() => load(true)}
                        whileTap={{ scale: 0.92 }}
                        disabled={refreshing}
                    >
                        <motion.span animate={refreshing ? { rotate: 360 } : {}} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}>
                            <RefreshCw size={14} />
                        </motion.span>
                        Refresh
                    </motion.button>
                </div>
            </motion.div>

            {/* ── KPI Row ── */}
            <div className={styles.kpiGrid}>
                <StatCard icon={Users} label="Total Users" value={data.users.total} sub={`+${data.users.newToday} today · +${data.users.newWeek} this week`} color="#6366f1" delay={0} />
                <StatCard icon={DollarSign} label="Total Revenue" value={Math.round(mrr)} sub={`${data.revenue.pendingPayments} pending payments`} color={NEON} delay={0.06} />
                <StatCard icon={TrendingUp} label="Paid Conversion" value={`${conversionRate}%`} sub="Non-free/beta users" color="#f59e0b" delay={0.12} />
                <StatCard icon={Globe} label="Websites Monitored" value={data.monitoring.totalWebsites} sub={`${data.monitoring.websitesDown} currently down`} color="#3b82f6" delay={0.18} />
                <StatCard icon={Activity} label="Platform Uptime" value={`${uptimeHealth}%`} sub={`${data.monitoring.openIncidents} open incidents`} color="#10b981" delay={0.24} />
                <StatCard icon={Link2} label="Broken Links" value={data.monitoring.totalBrokenLinks} sub="Unresolved across all sites" color="#f97316" delay={0.3} />
                <StatCard icon={Mail} label="Signups This Month" value={data.users.newMonth} sub="Last 30 days" color="#8b5cf6" delay={0.36} />
                <StatCard icon={AlertTriangle} label="Uptime Checks (7d)" value={data.monitoring.uptimeVolume} sub="Total monitoring events" color="#ec4899" delay={0.42} />
            </div>

            {/* ── Tabs ── */}
            <div className={styles.tabs}>
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        className={`${styles.tab} ${activeTab === t.id ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab(t.id)}
                    >
                        {t.label}
                        {activeTab === t.id && <motion.span className={styles.tabUnderline} layoutId="tab-underline" />}
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">
                {/* ── OVERVIEW TAB ── */}
                {activeTab === 'overview' && (
                    <motion.div key="overview" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}>
                        <div className={styles.chartsGrid}>
                            {/* Signup Timeline */}
                            <div className={`${styles.chartCard} ${styles.wide}`}>
                                <div className={styles.chartTitle}><TrendingUp size={15} /> User Signups — Last 30 Days</div>
                                <ResponsiveContainer width="100%" height={220}>
                                    <AreaChart data={data.signupTimeline} margin={{ top: 4, right: 12, left: -20, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="signupGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={NEON} stopOpacity={0.3} />
                                                <stop offset="95%" stopColor={NEON} stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                                        <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} stroke="#ccc" />
                                        <YAxis tick={{ fontSize: 10 }} stroke="#ccc" allowDecimals={false} />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Area type="monotone" dataKey="count" name="Signups" stroke={NEON} strokeWidth={2} fill="url(#signupGrad)" dot={false} activeDot={{ r: 4 }} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Revenue Timeline */}
                            <div className={`${styles.chartCard} ${styles.wide}`}>
                                <div className={styles.chartTitle}><DollarSign size={15} /> Revenue — Last 30 Days</div>
                                <ResponsiveContainer width="100%" height={220}>
                                    <AreaChart data={data.revenue.timeline} margin={{ top: 4, right: 12, left: -8, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                                        <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} stroke="#ccc" />
                                        <YAxis tick={{ fontSize: 10 }} stroke="#ccc" tickFormatter={(v) => `$${v}`} />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#6366f1" strokeWidth={2} fill="url(#revGrad)" dot={false} activeDot={{ r: 4 }} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Plan Distribution */}
                            <div className={styles.chartCard}>
                                <div className={styles.chartTitle}><Crown size={15} /> Plan Distribution</div>
                                <ResponsiveContainer width="100%" height={220}>
                                    <PieChart>
                                        <Pie data={data.planDistribution} cx="50%" cy="50%" outerRadius={86} innerRadius={44} dataKey="count" nameKey="plan" paddingAngle={2}>
                                            {data.planDistribution.map((entry) => (
                                                <Cell key={entry.plan} fill={PLAN_COLORS[entry.plan] || '#ddd'} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(v: unknown, n: unknown) => [`${(v as number)?.toFixed ? (v as number).toFixed(0) + ' users' : v}`, String(n)]} />
                                        <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{ fontSize: 11 }}>{v}</span>} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Revenue by Plan */}
                            <div className={styles.chartCard}>
                                <div className={styles.chartTitle}><DollarSign size={15} /> Revenue by Plan</div>
                                <ResponsiveContainer width="100%" height={220}>
                                    <BarChart data={data.revenue.byPlan} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                                        <XAxis dataKey="plan" tick={{ fontSize: 10 }} stroke="#ccc" />
                                        <YAxis tick={{ fontSize: 10 }} stroke="#ccc" tickFormatter={(v) => `$${v}`} />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Bar dataKey="revenue" name="Revenue" radius={[6, 6, 0, 0]}>
                                            {data.revenue.byPlan.map((entry) => (
                                                <Cell key={entry.plan} fill={PLAN_COLORS[entry.plan] || '#6366f1'} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Website Growth */}
                            <div className={styles.chartCard}>
                                <div className={styles.chartTitle}><Globe size={15} /> Websites Added — Last 30 Days</div>
                                <ResponsiveContainer width="100%" height={220}>
                                    <BarChart data={data.websiteTimeline} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                                        <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} stroke="#ccc" />
                                        <YAxis tick={{ fontSize: 10 }} stroke="#ccc" allowDecimals={false} />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Bar dataKey="count" name="Websites" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Email Campaign Stats */}
                            <div className={styles.chartCard}>
                                <div className={styles.chartTitle}><Mail size={15} /> Email Campaigns</div>
                                <ResponsiveContainer width="100%" height={220}>
                                    <PieChart>
                                        <Pie data={data.emailStats} cx="50%" cy="50%" outerRadius={86} innerRadius={44} dataKey="count" nameKey="status" paddingAngle={3}>
                                            {data.emailStats.map((entry) => (
                                                <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#94a3b8'} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(v: unknown, n: unknown) => [`${v}`, String(n)]} />
                                        <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{ fontSize: 11 }}>{v}</span>} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Monitoring Health Strip */}
                        <motion.div className={styles.healthStrip} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                            <div className={styles.healthTitle}><Activity size={14} /> Platform Health</div>
                            <div className={styles.healthItems}>
                                {[
                                    { label: 'Websites Up', value: `${data.monitoring.totalWebsites - data.monitoring.websitesDown}/${data.monitoring.totalWebsites}`, good: data.monitoring.websitesDown === 0 },
                                    { label: 'Open Incidents', value: data.monitoring.openIncidents, good: data.monitoring.openIncidents === 0 },
                                    { label: 'Broken Links', value: data.monitoring.totalBrokenLinks, good: data.monitoring.totalBrokenLinks === 0 },
                                    { label: 'Pending Payments', value: data.revenue.pendingPayments, good: data.revenue.pendingPayments === 0 },
                                ].map((h) => (
                                    <div key={h.label} className={`${styles.healthItem} ${h.good ? styles.healthGood : styles.healthBad}`}>
                                        {h.good ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                                        <div>
                                            <div className={styles.healthValue}>{h.value}</div>
                                            <div className={styles.healthLabel}>{h.label}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </motion.div>
                )}

                {/* ── CUSTOMERS TAB ── */}
                {activeTab === 'customers' && (
                    <motion.div key="customers" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}>
                        <div className={styles.tableCard}>
                            <div className={styles.tableHeader}>
                                <div className={styles.chartTitle}><Users size={15} /> All Customers ({data.topCustomers.length})</div>
                            </div>
                            <div className={styles.tableWrapper}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>Customer</th>
                                            <th>Plan</th>
                                            <th>Websites</th>
                                            <th>Payments</th>
                                            <th>Verified</th>
                                            <th>Joined</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.topCustomers.map((c, i) => (
                                            <motion.tr
                                                key={c.id}
                                                initial={{ opacity: 0, x: -8 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: i * 0.03 }}
                                            >
                                                <td>
                                                    <div className={styles.customerCell}>
                                                        <div className={styles.customerAvatar}>
                                                            {(c.name || c.email).slice(0, 2).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div className={styles.customerName}>{c.name || '—'}</div>
                                                            <div className={styles.customerEmail}>{c.email}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td><PlanBadge plan={c.planTier} /></td>
                                                <td><span className={styles.numBadge}>{c.websiteCount}</span></td>
                                                <td><span className={styles.numBadge}>{c.paymentCount}</span></td>
                                                <td>
                                                    {c.emailVerified
                                                        ? <span className={styles.verifiedChip}><CheckCircle size={11} /> Yes</span>
                                                        : <span className={styles.unverifiedChip}><XCircle size={11} /> No</span>}
                                                </td>
                                                <td className={styles.dateCell}>{new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}</td>
                                            </motion.tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* ── PAYMENTS TAB ── */}
                {activeTab === 'payments' && (
                    <motion.div key="payments" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}>
                        <div className={styles.tableCard}>
                            <div className={styles.tableHeader}>
                                <div className={styles.chartTitle}><DollarSign size={15} /> Recent Payments</div>
                                <div className={styles.revenueSummary}>
                                    Total Verified: <strong>${data.revenue.total.toFixed(2)}</strong>
                                    <span className={styles.pending}>{data.revenue.pendingPayments} pending <ArrowUpRight size={12} /></span>
                                </div>
                            </div>
                            <div className={styles.tableWrapper}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>Customer</th>
                                            <th>Plan</th>
                                            <th>Billing</th>
                                            <th>Amount</th>
                                            <th>Status</th>
                                            <th>Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.revenue.recent.map((p, i) => (
                                            <motion.tr
                                                key={p.id}
                                                initial={{ opacity: 0, x: -8 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: i * 0.04 }}
                                            >
                                                <td>
                                                    <div className={styles.customerCell}>
                                                        <div className={styles.customerAvatar}>
                                                            {(p.userName || p.userEmail).slice(0, 2).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div className={styles.customerName}>{p.userName}</div>
                                                            <div className={styles.customerEmail}>{p.userEmail}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td><PlanBadge plan={p.planTier} /></td>
                                                <td><span className={styles.billingChip}>{p.billingPeriod}</span></td>
                                                <td className={styles.amountCell}>${p.amount.toFixed(2)}</td>
                                                <td><StatusBadge status={p.status} /></td>
                                                <td className={styles.dateCell}>{new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}</td>
                                            </motion.tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
