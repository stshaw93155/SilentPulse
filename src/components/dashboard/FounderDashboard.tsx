'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
    User, Group, MoneySquare, Globe, Activity, Link as LinkIcon,
    Server, Settings, PeaceHand, RefreshDouble, Crown, BatteryCharging,
    CheckCircle, XmarkCircle, WarningTriangle, Clock, StatsUpSquare,
    StatsDownSquare, Search, Filter, Megaphone,
    FlashOff, Flash, TimerOff, Trash, EditPencil, Plus,
    ArrowRight, InfoCircle, Eye, QuestionMark, Download
} from 'iconoir-react'
import styles from './FounderDashboard.module.css'

// ── Types ─────────────────────────────────────────────────────────────────────

type TabId = 'overview' | 'users' | 'revenue' | 'system' | 'actions'

interface UserRow {
    id: string; name: string | null; email: string; planTier: string;
    emailVerified: boolean; createdAt: string; updatedAt: string;
    betaExpiresAt: string | null; suspendedAt: string | null;
    websiteCount: number; paymentCount: number; mrr: number;
}

interface ActivityEvent {
    id: string; type: string; message: string; detail: string; time: string; color: string;
}

interface Worker { name: string; status: string; checksToday: number; lastRun: string | null; avgTime: string; }
interface SiteDown { id: string; url: string; name: string; ownerEmail: string; downSince: string | null; incidentId: string | null; }

interface CouponRow {
    id: string; code: string; type: string; value: number;
    usageLimit: number | null; usedCount: number; expiresAt: string | null; isActive: boolean;
}

interface KillSwitch { key: string; label: string; enabled: boolean; }

// ── Constants ─────────────────────────────────────────────────────────────────

const PLAN_COLORS: Record<string, string> = {
    FREE: '#94a3b8', STARTER: '#60a5fa', BETA: '#34d399',
    SOLO: '#22c55e', FREELANCER: '#facc15', AGENCY: '#fb923c',
    PRO_AGENCY: '#a78bfa', ENTERPRISE: '#f87171',
}

const GREEN = '#22c55e'; const RED = '#f87171'; const AMBER = '#fb923c'; const CYAN = '#22d3ee'

