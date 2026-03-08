'use client'
import { useEffect, useState, useCallback } from 'react'
import styles from './Drawer.module.css'
import { Xmark, Flash, Crown } from 'iconoir-react'
import { PlanBadge, StatusBadge } from './Badge'

const PLAN_PRICES: Record<string, number> = {
    FREE: 0, BETA: 0, STARTER: 299, SOLO: 499,
    FREELANCER: 799, AGENCY: 1999, PRO_AGENCY: 3999, ENTERPRISE: 9999,
}
const fmt = (n: number) => n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1)}k` : `₹${n}`
const fmtDate = (s: string) => new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

interface DrawerProps {
    userId: string
    onClose: () => void
    onAction: () => void
}

export function UserDrawer({ userId, onClose, onAction }: DrawerProps) {
    const [user, setUser] = useState<Record<string, unknown> | null>(null)
    const [loading, setLoading] = useState(true)
    const [msg, setMsg] = useState('')
    const [busy, setBusy] = useState(false)
    const [suspendReason, setSuspendReason] = useState('')
    const [newPlan, setNewPlan] = useState('')

    const load = useCallback(async () => {
        setLoading(true)
        const r = await fetch(`/api/users/${userId}`)
        if (r.ok) setUser(await r.json())
        setLoading(false)
    }, [userId])

    useEffect(() => { load() }, [load])

    // Close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [onClose])

    const suspend = async (doSuspend: boolean) => {
        setBusy(true)
        await fetch(`/api/users/${userId}/${doSuspend ? 'suspend' : 'unsuspend'}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason: suspendReason }),
        })
        setMsg(doSuspend ? 'User suspended' : 'User unsuspended')
        setBusy(false)
        onAction()
    }

    const forcePlan = async () => {
        if (!newPlan) return
        setBusy(true)
        await fetch(`/api/users/${userId}/plan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan: newPlan }),
        })
        setMsg(`Plan changed → ${newPlan}`)
        setBusy(false)
        onAction()
    }

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.drawer} onClick={e => e.stopPropagation()}>
                <div className={styles.drawerHeader}>
                    <div className={styles.drawerTitleArea}>
                        <Crown width={16} height={16} strokeWidth={1.5} color="var(--amber)" />
                        <span className={styles.drawerTitle}>User Detail</span>
                    </div>
                    <button className={styles.closeBtn} onClick={onClose}>
                        <Xmark width={18} height={18} strokeWidth={1.5} />
                    </button>
                </div>

                {loading
                    ? <div className={styles.loading}><span className={styles.spinner} /></div>
                    : user && (
                        <div className={styles.drawerBody}>
                            {/* Avatar + name header */}
                            <div className={styles.userHeader}>
                                <div className={styles.avatar}>{(user.name as string ?? user.email as string).slice(0, 2).toUpperCase()}</div>
                                <div>
                                    <div className={styles.userName}>{user.name as string ?? '—'}</div>
                                    <div className={styles.userEmail}>{user.email as string}</div>
                                    <div className={styles.userBadges}>
                                        <PlanBadge plan={user.planTier as string} />
                                        <StatusBadge status={user.suspendedAt ? 'suspended' : 'active'} />
                                    </div>
                                </div>
                            </div>

                            {msg && <div className={styles.successBanner}>{msg}</div>}

                            {/* Account Info */}
                            <div className={styles.section}>
                                <div className={styles.sectionLabel}>Account Info</div>
                                <div className={styles.infoGrid}>
                                    <div className={styles.infoItem}>
                                        <span className={styles.infoKey}>Email Verified</span>
                                        <span className={styles.infoVal}>{user.emailVerified ? '✅ Yes' : '❌ No'}</span>
                                    </div>
                                    <div className={styles.infoItem}>
                                        <span className={styles.infoKey}>Joined</span>
                                        <span className={styles.infoVal}>{fmtDate(user.createdAt as string)}</span>
                                    </div>
                                    <div className={styles.infoItem}>
                                        <span className={styles.infoKey}>MRR</span>
                                        <span className={styles.infoVal} style={{ color: 'var(--green)', fontWeight: 700 }}>
                                            {user.mrr ? fmt(user.mrr as number) : '—'}
                                        </span>
                                    </div>
                                    <div className={styles.infoItem}>
                                        <span className={styles.infoKey}>Websites</span>
                                        <span className={styles.infoVal}>{user.websiteCount as number}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Danger Zone */}
                            <div className={styles.dangerZone}>
                                <div className={styles.sectionLabel} style={{ color: 'var(--red)' }}>Danger Zone</div>
                                <div className={styles.dangerRow}>
                                    <input
                                        className={styles.reasonInput}
                                        placeholder="Suspend reason (optional)"
                                        value={suspendReason}
                                        onChange={e => setSuspendReason(e.target.value)}
                                    />
                                    {user.suspendedAt
                                        ? <button className={styles.btnGreen} disabled={busy} onClick={() => suspend(false)}><Flash width={13} height={13} strokeWidth={1.5} /> Unsuspend</button>
                                        : <button className={styles.btnRed} disabled={busy} onClick={() => suspend(true)}><Xmark width={13} height={13} strokeWidth={1.5} /> Suspend</button>
                                    }
                                </div>
                                <div className={styles.dangerRow}>
                                    <select className={styles.planSelect} value={newPlan} onChange={e => setNewPlan(e.target.value)}>
                                        <option value="">— Change Plan —</option>
                                        {['FREE', 'STARTER', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE', 'BETA'].map(p => (
                                            <option key={p} value={p}>{p} {PLAN_PRICES[p] ? `(₹${PLAN_PRICES[p]}/mo)` : '(free)'}</option>
                                        ))}
                                    </select>
                                    <button className={styles.btnAmber} disabled={busy || !newPlan} onClick={forcePlan}>Apply</button>
                                </div>
                            </div>
                        </div>
                    )
                }
            </div>
        </div>
    )
}
