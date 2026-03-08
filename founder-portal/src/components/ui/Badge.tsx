'use client'
import styles from './Badge.module.css'

// ── Plan badge ──
const PLAN_CONFIG: Record<string, { bg: string; color: string; label?: string }> = {
    FREE: { bg: '#f3f4f6', color: '#374151' },
    BETA: { bg: '#cffafe', color: '#0e7490' },
    STARTER: { bg: '#dbeafe', color: '#1d4ed8' },
    SOLO: { bg: '#ede9fe', color: '#6d28d9' },
    FREELANCER: { bg: '#cffafe', color: '#0e7490' },
    AGENCY: { bg: '#dcfce7', color: '#15803d' },
    PRO_AGENCY: { bg: '#fef3c7', color: '#b45309', label: 'PRO' },
    ENTERPRISE: { bg: '#ede9fe', color: '#7c3aed' },
}

export function PlanBadge({ plan }: { plan: string }) {
    const cfg = PLAN_CONFIG[plan] ?? { bg: '#f3f4f6', color: '#374151' }
    return (
        <span className={styles.badge} style={{ background: cfg.bg, color: cfg.color }}>
            {cfg.label ?? plan}
        </span>
    )
}

// ── Status badge ──
type StatusType = 'active' | 'suspended' | 'pending' | 'verified' | 'rejected' | 'online' | 'offline' | 'warning'

const STATUS_CONFIG: Record<StatusType, { bg: string; color: string; dot: string; label: string }> = {
    active: { bg: '#dcfce7', color: '#15803d', dot: '#16a34a', label: 'Active' },
    verified: { bg: '#dcfce7', color: '#15803d', dot: '#16a34a', label: 'Verified' },
    online: { bg: '#dcfce7', color: '#15803d', dot: '#16a34a', label: 'Online' },
    suspended: { bg: '#fee2e2', color: '#b91c1c', dot: '#dc2626', label: 'Suspended' },
    rejected: { bg: '#fee2e2', color: '#b91c1c', dot: '#dc2626', label: 'Rejected' },
    offline: { bg: '#fee2e2', color: '#b91c1c', dot: '#dc2626', label: 'Offline' },
    pending: { bg: '#fef3c7', color: '#b45309', dot: '#d97706', label: 'Pending' },
    warning: { bg: '#fef3c7', color: '#b45309', dot: '#d97706', label: 'Warning' },
}

export function StatusBadge({ status, label }: { status: StatusType; label?: string }) {
    const cfg = STATUS_CONFIG[status]
    return (
        <span className={styles.statusBadge} style={{ background: cfg.bg, color: cfg.color }}>
            <span className={styles.statusDot} style={{ background: cfg.dot }} />
            {label ?? cfg.label}
        </span>
    )
}

// ── Count badge (for nav items) ──
export function CountBadge({ count, variant = 'red' }: { count: number; variant?: 'red' | 'green' | 'amber' }) {
    if (count === 0) return null
    const colors = {
        red: { bg: '#fee2e2', color: '#b91c1c' },
        green: { bg: '#dcfce7', color: '#15803d' },
        amber: { bg: '#fef3c7', color: '#b45309' },
    }
    const c = colors[variant]
    return (
        <span className={styles.countBadge} style={{ background: c.bg, color: c.color }}>
            {count > 99 ? '99+' : count}
        </span>
    )
}