function timeAgo(d: string | null): string {
    if (!d) return '—'
    const secs = Math.floor((Date.now() - new Date(d).getTime()) / 1000)
    if (secs < 60) return `${secs}s ago`
    if (secs < 3600) return `${Math.floor(secs / 60)}m ago`
    if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`
    return `${Math.floor(secs / 86400)}d ago`
}

function fmtDate(d: string): string {
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })
}

function fmt(n: number): string {
    return n >= 1000 ? `₹${(n / 1000).toFixed(1)}k` : `₹${n}`
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, color }: {
    icon: React.ComponentType<{ width?: number; height?: number; strokeWidth?: number; color?: string }>
    label: string; value: string | number; sub?: string; color?: string
}) {
    return (
        <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: color ? `${color}20` : undefined }}>
                <Icon width={20} height={20} strokeWidth={1.5} color={color ?? '#fff'} />
            </div>
            <div className={styles.statBody}>
                <div className={styles.statValue} style={{ color: color ?? '#fff' }}>{value}</div>
                <div className={styles.statLabel}>{label}</div>
                {sub && <div className={styles.statSub}>{sub}</div>}
            </div>
        </div>
    )
}

function PlanBadge({ plan }: { plan: string }) {
    const c = PLAN_COLORS[plan] ?? '#94a3b8'
    return <span className={styles.planBadge} style={{ background: `${c}22`, color: c, borderColor: `${c}44` }}>{plan}</span>
}

function StatusDot({ status }: { status: string }) {
    const c = status === 'RUNNING' ? GREEN : status === 'SLOW' ? AMBER : RED
    return <span className={styles.statusDot} style={{ background: c }} title={status} />
}

// ── Tooltip for charts ────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) => {
    if (!active || !payload?.length) return null
    return (
        <div className={styles.tooltip}>
            {label && <div className={styles.tooltipLabel}>{label}</div>}
            {payload.map((p, i) => (
                <div key={i} className={styles.tooltipRow}>
                    <span className={styles.tooltipDot} style={{ background: p.color }} />
                    <span>{p.name}: <strong>{typeof p.value === 'number' && p.name.toLowerCase().includes('rev') ? fmt(p.value) : p.value}</strong></span>
                </div>
            ))}
        </div>
    )
}

// ── User Detail Drawer ─────────────────────────────────────────────────────────

function UserDrawer({ userId, onClose, onAction }: {
    userId: string; onClose: () => void; onAction: () => void
}) {
    const [user, setUser] = useState<Record<string, unknown> | null>(null)
    const [loading, setLoading] = useState(true)
    const [suspendReason, setSuspendReason] = useState('')
    const [newPlan, setNewPlan] = useState('')
    const [busy, setBusy] = useState(false)
    const [msg, setMsg] = useState('')

    useEffect(() => {
        fetch(`/api/founder/users/${userId}`).then(r => r.json()).then(d => { setUser(d); setLoading(false) })
    }, [userId])

    const suspend = async (doSuspend: boolean) => {
        setBusy(true)
        await fetch(`/api/founder/users/${userId}/suspend`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ suspend: doSuspend, reason: suspendReason }),
        })
        setMsg(doSuspend ? 'User suspended' : 'User unsuspended'); setBusy(false); onAction()
    }

    const forcePlan = async () => {
        if (!newPlan) return
        setBusy(true)
        await fetch(`/api/founder/users/${userId}/plan`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan: newPlan }),
        })
        setMsg(`Plan changed to ${newPlan}`); setBusy(false); onAction()
    }

    return (
        <div className={styles.drawerOverlay} onClick={onClose}>
            <div className={styles.drawer} onClick={e => e.stopPropagation()}>
                <div className={styles.drawerHeader}>
                    <span>User Detail</span>
                    <button className={styles.drawerClose} onClick={onClose}>✕</button>
                </div>
                {loading ? <div className={styles.drawerLoading}>Loading…</div> : user && (
                    <div className={styles.drawerContent}>
                        {msg && <div className={styles.successMsg}>{msg}</div>}
                        <div className={styles.drawerSection}>
                            <h3>Account Info</h3>
                            <div className={styles.drawerGrid}>
                                <div><span>Email</span><strong>{user.email as string}</strong></div>
                                <div><span>Name</span><strong>{(user.name as string) ?? '—'}</strong></div>
                                <div><span>Plan</span><PlanBadge plan={user.planTier as string} /></div>
                                <div><span>Joined</span><strong>{fmtDate(user.createdAt as string)}</strong></div>
                                <div><span>Email Verified</span><strong>{user.emailVerified ? '✅ Yes' : '❌ No'}</strong></div>
                                <div><span>2FA</span><strong>{user.twoFactorEnabled ? '✅ Enabled' : '— Disabled'}</strong></div>
                                <div><span>Status</span><strong style={{ color: user.suspendedAt ? RED : GREEN }}>{user.suspendedAt ? 'Suspended' : 'Active'}</strong></div>
                                {user.suspendedAt && <div><span>Reason</span><strong>{(user.suspendReason as string) ?? '—'}</strong></div>}
                            </div>
                        </div>
                        <div className={styles.drawerSection}>
                            <h3>Usage</h3>
                            <div className={styles.drawerGrid}>
                                <div><span>Sites</span><strong>{(user._count as Record<string, number>)?.websites ?? 0}</strong></div>
                                <div><span>Uptime Checks</span><strong>{user.uptimeCount as number}</strong></div>
                                <div><span>Broken Links</span><strong>{user.brokenLinksCount as number}</strong></div>
                            </div>
                        </div>
                        <div className={styles.drawerSection}>
                            <h3>Recent Payments</h3>
                            <div className={styles.paymentList}>
                                {((user.paymentRequests ?? []) as Array<Record<string, unknown>>).map((p) => (
                                    <div key={p.id as string} className={styles.paymentRow}>
                                        <span>{fmtDate(p.createdAt as string)}</span>
                                        <PlanBadge plan={p.planTier as string} />
                                        <span>₹{p.amount as number}</span>
                                        <span style={{ color: p.status === 'VERIFIED' ? GREEN : AMBER }}>{p.status as string}</span>
                                    </div>
                                ))}
                                {((user.paymentRequests as unknown[]) ?? []).length === 0 && <p className={styles.empty}>No payments</p>}
                            </div>
                        </div>
                        <div className={styles.drawerSection + ' ' + styles.dangerZone}>
                            <h3>⚠️ Danger Zone</h3>
                            <div className={styles.dangerActions}>
                                <div>
                                    <input className={styles.reasonInput} placeholder="Suspend reason (optional)"
                                        value={suspendReason} onChange={e => setSuspendReason(e.target.value)} />
                                    {user.suspendedAt
                                        ? <button className={styles.btnGreen} disabled={busy} onClick={() => suspend(false)}>Unsuspend</button>
                                        : <button className={styles.btnRed} disabled={busy} onClick={() => suspend(true)}>Suspend Account</button>
                                    }
                                </div>
                                <div>
                                    <select className={styles.planSelect} value={newPlan} onChange={e => setNewPlan(e.target.value)}>
                                        <option value="">— Change Plan —</option>
                                        {['FREE', 'STARTER', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE', 'BETA'].map(p => (
                                            <option key={p} value={p}>{p}</option>
                                        ))}
                                    </select>
                                    <button className={styles.btnAmber} disabled={busy || !newPlan} onClick={forcePlan}>Apply</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

// ── CONFIRM Modal ────────────────────────────────────────────────────────────

function ConfirmModal({ label, onConfirm, onCancel }: { label: string; onConfirm: () => void; onCancel: () => void }) {
    const [val, setVal] = useState('')
    return (
        <div className={styles.drawerOverlay} onClick={onCancel}>
            <div className={styles.confirmModal} onClick={e => e.stopPropagation()}>
                <WarningTriangle width={28} height={28} color={RED} strokeWidth={1.5} />
                <p>Type <strong>CONFIRM</strong> to {label}:</p>
                <input className={styles.confirmInput} value={val} onChange={e => setVal(e.target.value)} placeholder="CONFIRM" />
                <div className={styles.confirmBtns}>
                    <button className={styles.btnGhost} onClick={onCancel}>Cancel</button>
                    <button className={styles.btnRed} disabled={val !== 'CONFIRM'} onClick={onConfirm}>Proceed</button>
                </div>
            </div>
        </div>
    )
}

// ── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function FounderDashboard() {
    const [activeTab, setActiveTab] = useState<TabId>('overview')
    const [overviewData, setOverviewData] = useState<Record<string, unknown> | null>(null)
    const [activity, setActivity] = useState<ActivityEvent[]>([])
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
    const [msg, setMsg] = useState('')
    const activityTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

    // ── Loaders ────────────────────────────────────────────────────────────────

    const loadOverview = useCallback(async () => {
        const r = await fetch('/api/founder/stats')
        if (r.ok) setOverviewData(await r.json())
        setLoading(false)
    }, [])

    const loadActivity = useCallback(async () => {
        const r = await fetch('/api/founder/activity')
        if (r.ok) setActivity((await r.json()).events)
    }, [])

    const loadUsers = useCallback(async () => {
        const qs = new URLSearchParams({
            search, plan: planFilter, status: statusFilter, page: String(userPage)
        })
        const r = await fetch(`/api/founder/users?${qs}`)
        if (r.ok) { const d = await r.json(); setUsers(d.users); setUsersTotal(d.total) }
    }, [search, planFilter, statusFilter, userPage])

    const loadRevenue = useCallback(async () => {
        const [rev, pay] = await Promise.all([
            fetch('/api/founder/revenue').then(r => r.json()),
            fetch(`/api/founder/payments?status=${paymentFilter}`).then(r => r.json()),
        ])
        setRevenueData(rev); setPayments(pay.payments)
        const coup = await fetch('/api/founder/coupons').then(r => r.json())
        setCoupons(coup.coupons)
    }, [paymentFilter])

    const loadSystem = useCallback(async () => {
        const [sys, ks] = await Promise.all([
            fetch('/api/founder/system').then(r => r.json()),
            fetch('/api/founder/killswitches').then(r => r.json()),
        ])
        setSystemData(sys); setKillSwitches(ks.switches)
    }, [])

    useEffect(() => { loadOverview(); loadActivity() }, [loadOverview, loadActivity])

    useEffect(() => {
        activityTimerRef.current = setInterval(loadActivity, 30000)
        return () => { if (activityTimerRef.current) clearInterval(activityTimerRef.current) }
    }, [loadActivity])

    useEffect(() => { if (activeTab === 'users') loadUsers() }, [activeTab, loadUsers])
    useEffect(() => { if (activeTab === 'revenue') loadRevenue() }, [activeTab, loadRevenue])
    useEffect(() => { if (activeTab === 'system' || activeTab === 'actions') loadSystem() }, [activeTab, loadSystem])

    const stats = overviewData
    const PLAN_PRICES: Record<string, number> = { FREE: 0, BETA: 0, STARTER: 299, SOLO: 499, FREELANCER: 799, AGENCY: 1999, PRO_AGENCY: 3999, ENTERPRISE: 9999 }
    const mrr = stats
        ? ((stats.planDistribution as Array<{ plan: string; count: number }>)
            .reduce((s, p) => s + (PLAN_PRICES[p.plan] ?? 0) * p.count, 0))
        : 0
    const payingCount = stats
        ? ((stats.planDistribution as Array<{ plan: string; count: number }>)
            .filter(p => !['FREE', 'BETA'].includes(p.plan)).reduce((s, p) => s + p.count, 0))
        : 0

    const tabs: { id: TabId; label: string; Icon: React.ComponentType<{ width?: number; height?: number; strokeWidth?: number }> }[] = [
        { id: 'overview', label: 'Overview', Icon: Activity },
        { id: 'users', label: 'Users', Icon: Group },
        { id: 'revenue', label: 'Revenue', Icon: MoneySquare },
        { id: 'system', label: 'System', Icon: Server },
        { id: 'actions', label: 'Actions', Icon: Flash },
    ]

    if (loading) return (
        <div className={styles.loadingState}>
            <BatteryCharging width={32} height={32} color={GREEN} strokeWidth={1.5} />
            <p>Loading founder portal…</p>
        </div>
    )

    return (
        <div className={styles.page}>
            {/* Header */}
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}><Crown width={22} height={22} color={GREEN} strokeWidth={1.5} /> Founder Portal</h1>
                    <p className={styles.subtitle}>SilentPulse — internal operations center</p>
                </div>
                <button className={styles.refreshBtn} onClick={() => { loadOverview(); loadActivity() }}>
                    <RefreshDouble width={14} height={14} strokeWidth={1.5} /> Refresh
                </button>
            </div>

            {msg && <div className={styles.toast} onClick={() => setMsg('')}>{msg} ✕</div>}

            {/* Tabs */}
            <div className={styles.tabs}>
                {tabs.map(t => (
                    <button key={t.id} className={`${styles.tab} ${activeTab === t.id ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab(t.id)}>
                        <t.Icon width={14} height={14} strokeWidth={1.5} /> {t.label}
                    </button>
                ))}
            </div>

            {/* ─────── TAB: OVERVIEW ─────── */}
            {activeTab === 'overview' && stats && (
                <div className={styles.tabContent}>
                    {/* 6 KPI Cards */}
                    <div className={styles.kpiGrid6}>
                        <StatCard icon={Group} label="Total Users" value={(stats.users as Record<string, number>).total} color="#6366f1" />
                        <StatCard icon={User} label="Paying Users" value={payingCount} color={GREEN} />
                        <StatCard icon={MoneySquare} label="MRR" value={fmt(mrr)} color={GREEN} />
                        <StatCard icon={Globe} label="Sites Monitored" value={(stats.monitoring as Record<string, number>).totalWebsites} color={CYAN} />
                        <StatCard icon={WarningTriangle} label="Sites Down"
                            value={(stats.monitoring as Record<string, number>).websitesDown}
                            color={(stats.monitoring as Record<string, number>).websitesDown > 0 ? RED : GREEN} />
                        <StatCard icon={Server} label="Platform" value="Online" color={GREEN} />
                    </div>

                    <div className={styles.overviewGrid}>
                        {/* Charts column */}
                        <div className={styles.chartsCol}>
                            <div className={styles.chartCard}>
                                <div className={styles.chartTitle}><StatsUpSquare width={15} height={15} strokeWidth={1.5} /> User Signups — Last 30 Days</div>
                                <ResponsiveContainer width="100%" height={200}>
                                    <AreaChart data={stats.signupTimeline as unknown[]} margin={{ top: 4, right: 12, left: -20, bottom: 0 }}>
                                        <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={GREEN} stopOpacity={0.3} /><stop offset="95%" stopColor={GREEN} stopOpacity={0} /></linearGradient></defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#666' }} tickFormatter={v => v.slice(5)} />
                                        <YAxis tick={{ fontSize: 10, fill: '#666' }} allowDecimals={false} />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Area type="monotone" dataKey="count" name="Signups" stroke={GREEN} strokeWidth={2} fill="url(#sg)" dot={false} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                            <div className={styles.chartCard}>
                                <div className={styles.chartTitle}><MoneySquare width={15} height={15} strokeWidth={1.5} /> Plan Distribution</div>
                                <ResponsiveContainer width="100%" height={200}>
                                    <PieChart>
                                        <Pie data={stats.planDistribution as unknown[]} cx="50%" cy="50%" outerRadius={80} innerRadius={40} dataKey="count" nameKey="plan" paddingAngle={2}>
                                            {(stats.planDistribution as Array<{ plan: string; count: number }>).map(e => <Cell key={e.plan} fill={PLAN_COLORS[e.plan] ?? '#ddd'} />)}
                                        </Pie>
                                        <Tooltip />
                                        <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ fontSize: 10 }}>{v}</span>} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Activity Feed */}
                        <div className={styles.activityFeed}>
                            <div className={styles.chartTitle}><Activity width={14} height={14} strokeWidth={1.5} /> Live Activity</div>
                            <div className={styles.feedList}>
                                {activity.length === 0 && <p className={styles.empty}>No recent events</p>}
                                {activity.map(ev => (
                                    <div key={ev.id} className={styles.feedItem}>
                                        <span className={styles.feedDot} style={{ background: ev.color }} />
                                        <div className={styles.feedText}>
                                            <div className={styles.feedMsg}>{ev.message}</div>
                                            <div className={styles.feedDetail}>{ev.detail} · {timeAgo(ev.time)}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className={styles.quickActions}>
                        <button className={styles.btnOutline} onClick={() => fetch('/api/cron/ssl-check', { method: 'POST' }).then(() => setMsg('SSL checks triggered'))}>
                            <Server width={14} height={14} strokeWidth={1.5} /> Trigger SSL Checks
                        </button>
                        <button className={styles.btnOutline} onClick={async () => {
                            const users = await fetch('/api/founder/users?page=1&limit=1000').then(r => r.json())
                            const csv = 'Email,Name,Plan,Joined\n' + (users.users as UserRow[]).map((u: UserRow) => `${u.email},${u.name ?? ''},${u.planTier},${u.createdAt.slice(0, 10)}`).join('\n')
                            const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv])); a.download = 'users.csv'; a.click()
                        }}>
                            <Download width={14} height={14} strokeWidth={1.5} /> Download User CSV
                        </button>
                    </div>
                </div>
            )}

            {/* ─────── TAB: USERS ─────── */}
            {activeTab === 'users' && (
                <div className={styles.tabContent}>
                    {selectedUser && (
                        <UserDrawer userId={selectedUser} onClose={() => setSelectedUser(null)} onAction={() => { loadUsers(); setSelectedUser(null) }} />
                    )}
                    {/* Filter bar */}
                    <div className={styles.filterBar}>
                        <div className={styles.searchWrap}>
                            <Search width={14} height={14} strokeWidth={1.5} />
                            <input className={styles.searchInput} placeholder="Search by name or email…"
                                value={search} onChange={e => { setSearch(e.target.value); setUserPage(1) }} />
                        </div>
                        <div className={styles.filterWrap}>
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
                        <span className={styles.totalCount}>{usersTotal} users</span>
                    </div>

                    {/* Users Table */}
                    <div className={styles.tableCard}>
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
                                                <div className={styles.customerCell}>
                                                    <div className={styles.customerAvatar}>{(u.name ?? u.email).slice(0, 2).toUpperCase()}</div>
                                                    <div>
                                                        <div className={styles.customerName}>{u.name ?? '—'}</div>
                                                        <div className={styles.customerEmail}>{u.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td><PlanBadge plan={u.planTier} /></td>
                                            <td>
                                                {u.suspendedAt
                                                    ? <span className={styles.badgeRed}>Suspended</span>
                                                    : <span className={styles.badgeGreen}>Active</span>}
                                            </td>
                                            <td><span className={styles.numBadge}>{u.websiteCount}</span></td>
                                            <td className={styles.dateCell}>{fmtDate(u.createdAt)}</td>
                                            <td className={styles.mrrCell}>{u.mrr ? fmt(u.mrr) : '—'}</td>
                                            <td>
                                                <button className={styles.actionBtn} onClick={() => setSelectedUser(u.id)}>
                                                    <Eye width={13} height={13} strokeWidth={1.5} /> View
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {users.length === 0 && <tr><td colSpan={7} className={styles.empty}>No users found</td></tr>}
                                </tbody>
                            </table>
                        </div>
                        {/* Pagination */}
                        <div className={styles.pagination}>
                            <button disabled={userPage <= 1} onClick={() => setUserPage(p => p - 1)} className={styles.pageBtn}>←</button>
                            <span>Page {userPage} · {usersTotal} total</span>
                            <button disabled={userPage * 25 >= usersTotal} onClick={() => setUserPage(p => p + 1)} className={styles.pageBtn}>→</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ─────── TAB: REVENUE ─────── */}
            {activeTab === 'revenue' && revenueData && (
                <div className={styles.tabContent}>
                    {/* Revenue KPIs */}
                    <div className={styles.kpiGrid6}>
                        <StatCard icon={MoneySquare} label="MRR" value={fmt(revenueData.mrr as number)} color={GREEN} />
                        <StatCard icon={StatsUpSquare} label="ARR" value={fmt(revenueData.arr as number)} color={GREEN} />
                        <StatCard icon={Server} label="Total Revenue" value={fmt(revenueData.totalRevenue as number)} color={CYAN} />
                        <StatCard icon={Group} label="Active Subscribers" value={revenueData.activeSubscribers as number} color="#6366f1" />
                        <StatCard icon={User} label="Avg Rev/User" value={fmt(revenueData.avgRevenuePerUser as number)} color={AMBER} />
                        <StatCard icon={StatsDownSquare} label="Churn (Month)" value={revenueData.churnThisMonth as number} color={RED} />
                    </div>

                    {/* Revenue by Plan Table */}
                    <div className={styles.tableCard}>
                        <div className={styles.chartTitle}><MoneySquare width={14} height={14} strokeWidth={1.5} /> Revenue by Plan</div>
                        <div className={styles.tableWrapper}>
                            <table className={styles.table}>
                                <thead><tr><th>Plan</th><th>Users</th><th>MRR</th><th>% of Total</th></tr></thead>
                                <tbody>
                                    {(revenueData.revenueByPlan as Array<Record<string, unknown>>).map(r => (
                                        <tr key={r.plan as string}>
                                            <td><PlanBadge plan={r.plan as string} /></td>
                                            <td><span className={styles.numBadge}>{r.userCount as number}</span></td>
                                            <td className={styles.mrrCell}>{fmt(r.monthlyRevenue as number)}</td>
                                            <td>
                                                <div className={styles.percentBar}>
                                                    <div className={styles.percentFill} style={{ width: `${r.percentOfTotal as number}%`, background: PLAN_COLORS[r.plan as string] ?? GREEN }} />
                                                    <span>{r.percentOfTotal as number}%</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Payment History */}
                    <div className={styles.tableCard}>
                        <div className={styles.tableHeader}>
                            <div className={styles.chartTitle}><CheckCircle width={14} height={14} strokeWidth={1.5} /> Payment History</div>
                            <div className={styles.filterWrap}>
                                {['ALL', 'VERIFIED', 'PENDING', 'REJECTED'].map(s => (
                                    <button key={s} className={`${styles.filterChip} ${paymentFilter === s ? styles.filterChipActive : ''}`}
                                        onClick={() => setPaymentFilter(s)}>{s}</button>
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
                                                <div className={styles.customerCell}>
                                                    <div className={styles.customerAvatar}>{(p.userEmail as string).slice(0, 2).toUpperCase()}</div>
                                                    <div>
                                                        <div className={styles.customerName}>{p.userName as string}</div>
                                                        <div className={styles.customerEmail}>{p.userEmail as string}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td><PlanBadge plan={p.planTier as string} /></td>
                                            <td className={styles.mrrCell}>₹{p.amount as number}</td>
                                            <td>
                                                <span className={p.status === 'VERIFIED' ? styles.badgeGreen : p.status === 'PENDING' ? styles.badgeAmber : styles.badgeRed}>
                                                    {p.status as string}
                                                </span>
                                            </td>
                                            <td className={styles.dateCell}>{fmtDate(p.createdAt as string)}</td>
                                            <td>
                                                {p.status === 'PENDING' && (
                                                    <button className={styles.actionBtn} onClick={async () => {
                                                        await fetch(`/api/founder/payments/${p.id}/approve`, { method: 'POST' })
                                                        setMsg('Payment approved'); loadRevenue()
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

                    {/* Coupon Management */}
                    <div className={styles.tableCard}>
                        <div className={styles.tableHeader}>
                            <div className={styles.chartTitle}><PeaceHand width={14} height={14} strokeWidth={1.5} /> Coupons</div>
                        </div>
                        <div className={styles.couponForm}>
                            <input className={styles.couponInput} placeholder="CODE (auto if blank)" value={newCoupon.code} onChange={e => setNewCoupon(c => ({ ...c, code: e.target.value }))} />
                            <select className={styles.filterSelect} value={newCoupon.type} onChange={e => setNewCoupon(c => ({ ...c, type: e.target.value }))}>
                                <option value="PERCENTAGE">%</option>
                                <option value="FIXED">₹ Fixed</option>
                            </select>
                            <input className={styles.couponInput} type="number" placeholder="Value" value={newCoupon.value} onChange={e => setNewCoupon(c => ({ ...c, value: +e.target.value }))} style={{ width: 80 }} />
                            <input className={styles.couponInput} type="number" placeholder="Limit" value={newCoupon.usageLimit} onChange={e => setNewCoupon(c => ({ ...c, usageLimit: e.target.value }))} style={{ width: 80 }} />
                            <button className={styles.btnGreen} onClick={async () => {
                                await fetch('/api/founder/coupons', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...newCoupon, usageLimit: newCoupon.usageLimit ? +newCoupon.usageLimit : undefined }) })
                                setMsg('Coupon created'); loadRevenue()
                            }}><Plus width={14} height={14} strokeWidth={1.5} /> Create</button>
                        </div>
                        <div className={styles.tableWrapper}>
                            <table className={styles.table}>
                                <thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Used</th><th>Limit</th><th>Status</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {coupons.map(c => (
                                        <tr key={c.id}>
                                            <td><code className={styles.couponCode}>{c.code}</code></td>
                                            <td>{c.type}</td>
                                            <td>{c.type === 'PERCENTAGE' ? `${c.value}%` : `₹${c.value}`}</td>
                                            <td><span className={styles.numBadge}>{c.usedCount}</span></td>
                                            <td>{c.usageLimit ?? '∞'}</td>
                                            <td><span className={c.isActive ? styles.badgeGreen : styles.badgeRed}>{c.isActive ? 'Active' : 'Off'}</span></td>
                                            <td>
                                                <button className={styles.actionBtn} onClick={async () => {
                                                    await fetch(`/api/founder/coupons/${c.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !c.isActive }) })
                                                    loadRevenue()
                                                }}>{c.isActive ? <TimerOff width={13} height={13} strokeWidth={1.5} /> : <Flash width={13} height={13} strokeWidth={1.5} />}</button>
                                            </td>
                                        </tr>
                                    ))}
                                    {coupons.length === 0 && <tr><td colSpan={7} className={styles.empty}>No coupons yet</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ─────── TAB: SYSTEM ─────── */}
            {activeTab === 'system' && systemData && (
                <div className={styles.tabContent}>
                    {/* Worker Cards */}
                    <div className={styles.workerGrid}>
                        {(systemData.workers as Worker[]).map(w => (
                            <div key={w.name} className={styles.workerCard}>
                                <div className={styles.workerHeader}>
                                    <StatusDot status={w.status} />
                                    <strong>{w.name}</strong>
                                    <span className={styles.workerStatus}>{w.status}</span>
                                </div>
                                <div className={styles.workerStats}>
                                    <span>Today: <strong>{w.checksToday}</strong></span>
                                    <span>Avg: <strong>{w.avgTime}</strong></span>
                                    <span>Last: <strong>{w.lastRun ? timeAgo(w.lastRun) : '—'}</strong></span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Platform Stats 24h */}
                    <div className={styles.tableCard}>
                        <div className={styles.chartTitle}><Activity width={14} height={14} strokeWidth={1.5} /> Platform Stats — Last 24h</div>
                        <div className={styles.statsGrid}>
                            {Object.entries((systemData.stats24h as Record<string, number>)).map(([k, v]) => (
                                <div key={k} className={styles.miniStat}>
                                    <div className={styles.miniStatVal}>{v}</div>
                                    <div className={styles.miniStatLabel}>{k.replace(/([A-Z])/g, ' $1').trim()}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Accuracy */}
                    <div className={styles.tableCard}>
                        <div className={styles.chartTitle}><CheckCircle width={14} height={14} strokeWidth={1.5} /> Detection Accuracy (24h)</div>
                        <div className={styles.statsGrid}>
                            <div className={styles.miniStat}><div className={styles.miniStatVal} style={{ color: RED }}>{(systemData.accuracy as Record<string, number>).falsePositives}</div><div className={styles.miniStatLabel}>False Positives</div></div>
                            <div className={styles.miniStat}><div className={styles.miniStatVal}>{(systemData.accuracy as Record<string, number>).totalChecks}</div><div className={styles.miniStatLabel}>Total Checks</div></div>
                            <div className={styles.miniStat}><div className={styles.miniStatVal} style={{ color: GREEN }}>{(systemData.accuracy as Record<string, number>).accuracyRate}%</div><div className={styles.miniStatLabel}>Accuracy Rate</div></div>
                        </div>
                    </div>

                    {/* Sites Down */}
                    <div className={styles.tableCard}>
                        <div className={styles.chartTitle}><XmarkCircle width={14} height={14} strokeWidth={1.5} color={RED} /> Sites Currently Down</div>
                        {(systemData.sitesDown as SiteDown[]).length === 0
                            ? <p className={styles.empty}>✅ All systems operational</p>
                            : <div className={styles.tableWrapper}><table className={styles.table}>
                                <thead><tr><th>URL</th><th>Owner</th><th>Down Since</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {(systemData.sitesDown as SiteDown[]).map(s => (
                                        <tr key={s.id}>
                                            <td><a href={s.url} target="_blank" rel="noreferrer" className={styles.urlLink}>{s.url}</a></td>
                                            <td className={styles.customerEmail}>{s.ownerEmail}</td>
                                            <td className={styles.dateCell}>{timeAgo(s.downSince)}</td>
                                            <td>
                                                <button className={styles.actionBtn} onClick={() => fetch(`/api/websites/${s.id}/check`, { method: 'POST' }).then(() => setMsg('Check triggered'))}>
                                                    <RefreshDouble width={13} height={13} strokeWidth={1.5} /> Recheck
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table></div>
                        }
                    </div>
                </div>
            )}

            {/* ─────── TAB: ACTIONS ─────── */}
            {activeTab === 'actions' && (
                <div className={styles.tabContent}>
                    {confirmSwitch && (
                        <ConfirmModal
                            label={`${confirmSwitch.enabled ? 'disable' : 'enable'} ${confirmSwitch.label}`}
                            onConfirm={async () => {
                                const res = await fetch('/api/founder/killswitches', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: confirmSwitch.key, enabled: !confirmSwitch.enabled }) })
                                const d = await res.json()
                                setMsg(d.message); setConfirmSwitch(null); loadSystem()
                            }}
                            onCancel={() => setConfirmSwitch(null)}
                        />
                    )}

                    {/* Announcements */}
                    <div className={styles.tableCard}>
                        <div className={styles.chartTitle}><Megaphone width={14} height={14} strokeWidth={1.5} /> Send Announcement</div>
                        <div className={styles.announceForm}>
                            <div className={styles.announceRow}>
                                <label>Recipients</label>
                                <select className={styles.filterSelect} value={announceRecipients} onChange={e => setAnnounceRecipients(e.target.value)}>
                                    <option value="ALL">All Users</option>
                                    <option value="PAYING">Paying Users</option>
                                    <option value="FREE">Free Users</option>
                                    <option value="BETA">Beta Users</option>
                                    {['STARTER', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE'].map(p => <option key={p} value={p}>{p} Plan</option>)}
                                </select>
                            </div>
                            <input className={styles.announceInput} placeholder="Subject…" value={announceSubject} onChange={e => setAnnounceSubject(e.target.value)} />
                            <textarea className={styles.announceTextarea} placeholder="Message body…" rows={6} value={announceBody} onChange={e => setAnnounceBody(e.target.value)} />
                            <button className={styles.btnGreen} onClick={async () => {
                                if (!announceSubject || !announceBody) return
                                const res = await fetch('/api/founder/announce', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject: announceSubject, body: announceBody, recipients: announceRecipients }) })
                                const d = await res.json()
                                setAnnounceSent(`Sent to ${d.sentCount} users`); setAnnounceSubject(''); setAnnounceBody('')
                            }}>
                                <ArrowRight width={14} height={14} strokeWidth={1.5} /> Send to {announceRecipients} users
                            </button>
                            {announceSent && <div className={styles.successMsg}>{announceSent}</div>}
                        </div>
                    </div>

                    {/* Kill Switches */}
                    <div className={styles.tableCard}>
                        <div className={styles.dangerBanner}><WarningTriangle width={15} height={15} strokeWidth={1.5} color={RED} /> DANGER ZONE — These affect all users immediately</div>
                        <div className={styles.chartTitle}><FlashOff width={14} height={14} strokeWidth={1.5} /> Kill Switches</div>
                        <div className={styles.switchList}>
                            {killSwitches.map(ks => (
                                <div key={ks.key} className={styles.switchRow}>
                                    <div>
                                        <div className={styles.switchLabel}>{ks.label}</div>
                                        <div className={styles.switchKey}>{ks.key}</div>
                                    </div>
                                    <button
                                        className={ks.enabled ? styles.switchEnabled : styles.switchDisabled}
                                        onClick={() => setConfirmSwitch(ks)}>
                                        {ks.enabled ? <><Flash width={12} height={12} strokeWidth={1.5} /> Enabled</> : <><FlashOff width={12} height={12} strokeWidth={1.5} /> Disabled</>}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Manual Triggers */}
                    <div className={styles.tableCard}>
                        <div className={styles.chartTitle}><Settings width={14} height={14} strokeWidth={1.5} /> Manual Triggers</div>
                        <div className={styles.triggerGrid}>
                            <div className={styles.triggerRow}>
                                <input className={styles.announceInput} placeholder="Site URL or ID…" value={triggerUrl} onChange={e => setTriggerUrl(e.target.value)} style={{ flex: 1 }} />
                                <button className={styles.btnOutline} onClick={() => fetch(`/api/websites/${triggerUrl}/check`, { method: 'POST' }).then(() => setMsg('Uptime check triggered'))}>
                                    <Activity width={13} height={13} strokeWidth={1.5} /> Run Uptime Check
                                </button>
                            </div>
                            <button className={styles.btnOutline} onClick={() => fetch('/api/cron/ssl-check', { method: 'POST' }).then(() => setMsg('SSL checks triggered'))}>
                                <ServerStack width={13} height={13} strokeWidth={1.5} /> Run SSL Checks for All Sites
                            </button>
                            <button className={styles.btnOutline} onClick={() => fetch('/api/cron/dns-check', { method: 'POST' }).then(() => setMsg('DNS checks triggered'))}>
                                <Globe width={13} height={13} strokeWidth={1.5} /> Run DNS Checks for All Sites
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
