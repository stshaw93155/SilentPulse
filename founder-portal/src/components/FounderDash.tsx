'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import {
    StatsUpSquare, Community, DollarCircle, Server, Settings, Flash, FlashOff,
    Search, Bell, ArrowRight, Download, RefreshDouble, Eye, Filter,
    WarningTriangle, CheckCircle, XmarkCircle, Megaphone, Plus,
    Crown, PeaceHand, Globe, NavArrowRight, MoreHoriz, SidebarCollapse,
    SidebarExpand,
} from 'iconoir-react'

import { StatCard } from './ui/StatCard'
import { PlanBadge, StatusBadge, CountBadge } from './ui/Badge'
import { Toggle } from './ui/Toggle'
import { ConfirmModal } from './ui/Modal'
import { UserDrawer } from './ui/Drawer'
import { ActivityFeed } from './ActivityFeed'
import { WorkerCard, WorkerData } from './WorkerCard'
import { MRRChart } from './MRRChart'
import { GaugeChart } from './GaugeChart'

import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend,
} from 'recharts'

import styles from './FounderDash.module.css'

/* ─── Constants ─── */
const PLAN_PRICES: Record<string, number> = {
    FREE: 0, BETA: 0, STARTER: 299, SOLO: 499,
    FREELANCER: 799, AGENCY: 1999, PRO_AGENCY: 3999, ENTERPRISE: 9999,
}
const PLAN_COLORS: Record<string, string> = {
    FREE: '#9CA3AF', BETA: '#0891b2', STARTER: '#3b82f6',
    SOLO: '#8b5cf6', FREELANCER: '#06b6d4', AGENCY: '#16a34a',
    PRO_AGENCY: '#d97706', ENTERPRISE: '#7c3aed',
}
const fmt = (n: number) => n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1)}k` : `₹${n}`
const fmtDate = (s: string) => new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
const timeAgo = (iso: string) => {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
    if (s < 60) return `${s}s ago`
    const m = Math.floor(s / 60)
    if (m < 60) return `${m}m ago`
    return `${Math.floor(m / 60)}h ago`
}

type TabId = 'overview' | 'users' | 'revenue' | 'system' | 'actions'

interface UserRow {
    id: string; email: string; name: string | null; planTier: string
    websiteCount: number; createdAt: string; suspendedAt: string | null; mrr: number
}
interface KillSwitch { key: string; label: string; enabled: boolean }
interface CouponRow {
    id: string; code: string; type: string; value: number
    usageLimit: number | null; usedCount: number; isActive: boolean
}

/* ─── Sidebar NavItem ─── */
function NavItem({
    id, label, icon: Icon, active, badge, badgeVariant, onClick,
}: {
    id: TabId; label: string; icon: React.ComponentType<{ width?: number; height?: number; strokeWidth?: number }>
    active: boolean; badge?: number; badgeVariant?: 'red' | 'green' | 'amber'; onClick: () => void
}) {
    return (
        <button
            className={`${styles.navItem} ${active ? styles.navItemActive : ''}`}
            onClick={onClick}
            title={label}
        >
            <Icon width={16} height={16} strokeWidth={1.5} />
            <span className={styles.navLabel}>{label}</span>
            {badge !== undefined && badge > 0 && (
                <CountBadge count={badge} variant={badgeVariant ?? 'red'} />
            )}
        </button>
    )
}

/* ─── Main Component ─── */
export default function FounderDash({ email }: { email: string }) {
    const [activeTab, setActiveTab] = useState<TabId>('overview')
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [overviewData, setOverviewData] = useState<Record<string, unknown> | null>(null)
    const [activity, setActivity] = useState<{ id: string; message: string; detail: string; time: string; color: string }[]>([])
    const [users, setUsers] = useState<UserRow[]>([])
    const [usersTotal, setUsersTotal] = useState(0)
    const [userPage, setUserPage] = useState(1)
    const [search, setSearch] = useState('')
    const [planFilter, setPlanFilter] = useState('ALL')
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [selectedUser, setSelectedUser] = useState<string | null>(null)
    const [revenueData, setRevenueData] = useState<Record<string, unknown> | null>(null)
    const [payments, setPayments] = useState<Record<string, unknown>[]>([])
    const [paymentFilter, setPaymentFilter] = useState('ALL')
    const [coupons, setCoupons] = useState<CouponRow[]>([])
    const [systemData, setSystemData] = useState<Record<string, unknown> | null>(null)
    const [killSwitches, setKillSwitches] = useState<KillSwitch[]>([])
    const [announceSubject, setAnnounceSubject] = useState('')
    const [announceBody, setAnnounceBody] = useState('')
    const [announceRecipients, setAnnounceRecipients] = useState('ALL')
    const [announceSent, setAnnounceSent] = useState<string | null>(null)
    const [confirmSwitch, setConfirmSwitch] = useState<KillSwitch | null>(null)
    const [newCoupon, setNewCoupon] = useState({ code: '', type: 'PERCENTAGE', value: 10, usageLimit: '' })
    const [triggerUrl, setTriggerUrl] = useState('')
    const [loading, setLoading] = useState(true)
    const [toast, setToast] = useState('')
    const activityTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

    /* ── Data loaders ── */
    const loadOverview = useCallback(async () => {
        const r = await fetch('/api/stats')
        if (r.ok) setOverviewData(await r.json())
        setLoading(false)
    }, [])

    const loadActivity = useCallback(async () => {
        const r = await fetch('/api/activity')
        if (r.ok) setActivity((await r.json()).events)
    }, [])

    const loadUsers = useCallback(async () => {
        const qs = new URLSearchParams({ search, plan: planFilter, status: statusFilter, page: String(userPage) })
        const r = await fetch(`/api/users?${qs}`)
        if (r.ok) { const d = await r.json(); setUsers(d.users); setUsersTotal(d.total) }
    }, [search, planFilter, statusFilter, userPage])

    const loadRevenue = useCallback(async () => {
        const [rev, pay] = await Promise.all([
            fetch('/api/revenue').then(r => r.json()),
            fetch(`/api/payments?status=${paymentFilter}`).then(r => r.json()),
        ])
        setRevenueData(rev); setPayments(pay.payments)
        const coup = await fetch('/api/coupons').then(r => r.json())
        setCoupons(coup.coupons)
    }, [paymentFilter])

    const loadSystem = useCallback(async () => {
        const [sys, ks] = await Promise.all([
            fetch('/api/system').then(r => r.json()),
            fetch('/api/killswitches').then(r => r.json()),
        ])
        setSystemData(sys); setKillSwitches(ks.switches)
    }, [])

    useEffect(() => { loadOverview(); loadActivity() }, [loadOverview, loadActivity])
    useEffect(() => {
        activityTimerRef.current = setInterval(loadActivity, 20000)
        return () => { if (activityTimerRef.current) clearInterval(activityTimerRef.current) }
    }, [loadActivity])
    useEffect(() => { if (activeTab === 'users') loadUsers() }, [activeTab, loadUsers])
    useEffect(() => { if (activeTab === 'revenue') loadRevenue() }, [activeTab, loadRevenue])
    useEffect(() => { if (activeTab === 'system' || activeTab === 'actions') loadSystem() }, [activeTab, loadSystem])

    /* ── Derived values ── */
    const stats = overviewData
    const mrr = stats
        ? ((stats.planDistribution as Array<{ plan: string; count: number }>).reduce((s, p) => s + (PLAN_PRICES[p.plan] ?? 0) * p.count, 0))
        : 0
    const payingCount = stats
        ? ((stats.planDistribution as Array<{ plan: string; count: number }>).filter(p => !['FREE', 'BETA'].includes(p.plan)).reduce((s, p) => s + p.count, 0))
        : 0

    /* ── Sites down count for badge ── */
    const sitesDownCount = stats ? (stats.monitoring as Record<string, number>).websitesDown : 0

    /* ── System health % ── */
    const workers = systemData ? (systemData.workers as WorkerData[]) : []
    const workersOnline = workers.filter(w => w.status === 'running' || w.status === 'idle').length
    const healthPct = workers.length > 0
        ? Math.round((workersOnline / workers.length) * 100)
        : 100
    const queueBacklog = systemData ? ((systemData.stats24h as Record<string, number>)?.queueBacklog ?? 0) : 0

    /* ─────────────────────────── LOADING ─────────────────────────── */
    if (loading) return (
        <div className={styles.loadingState}>
            <div className={styles.loadingSpinner} />
            <p className={styles.loadingText}>Loading founder portal…</p>
        </div>
    )

    /* ─────────────────────────── SHELL ─────────────────────────── */
    return (
        <div className={styles.appShell}>
            {/* ── SIDEBAR ── */}
            <aside className={`${styles.sidebar} ${sidebarCollapsed ? styles.sidebarCollapsed : ''}`}>
                {/* Logo */}
                <div className={styles.sidebarTop}>
                    <div className={styles.logo}>
                        <div className={styles.logoMark}>
                            <Crown width={14} height={14} strokeWidth={1.5} color="#fff" />
                        </div>
                        {!sidebarCollapsed && (
                            <div className={styles.logoText}>
                                <span className={styles.logoName}>SilentPulse</span>
                                <span className={styles.logoBadge}>FOUNDER</span>
                            </div>
                        )}
                    </div>
                    <button className={styles.collapseBtn} onClick={() => setSidebarCollapsed(s => !s)}>
                        {sidebarCollapsed
                            ? <SidebarExpand width={16} height={16} strokeWidth={1.5} />
                            : <SidebarCollapse width={16} height={16} strokeWidth={1.5} />
                        }
                    </button>
                </div>

                {/* Greeting */}
                {!sidebarCollapsed && (
                    <div className={styles.greeting}>
                        <div className={styles.greetingLine1}>Welcome back,</div>
                        <div className={styles.greetingLine2}>Founder 👋</div>
                    </div>
                )}

                {/* Navigation */}
                <nav className={styles.nav}>
                    {!sidebarCollapsed && <div className={styles.navSection}>MONITOR</div>}
                    <NavItem id="overview" label="Overview" icon={StatsUpSquare} active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
                    <NavItem id="users" label="Users" icon={Community} active={activeTab === 'users'} onClick={() => setActiveTab('users')} badge={stats ? (stats.users as Record<string, number>).total : 0} badgeVariant="green" />
                    <NavItem id="revenue" label="Revenue" icon={DollarCircle} active={activeTab === 'revenue'} onClick={() => setActiveTab('revenue')} />

                    {!sidebarCollapsed && <div className={styles.navSection}>MANAGE</div>}
                    <NavItem id="system" label="System Health" icon={Server} active={activeTab === 'system'} onClick={() => setActiveTab('system')} badge={sitesDownCount} badgeVariant="red" />
                    <NavItem id="actions" label="Actions" icon={Settings} active={activeTab === 'actions'} onClick={() => setActiveTab('actions')} />
                </nav>

                {/* User card at bottom */}
                <div className={styles.sidebarBottom}>
                    <div className={styles.sidebarDivider} />
                    {!sidebarCollapsed ? (
                        <div className={styles.userCard}>
                            <div className={styles.userAvatar}>{email.slice(0, 2).toUpperCase()}</div>
                            <div className={styles.userInfo}>
                                <div className={styles.userRole}>Founder</div>
                                <div className={styles.userEmail}>{email}</div>
                            </div>
                            <button className={styles.menuBtn}><MoreHoriz width={14} height={14} strokeWidth={1.5} /></button>
                        </div>
                    ) : (
                        <div className={styles.userAvatarCollapsed}>{email.slice(0, 2).toUpperCase()}</div>
                    )}
                </div>
            </aside>

            {/* ── MAIN ── */}
            <main className={styles.main}>
                {/* TOP BAR */}
                <header className={styles.topBar}>
                    <div className={styles.breadcrumb}>
                        <span className={styles.breadcrumbRoot}>SilentPulse</span>
                        <NavArrowRight width={12} height={12} strokeWidth={1.5} />
                        <span className={styles.breadcrumbCurrent}>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</span>
                    </div>

                    <div className={styles.topSearch}>
                        <Search width={13} height={13} strokeWidth={1.5} />
                        <input className={styles.topSearchInput} placeholder='Search users, revenue, actions…' />
                        <span className={styles.searchHint}>⌘K</span>
                    </div>

                    <div className={styles.topActions}>
                        <button className={styles.iconBtn} title="Notifications">
                            <Bell width={16} height={16} strokeWidth={1.5} />
                            {sitesDownCount > 0 && <span className={styles.notifDot} />}
                        </button>
                        <button
                            className={styles.refreshIconBtn}
                            onClick={() => { loadOverview(); loadActivity(); showToast('Refreshed') }}
                            title="Refresh"
                        >
                            <RefreshDouble width={16} height={16} strokeWidth={1.5} />
                        </button>
                        <div className={styles.topDivider} />
                        <a href="http://localhost:3000/dashboard" className={styles.exitBtn}>
                            <ArrowRight width={13} height={13} strokeWidth={1.5} />
                            Dashboard
                        </a>
                    </div>
                </header>

                {/* Toast */}
                {toast && (
                    <div className={styles.toast} onClick={() => setToast('')}>{toast}</div>
                )}

                {/* ── Page content ── */}
                <div className={styles.pageContent}>

                    {/* ═══════════════ OVERVIEW ═══════════════ */}
                    {activeTab === 'overview' && stats && (
                        <div className={styles.tabContent}>
                            {/* Page header */}
                            <div className={styles.pageHeader}>
                                <div>
                                    <h1 className={styles.pageTitle}>Overview</h1>
                                    <p className={styles.pageSubtitle}>Real-time platform health · {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                                </div>
                                <div className={styles.pageActions}>
                                    <button className={styles.ghostBtn} onClick={() => fetch('/api/cron/ssl-check', { method: 'POST' }).then(() => showToast('SSL checks triggered'))}>
                                        <Server width={13} height={13} strokeWidth={1.5} /> SSL Checks
                                    </button>
                                    <button className={styles.ghostBtn} onClick={async () => {
                                        const u = await fetch('/api/users?page=1&limit=1000').then(r => r.json())
                                        const csv = 'Email,Name,Plan,Joined\n' + (u.users as UserRow[]).map((u: UserRow) => `${u.email},${u.name ?? ''},${u.planTier},${u.createdAt.slice(0, 10)}`).join('\n')
                                        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv])); a.download = 'users.csv'; a.click()
                                    }}>
                                        <Download width={13} height={13} strokeWidth={1.5} /> Export CSV
                                    </button>
                                </div>
                            </div>

                            {/* ── ROW 1: Compact KPI Strip (7 metrics in a horizontal card) ── */}
                            <div className={styles.kpiStrip}>
                                {[
                                    { label: 'Total Users', val: (stats.users as Record<string, number>).total, color: 'var(--text-primary)' },
                                    { label: 'Paying', val: payingCount, color: 'var(--green)' },
                                    { label: 'Free', val: (stats.users as Record<string, number>).total - payingCount, color: 'var(--text-muted)' },
                                    { label: 'MRR', val: fmt(mrr), color: 'var(--green)' },
                                    { label: 'ARR', val: fmt(mrr * 12), color: 'var(--cyan)' },
                                    { label: 'Sites', val: (stats.monitoring as Record<string, number>).totalWebsites, color: 'var(--text-primary)' },
                                    { label: 'Down', val: sitesDownCount, color: sitesDownCount > 0 ? 'var(--red)' : 'var(--green)' },
                                    { label: 'Health', val: `${healthPct}%`, color: healthPct >= 90 ? 'var(--green)' : healthPct >= 70 ? 'var(--amber)' : 'var(--red)' },
                                ].map((item, i) => (
                                    <div key={item.label} className={styles.kpiStripItem} style={{ animationDelay: `${i * 30}ms` }}>
                                        <div className={styles.kpiStripLabel}>{item.label}</div>
                                        <div className={styles.kpiStripVal} style={{ color: item.color }}>{item.val}</div>
                                    </div>
                                ))}
                            </div>

                            {/* ── ROW 2: Big KPI Cards (4 featured cards) ── */}
                            <div className={styles.kpiGrid4}>
                                <StatCard title="Total Users" value={(stats.users as Record<string, number>).total} icon={<Community width={16} height={16} strokeWidth={1.5} />} animDelay={0}
                                    sub={`${payingCount} paying · ${(stats.users as Record<string, number>).total - payingCount} free`} />
                                <StatCard title="Monthly Revenue" value={fmt(mrr)} icon={<DollarCircle width={16} height={16} strokeWidth={1.5} />} animDelay={40} color="var(--green)"
                                    sub={`ARR: ${fmt(mrr * 12)}`} />
                                <StatCard title="Sites Monitored" value={(stats.monitoring as Record<string, number>).totalWebsites} icon={<Globe width={16} height={16} strokeWidth={1.5} />} animDelay={80}
                                    sub={sitesDownCount === 0 ? '✓ All operational' : `⚠ ${sitesDownCount} down`} color={sitesDownCount > 0 ? 'var(--red)' : 'var(--text-primary)'} />
                                <StatCard title="System Health" value={`${healthPct}%`} icon={<Server width={16} height={16} strokeWidth={1.5} />} animDelay={120}
                                    color={healthPct >= 90 ? 'var(--green)' : healthPct >= 70 ? 'var(--amber)' : 'var(--red)'}
                                    sub={`${workersOnline}/${workers.length} workers active`} />
                            </div>

                            {/* ── ROW 3: Dense 3-column grid ── */}
                            <div className={styles.denseGrid3}>

                                {/* LEFT COL: Signup chart + Revenue by plan list */}
                                <div className={styles.denseCol}>
                                    <MRRChart
                                        data={stats.signupTimeline as Array<{ date: string; count: number }>}
                                        title="User Signups — 30 Days"
                                        color="#FF4D6D"
                                        dataKey="count"
                                        dataLabel="Signups"
                                    />

                                    {/* Revenue by plan list */}
                                    <div className={styles.chartCard}>
                                        <div className={styles.chartCardHeader}>
                                            <span className={styles.chartTitle}><DollarCircle width={13} height={13} strokeWidth={1.5} /> Revenue by Plan</span>
                                        </div>
                                        <div className={styles.planList}>
                                            {(stats.planDistribution as Array<{ plan: string; count: number }>)
                                                .filter(p => p.count > 0)
                                                .sort((a, b) => (PLAN_PRICES[b.plan] ?? 0) * b.count - (PLAN_PRICES[a.plan] ?? 0) * a.count)
                                                .map(p => {
                                                    const rev = (PLAN_PRICES[p.plan] ?? 0) * p.count
                                                    const totalRev = Math.max(1, mrr)
                                                    const pct = Math.round((rev / totalRev) * 100)
                                                    const c = PLAN_COLORS[p.plan] ?? '#9CA3AF'
                                                    return (
                                                        <div key={p.plan} className={styles.planRow}>
                                                            <div className={styles.planDot} style={{ background: c }} />
                                                            <div className={styles.planInfo}>
                                                                <div className={styles.planTopRow}>
                                                                    <PlanBadge plan={p.plan} />
                                                                    <span className={styles.planCount}>{p.count} users</span>
                                                                    <span className={styles.planRev}>{rev > 0 ? fmt(rev) : 'Free'}</span>
                                                                </div>
                                                                <div className={styles.planTrack}>
                                                                    <div className={styles.planFill} style={{ width: `${pct}%`, background: c }} />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )
                                                })}
                                        </div>
                                    </div>
                                </div>

                                {/* MIDDLE COL: Plan donut + user breakdown stats */}
                                <div className={styles.denseCol}>
                                    <div className={styles.chartCard}>
                                        <div className={styles.chartCardHeader}>
                                            <span className={styles.chartTitle}>Plan Distribution</span>
                                        </div>
                                        <ResponsiveContainer width="100%" height={180}>
                                            <PieChart>
                                                <Pie data={stats.planDistribution as unknown[]} cx="50%" cy="50%" outerRadius={70} innerRadius={35} dataKey="count" nameKey="plan" paddingAngle={3}>
                                                    {(stats.planDistribution as Array<{ plan: string; count: number }>).map(e => <Cell key={e.plan} fill={PLAN_COLORS[e.plan] ?? '#ddd'} />)}
                                                </Pie>
                                                <Tooltip formatter={(v, name) => [`${v} users`, name]} />
                                                <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{v}</span>} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>

                                    {/* User breakdown stats card */}
                                    <div className={styles.chartCard}>
                                        <div className={styles.chartCardHeader}>
                                            <span className={styles.chartTitle}><Community width={13} height={13} strokeWidth={1.5} /> User Breakdown</span>
                                        </div>
                                        <div className={styles.breakdownGrid}>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal}>{(stats.users as Record<string, number>).total}</div>
                                                <div className={styles.breakdownLabel}>Total</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal} style={{ color: 'var(--green)' }}>{payingCount}</div>
                                                <div className={styles.breakdownLabel}>Paying</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal} style={{ color: 'var(--cyan)' }}>{(stats.users as Record<string, number>).verifiedEmails ?? 0}</div>
                                                <div className={styles.breakdownLabel}>Verified</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal} style={{ color: 'var(--amber)' }}>{(stats.users as Record<string, number>).newThisMonth ?? 0}</div>
                                                <div className={styles.breakdownLabel}>New/Month</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal} style={{ color: 'var(--red)' }}>{(stats.users as Record<string, number>).suspended ?? 0}</div>
                                                <div className={styles.breakdownLabel}>Suspended</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal}>{(stats.users as Record<string, number>).inactive ?? 0}</div>
                                                <div className={styles.breakdownLabel}>Inactive</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Site stats */}
                                    <div className={styles.chartCard}>
                                        <div className={styles.chartCardHeader}>
                                            <span className={styles.chartTitle}><Globe width={13} height={13} strokeWidth={1.5} /> Monitoring Overview</span>
                                        </div>
                                        <div className={styles.breakdownGrid}>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal}>{(stats.monitoring as Record<string, number>).totalWebsites}</div>
                                                <div className={styles.breakdownLabel}>Total Sites</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal} style={{ color: sitesDownCount > 0 ? 'var(--red)' : 'var(--green)' }}>{sitesDownCount}</div>
                                                <div className={styles.breakdownLabel}>Down Now</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal} style={{ color: 'var(--green)' }}>{(stats.monitoring as Record<string, number>).totalWebsites - sitesDownCount}</div>
                                                <div className={styles.breakdownLabel}>Up</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal}>{(stats.monitoring as Record<string, number>).checksToday?.toLocaleString() ?? '—'}</div>
                                                <div className={styles.breakdownLabel}>Checks Today</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal}>{(stats.monitoring as Record<string, number>).sslExpiringSoon ?? 0}</div>
                                                <div className={styles.breakdownLabel}>SSL Expiring</div>
                                            </div>
                                            <div className={styles.breakdownItem}>
                                                <div className={styles.breakdownVal} style={{ color: 'var(--cyan)' }}>{workersOnline}/{workers.length}</div>
                                                <div className={styles.breakdownLabel}>Workers</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* RIGHT COL: Activity feed always visible + system worker mini status */}
                                <div className={styles.denseCol}>
                                    <ActivityFeed initialEvents={activity} />

                                    {/* Worker quick status */}
                                    <div className={styles.chartCard}>
                                        <div className={styles.chartCardHeader}>
                                            <span className={styles.chartTitle}><Server width={13} height={13} strokeWidth={1.5} /> Worker Status</span>
                                            <span className={styles.healthPct} style={{ color: healthPct >= 90 ? 'var(--green)' : 'var(--amber)' }}>{healthPct}%</span>
                                        </div>
                                        {workers.length === 0
                                            ? <div className={styles.workerEmpty}>No worker data</div>
                                            : workers.map(w => {
                                                const isOn = w.status === 'running' || w.status === 'idle'
                                                return (
                                                    <div key={w.name} className={styles.workerRow}>
                                                        <div className={styles.workerDot} style={{ background: isOn ? 'var(--green)' : 'var(--red)' }} />
                                                        <span className={styles.workerName}>{w.name}</span>
                                                        <span className={styles.workerStatus} style={{ color: isOn ? 'var(--green)' : 'var(--red)' }}>{w.status}</span>
                                                        <span className={styles.workerChecks}>{w.checksToday?.toLocaleString()}</span>
                                                    </div>
                                                )
                                            })
                                        }
                                    </div>

                                    {sitesDownCount > 0 && (
                                        <div className={styles.alertCard}>
                                            <XmarkCircle width={15} height={15} strokeWidth={1.5} color="var(--red)" />
                                            <span><strong>{sitesDownCount}</strong> site(s) currently unreachable</span>
                                        </div>
                                    )}
                                    {sitesDownCount === 0 && (
                                        <div className={styles.allClearCard}>
                                            <CheckCircle width={15} height={15} strokeWidth={1.5} color="var(--green)" />
                                            <span>All sites operational</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* ── ROW 4: Recent signups mini-table ── */}
                            <div className={styles.tableCard}>
                                <div className={styles.tableCardHeader}>
                                    <span className={styles.tableTitle}><Community width={14} height={14} strokeWidth={1.5} /> Recent Signups</span>
                                    <button className={styles.ghostBtn} onClick={() => setActiveTab('users')}>View all users →</button>
                                </div>
                                <div className={styles.tableWrapper}>
                                    <table className={styles.table}>
                                        <thead>
                                            <tr><th>User</th><th>Plan</th><th>Sites</th><th>MRR</th><th>Joined</th><th>Status</th></tr>
                                        </thead>
                                        <tbody>
                                            {users.slice(0, 8).map(u => (
                                                <tr key={u.id}>
                                                    <td>
                                                        <div className={styles.userCell}>
                                                            <div className={styles.userCellAvatar}>{(u.name ?? u.email).slice(0, 2).toUpperCase()}</div>
                                                            <div>
                                                                <div className={styles.userCellName}>{u.name ?? '—'}</div>
                                                                <div className={styles.userCellEmail}>{u.email}</div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td><PlanBadge plan={u.planTier} /></td>
                                                    <td><span className={styles.numPill}>{u.websiteCount}</span></td>
                                                    <td className={styles.mono}>{u.mrr ? fmt(u.mrr) : '—'}</td>
                                                    <td className={styles.muted}>{fmtDate(u.createdAt)}</td>
                                                    <td><StatusBadge status={u.suspendedAt ? 'suspended' : 'active'} /></td>
                                                </tr>
                                            ))}
                                            {users.length === 0 && (
                                                <tr><td colSpan={6} className={styles.empty}>Loading users…</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                        </div>
                    )}

                    {/* ═══════════════ USERS ═══════════════ */}
                    {
                        activeTab === 'users' && (
                            <div className={styles.tabContent}>
                                {selectedUser && (
                                    <UserDrawer userId={selectedUser} onClose={() => setSelectedUser(null)} onAction={() => { loadUsers(); setSelectedUser(null) }} />
                                )}
                                <div className={styles.pageHeader}>
                                    <div>
                                        <h1 className={styles.pageTitle}>Users</h1>
                                        <p className={styles.pageSubtitle}>{usersTotal} registered accounts</p>
                                    </div>
                                    <button className={styles.ghostBtn} onClick={async () => {
                                        const u = await fetch('/api/users?page=1&limit=1000').then(r => r.json())
                                        const csv = 'Email,Name,Plan,Joined\n' + (u.users as UserRow[]).map((u: UserRow) => `${u.email},${u.name ?? ''},${u.planTier},${u.createdAt.slice(0, 10)}`).join('\n')
                                        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv])); a.download = 'users.csv'; a.click()
                                    }}>
                                        <Download width={13} height={13} strokeWidth={1.5} /> Export CSV
                                    </button>
                                </div>

                                {/* Filter bar */}
                                <div className={styles.filterBar}>
                                    <div className={styles.searchWrap}>
                                        <Search width={13} height={13} strokeWidth={1.5} />
                                        <input className={styles.searchInput} placeholder="Search by name or email…" value={search} onChange={e => { setSearch(e.target.value); setUserPage(1) }} />
                                    </div>
                                    <div className={styles.filterGroup}>
                                        <Filter width={13} height={13} strokeWidth={1.5} />
                                        <select className={styles.filterSelect} value={planFilter} onChange={e => { setPlanFilter(e.target.value); setUserPage(1) }}>
                                            <option value="ALL">All Plans</option>
                                            {['FREE', 'STARTER', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE', 'BETA'].map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                        <select className={styles.filterSelect} value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setUserPage(1) }}>
                                            <option value="ALL">All Status</option>
                                            <option value="PAYING">Paying</option>
                                            <option value="FREE">Free</option>
                                            <option value="BETA">Beta</option>
                                            <option value="SUSPENDED">Suspended</option>
                                            <option value="INACTIVE">Inactive (14d)</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Users table */}
                                <div className={styles.tableCard}>
                                    <div className={styles.tableCardHeader}>
                                        <span className={styles.tableTitle}>All Users</span>
                                        <span className={styles.tableCount}>{usersTotal} total</span>
                                    </div>
                                    <div className={styles.tableWrapper}>
                                        <table className={styles.table}>
                                            <thead>
                                                <tr>
                                                    <th>User</th><th>Plan</th><th>Status</th>
                                                    <th>Sites</th><th>Joined</th><th>MRR</th><th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {users.map(u => (
                                                    <tr key={u.id} className={u.suspendedAt ? styles.rowSuspended : ''}>
                                                        <td>
                                                            <div className={styles.userCell}>
                                                                <div className={styles.userCellAvatar}>{(u.name ?? u.email).slice(0, 2).toUpperCase()}</div>
                                                                <div>
                                                                    <div className={styles.userCellName}>{u.name ?? '—'}</div>
                                                                    <div className={styles.userCellEmail}>{u.email}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td><PlanBadge plan={u.planTier} /></td>
                                                        <td><StatusBadge status={u.suspendedAt ? 'suspended' : 'active'} /></td>
                                                        <td><span className={styles.numPill}>{u.websiteCount}</span></td>
                                                        <td className={styles.muted}>{fmtDate(u.createdAt)}</td>
                                                        <td className={styles.mono}>{u.mrr ? fmt(u.mrr) : '—'}</td>
                                                        <td>
                                                            <button className={styles.viewBtn} onClick={() => setSelectedUser(u.id)}>
                                                                <Eye width={13} height={13} strokeWidth={1.5} /> View
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {users.length === 0 && <tr><td colSpan={7} className={styles.empty}>No users found</td></tr>}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className={styles.pagination}>
                                        <button disabled={userPage <= 1} onClick={() => setUserPage(p => p - 1)} className={styles.pageBtn}>← Prev</button>
                                        <span className={styles.pageInfo}>Page {userPage} · {usersTotal} total</span>
                                        <button disabled={userPage * 25 >= usersTotal} onClick={() => setUserPage(p => p + 1)} className={styles.pageBtn}>Next →</button>
                                    </div>
                                </div>
                            </div>
                        )
                    }

                    {/* ═══════════════ REVENUE ═══════════════ */}
                    {
                        activeTab === 'revenue' && revenueData && (
                            <div className={styles.tabContent}>
                                <div className={styles.pageHeader}>
                                    <div>
                                        <h1 className={styles.pageTitle}>Revenue</h1>
                                        <p className={styles.pageSubtitle}>Stripe-linked financials</p>
                                    </div>
                                </div>

                                {/* Revenue KPI grid */}
                                <div className={styles.kpiGrid}>
                                    {[
                                        { title: 'MRR', value: fmt(revenueData.mrr as number), color: 'var(--green)', delay: 0 },
                                        { title: 'ARR', value: fmt(revenueData.arr as number), color: 'var(--green)', delay: 40 },
                                        { title: 'Total Revenue', value: fmt(revenueData.totalRevenue as number), color: 'var(--cyan)', delay: 80 },
                                        { title: 'Subscribers', value: revenueData.activeSubscribers as number, color: '#8b5cf6', delay: 120 },
                                        { title: 'Avg Rev/User', value: fmt(revenueData.avgRevenuePerUser as number), color: 'var(--amber)', delay: 160 },
                                        { title: 'Churn (Month)', value: revenueData.churnThisMonth as number, color: 'var(--red)', delay: 200 },
                                    ].map(item => (
                                        <StatCard key={item.title} title={item.title} value={item.value} color={item.color} animDelay={item.delay} />
                                    ))}
                                </div>

                                <div className={styles.revenueGrid}>
                                    {/* Plan breakdown */}
                                    <div className={styles.tableCard}>
                                        <div className={styles.tableCardHeader}><span className={styles.tableTitle}>Revenue by Plan</span></div>
                                        <div className={styles.tableWrapper}>
                                            <table className={styles.table}>
                                                <thead><tr><th>Plan</th><th>Users</th><th>MRR</th><th>% Share</th></tr></thead>
                                                <tbody>
                                                    {(revenueData.revenueByPlan as Array<Record<string, unknown>>).map(r => (
                                                        <tr key={r.plan as string}>
                                                            <td><PlanBadge plan={r.plan as string} /></td>
                                                            <td><span className={styles.numPill}>{r.userCount as number}</span></td>
                                                            <td className={styles.mono}>{fmt(r.monthlyRevenue as number)}</td>
                                                            <td>
                                                                <div className={styles.pctBarWrap}>
                                                                    <div className={styles.pctBar}>
                                                                        <div className={styles.pctFill} style={{ width: `${r.percentOfTotal as number}%`, background: PLAN_COLORS[r.plan as string] ?? 'var(--green)' }} />
                                                                    </div>
                                                                    <span className={styles.pctLabel}>{r.percentOfTotal as number}%</span>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Payment history */}
                                    <div className={styles.tableCard}>
                                        <div className={styles.tableCardHeader}>
                                            <span className={styles.tableTitle}>Payment History</span>
                                            <div className={styles.chipGroup}>
                                                {['ALL', 'VERIFIED', 'PENDING', 'REJECTED'].map(s => (
                                                    <button key={s} className={`${styles.chip} ${paymentFilter === s ? styles.chipActive : ''}`} onClick={() => setPaymentFilter(s)}>{s}</button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className={styles.tableWrapper}>
                                            <table className={styles.table}>
                                                <thead><tr><th>User</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th><th>Action</th></tr></thead>
                                                <tbody>
                                                    {payments.map(p => (
                                                        <tr key={p.id as string}>
                                                            <td>
                                                                <div className={styles.userCell}>
                                                                    <div className={styles.userCellAvatar}>{(p.userEmail as string).slice(0, 2).toUpperCase()}</div>
                                                                    <div>
                                                                        <div className={styles.userCellName}>{p.userName as string}</div>
                                                                        <div className={styles.userCellEmail}>{p.userEmail as string}</div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td><PlanBadge plan={p.planTier as string} /></td>
                                                            <td className={styles.mono}>₹{p.amount as number}</td>
                                                            <td>
                                                                <StatusBadge status={p.status === 'VERIFIED' ? 'verified' : p.status === 'PENDING' ? 'pending' : 'rejected'} label={p.status as string} />
                                                            </td>
                                                            <td className={styles.muted}>{fmtDate(p.createdAt as string)}</td>
                                                            <td>
                                                                {p.status === 'PENDING' && (
                                                                    <button className={styles.viewBtn} onClick={async () => {
                                                                        await fetch(`/api/payments/${p.id}/approve`, { method: 'POST' })
                                                                        showToast('Payment approved'); loadRevenue()
                                                                    }}>Approve</button>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {payments.length === 0 && <tr><td colSpan={6} className={styles.empty}>No payments found</td></tr>}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>

                                {/* Coupons */}
                                <div className={styles.tableCard}>
                                    <div className={styles.tableCardHeader}>
                                        <span className={styles.tableTitle}><PeaceHand width={14} height={14} strokeWidth={1.5} /> Coupons</span>
                                        <div className={styles.couponForm}>
                                            <input className={styles.couponInput} placeholder="CODE" value={newCoupon.code} onChange={e => setNewCoupon(c => ({ ...c, code: e.target.value }))} />
                                            <select className={styles.filterSelect} value={newCoupon.type} onChange={e => setNewCoupon(c => ({ ...c, type: e.target.value }))}>
                                                <option value="PERCENTAGE">%</option>
                                                <option value="FIXED">₹ Fixed</option>
                                            </select>
                                            <input className={styles.couponInput} type="number" placeholder="Value" value={newCoupon.value} onChange={e => setNewCoupon(c => ({ ...c, value: +e.target.value }))} style={{ width: 70 }} />
                                            <input className={styles.couponInput} type="number" placeholder="Limit" value={newCoupon.usageLimit} onChange={e => setNewCoupon(c => ({ ...c, usageLimit: e.target.value }))} style={{ width: 70 }} />
                                            <button className={styles.primaryBtn} onClick={async () => {
                                                await fetch('/api/coupons', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...newCoupon, usageLimit: newCoupon.usageLimit ? +newCoupon.usageLimit : undefined }) })
                                                showToast('Coupon created'); loadRevenue()
                                            }}><Plus width={13} height={13} strokeWidth={1.5} /> Create</button>
                                        </div>
                                    </div>
                                    <div className={styles.tableWrapper}>
                                        <table className={styles.table}>
                                            <thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Used</th><th>Limit</th><th>Status</th><th>Toggle</th></tr></thead>
                                            <tbody>
                                                {coupons.map(c => (
                                                    <tr key={c.id}>
                                                        <td><code className={styles.codeTag}>{c.code}</code></td>
                                                        <td className={styles.muted}>{c.type}</td>
                                                        <td className={styles.mono}>{c.type === 'PERCENTAGE' ? `${c.value}%` : `₹${c.value}`}</td>
                                                        <td><span className={styles.numPill}>{c.usedCount}</span></td>
                                                        <td className={styles.muted}>{c.usageLimit ?? '∞'}</td>
                                                        <td><StatusBadge status={c.isActive ? 'active' : 'offline'} label={c.isActive ? 'Active' : 'Off'} /></td>
                                                        <td>
                                                            <Toggle enabled={c.isActive} onChange={async () => {
                                                                await fetch(`/api/coupons/${c.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !c.isActive }) })
                                                                loadRevenue()
                                                            }} />
                                                        </td>
                                                    </tr>
                                                ))}
                                                {coupons.length === 0 && <tr><td colSpan={7} className={styles.empty}>No coupons yet</td></tr>}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )
                    }

                    {/* ═══════════════ SYSTEM ═══════════════ */}
                    {
                        activeTab === 'system' && systemData && (
                            <div className={styles.tabContent}>
                                <div className={styles.pageHeader}>
                                    <div>
                                        <h1 className={styles.pageTitle}>System Health</h1>
                                        <p className={styles.pageSubtitle}>Worker status · Queue · Accuracy</p>
                                    </div>
                                    <button className={styles.ghostBtn} onClick={() => { loadSystem(); showToast('Refreshed system data') }}>
                                        <RefreshDouble width={13} height={13} strokeWidth={1.5} /> Refresh
                                    </button>
                                </div>

                                {/* Gauge + Workers */}
                                <div className={styles.systemTopRow}>
                                    <GaugeChart value={healthPct} workersOnline={workersOnline} workersTotal={workers.length} queueBacklog={queueBacklog} />
                                    <div className={styles.workerGrid}>
                                        {workers.map((w, i) => <WorkerCard key={w.name} worker={w} />)}
                                    </div>
                                </div>

                                {/* 24h stats */}
                                <div className={styles.tableCard}>
                                    <div className={styles.tableCardHeader}><span className={styles.tableTitle}>Platform Stats — Last 24h</span></div>
                                    <div className={styles.miniStatGrid}>
                                        {Object.entries((systemData.stats24h as Record<string, number>)).map(([k, v]) => (
                                            <div key={k} className={styles.miniStat}>
                                                <div className={styles.miniStatVal}>{typeof v === 'number' ? v.toLocaleString() : v}</div>
                                                <div className={styles.miniStatLabel}>{k.replace(/([A-Z])/g, ' $1').trim()}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Detection accuracy */}
                                <div className={styles.tableCard}>
                                    <div className={styles.tableCardHeader}><span className={styles.tableTitle}>Detection Accuracy (24h)</span></div>
                                    <div className={styles.miniStatGrid}>
                                        <div className={styles.miniStat}>
                                            <div className={styles.miniStatVal} style={{ color: 'var(--red)' }}>{(systemData.accuracy as Record<string, number>).falsePositives}</div>
                                            <div className={styles.miniStatLabel}>False Positives</div>
                                        </div>
                                        <div className={styles.miniStat}>
                                            <div className={styles.miniStatVal}>{(systemData.accuracy as Record<string, number>).totalChecks?.toLocaleString()}</div>
                                            <div className={styles.miniStatLabel}>Total Checks</div>
                                        </div>
                                        <div className={styles.miniStat}>
                                            <div className={styles.miniStatVal} style={{ color: 'var(--green)' }}>{(systemData.accuracy as Record<string, number>).accuracyRate}%</div>
                                            <div className={styles.miniStatLabel}>Accuracy Rate</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Sites down */}
                                {(systemData.sitesDown as { id: string; url: string; ownerEmail: string; downSince: string }[]).length > 0 && (
                                    <div className={styles.tableCard} style={{ borderLeft: '3px solid var(--red)' }}>
                                        <div className={styles.tableCardHeader}>
                                            <span className={styles.tableTitle} style={{ color: 'var(--red)' }}><XmarkCircle width={14} height={14} strokeWidth={1.5} /> Sites Currently Down</span>
                                        </div>
                                        <div className={styles.tableWrapper}>
                                            <table className={styles.table}>
                                                <thead><tr><th>URL</th><th>Owner</th><th>Down Since</th><th>Action</th></tr></thead>
                                                <tbody>
                                                    {(systemData.sitesDown as { id: string; url: string; ownerEmail: string; downSince: string }[]).map(s => (
                                                        <tr key={s.id}>
                                                            <td><a href={s.url} target="_blank" rel="noreferrer" className={styles.urlLink}>{s.url}</a></td>
                                                            <td className={styles.muted}>{s.ownerEmail}</td>
                                                            <td className={styles.muted}>{timeAgo(s.downSince)}</td>
                                                            <td>
                                                                <button className={styles.ghostBtn} onClick={() => fetch(`/api/websites/${encodeURIComponent(s.id)}/check`, { method: 'POST' }).then(() => showToast('Recheck triggered'))}>
                                                                    <RefreshDouble width={13} height={13} strokeWidth={1.5} /> Recheck
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                                {(systemData.sitesDown as unknown[]).length === 0 && (
                                    <div className={styles.allClearCard}>
                                        <CheckCircle width={18} height={18} strokeWidth={1.5} color="var(--green)" />
                                        <span>All sites operational</span>
                                    </div>
                                )}
                            </div>
                        )
                    }

                    {/* ═══════════════ ACTIONS ═══════════════ */}
                    {
                        activeTab === 'actions' && (
                            <div className={styles.tabContent}>
                                {confirmSwitch && (
                                    <ConfirmModal
                                        title={`${confirmSwitch.enabled ? 'Disable' : 'Enable'} Kill Switch`}
                                        description={`You are about to ${confirmSwitch.enabled ? 'disable' : 'enable'} "${confirmSwitch.label}". This affects all users immediately.`}
                                        actionLabel={confirmSwitch.enabled ? 'Disable' : 'Enable'}
                                        onConfirm={async () => {
                                            const res = await fetch('/api/killswitches', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: confirmSwitch.key, enabled: !confirmSwitch.enabled }) })
                                            const d = await res.json()
                                            showToast(d.message); setConfirmSwitch(null); loadSystem()
                                        }}
                                        onCancel={() => setConfirmSwitch(null)}
                                        danger
                                    />
                                )}

                                <div className={styles.pageHeader}>
                                    <div>
                                        <h1 className={styles.pageTitle}>Actions</h1>
                                        <p className={styles.pageSubtitle}>Announcements · Kill switches · Triggers</p>
                                    </div>
                                </div>

                                <div className={styles.actionsGrid}>
                                    {/* Announcement */}
                                    <div className={styles.tableCard}>
                                        <div className={styles.tableCardHeader}><span className={styles.tableTitle}><Megaphone width={14} height={14} strokeWidth={1.5} /> Send Announcement</span></div>
                                        <div className={styles.announceForm}>
                                            <div className={styles.announceRow}>
                                                <label className={styles.announceLabel}>Recipients</label>
                                                <select className={styles.filterSelect} value={announceRecipients} onChange={e => setAnnounceRecipients(e.target.value)}>
                                                    <option value="ALL">All Users</option>
                                                    <option value="PAYING">Paying Users</option>
                                                    <option value="FREE">Free Users</option>
                                                    <option value="BETA">Beta Users</option>
                                                    {['STARTER', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE'].map(p => <option key={p} value={p}>{p} Plan</option>)}
                                                </select>
                                            </div>
                                            <input className={styles.announceInput} placeholder="Subject…" value={announceSubject} onChange={e => setAnnounceSubject(e.target.value)} />
                                            <textarea className={styles.announceTextarea} placeholder="Message body…" rows={5} value={announceBody} onChange={e => setAnnounceBody(e.target.value)} />
                                            <button className={styles.primaryBtn} onClick={async () => {
                                                if (!announceSubject || !announceBody) return
                                                const res = await fetch('/api/announce', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject: announceSubject, body: announceBody, recipients: announceRecipients }) })
                                                const d = await res.json()
                                                setAnnounceSent(`Sent to ${d.sentCount} users`); setAnnounceSubject(''); setAnnounceBody('')
                                            }}>
                                                <ArrowRight width={14} height={14} strokeWidth={1.5} /> Send to {announceRecipients}
                                            </button>
                                            {announceSent && <div className={styles.successBanner}>{announceSent}</div>}
                                        </div>
                                    </div>

                                    {/* Kill Switches */}
                                    <div className={styles.tableCard}>
                                        <div className={styles.dangerBanner}>
                                            <WarningTriangle width={14} height={14} strokeWidth={1.5} color="var(--red)" />
                                            DANGER ZONE — These affect all users immediately
                                        </div>
                                        <div className={styles.tableCardHeader} style={{ marginTop: 12 }}>
                                            <span className={styles.tableTitle}><FlashOff width={14} height={14} strokeWidth={1.5} /> Kill Switches</span>
                                        </div>
                                        <div className={styles.switchList}>
                                            {killSwitches.map(ks => (
                                                <div key={ks.key} className={styles.switchRow}>
                                                    <div>
                                                        <div className={styles.switchLabel}>{ks.label}</div>
                                                        <code className={styles.switchKey}>{ks.key}</code>
                                                    </div>
                                                    <Toggle enabled={ks.enabled} onChange={() => setConfirmSwitch(ks)} danger />
                                                </div>
                                            ))}
                                        </div>

                                        <div className={styles.tableCardHeader} style={{ marginTop: 20 }}>
                                            <span className={styles.tableTitle}><Settings width={14} height={14} strokeWidth={1.5} /> Manual Triggers</span>
                                        </div>
                                        <div className={styles.triggerGrid}>
                                            <div style={{ display: 'flex', gap: 8 }}>
                                                <input className={styles.announceInput} placeholder="Site URL or ID…" value={triggerUrl} onChange={e => setTriggerUrl(e.target.value)} style={{ flex: 1 }} />
                                                <button className={styles.ghostBtn} onClick={() => fetch(`/api/websites/${encodeURIComponent(triggerUrl)}/check`, { method: 'POST' }).then(() => showToast('Uptime check triggered'))}>
                                                    <Flash width={13} height={13} strokeWidth={1.5} /> Check
                                                </button>
                                            </div>
                                            <button className={styles.ghostBtn} onClick={() => fetch('/api/cron/ssl-check', { method: 'POST' }).then(() => showToast('SSL checks triggered'))}>
                                                <Server width={13} height={13} strokeWidth={1.5} /> Run SSL Checks
                                            </button>
                                            <button className={styles.ghostBtn} onClick={() => fetch('/api/cron/dns-check', { method: 'POST' }).then(() => showToast('DNS checks triggered'))}>
                                                <Globe width={13} height={13} strokeWidth={1.5} /> Run DNS Checks
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    }

                </div>
            </main>
        </div>
    )
}

