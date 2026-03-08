'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    ShieldCheck, LayoutDashboard, Globe, Link2, Bell,
    Settings, HelpCircle, LogOut, ChevronLeft, ChevronRight,
    Server, Globe2, Gauge, TrendingDown, FileText, Lock as LockIcon,
    ShieldAlert, Zap
} from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { isRouteLocked, PLAN_DISPLAY_NAMES, ROUTE_MIN_PLAN, canAccess } from '@/lib/payment/feature-access'
import type { PlanTier } from '@/lib/payment/plans'
import styles from './Sidebar.module.css'

// Badge variant styling
type BadgeVariant = 'alert' | 'warn' | 'good' | 'neutral' | 'pro'
const badgeStyles: Record<BadgeVariant, React.CSSProperties> = {
    alert: { background: 'rgba(248,113,113,0.15)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)' },
    warn: { background: 'rgba(251,146,60,0.15)', color: '#fb923c', border: '1px solid rgba(251,146,60,0.3)' },
    good: { background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.2)' },
    neutral: { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.4)', border: 'none' },
    pro: { background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.3)', border: 'none' },
}

interface NavBadge {
    text: string
    variant: BadgeVariant
}

interface NavGroup {
    label?: string
    items: {
        href: string
        icon: React.ComponentType<{ size?: number; strokeWidth?: number }>
        label: string
        badge?: NavBadge
        minPlan?: PlanTier
    }[]
}

const navGroups: NavGroup[] = [
    {
        items: [
            { href: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
            { href: '/dashboard/websites', icon: Globe, label: 'Websites' },
            { href: '/dashboard/broken-links', icon: Link2, label: 'Broken Links', minPlan: 'STARTER' },
        ],
    },
    {
        label: 'HEALTH',
        items: [
            { href: '/dashboard/ssl', icon: ShieldCheck, label: 'SSL Certificates', minPlan: 'STARTER' },
            { href: '/dashboard/dns', icon: Server, label: 'DNS Health', minPlan: 'STARTER' },
            { href: '/dashboard/cdn', icon: Globe2, label: 'CDN & Regions', minPlan: 'PRO_AGENCY' },
            { href: '/dashboard/security', icon: ShieldAlert, label: 'Security Audit', minPlan: 'AGENCY' },
        ],
    },
    {
        label: 'INSIGHTS',
        items: [
            { href: '/dashboard/performance', icon: Gauge, label: 'Performance', minPlan: 'FREELANCER' },
            { href: '/dashboard/revenue', icon: TrendingDown, label: 'Revenue Loss', minPlan: 'FREELANCER' },
            { href: '/dashboard/reports', icon: FileText, label: 'PDF Reports', minPlan: 'STARTER' },
        ],
    },
    {
        label: 'ACCOUNT',
        items: [
            { href: '/dashboard/alerts', icon: Bell, label: 'Alerts' },
            { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
        ],
    },
]

interface DashboardSidebarProps {
    planTier: string
}

export default function DashboardSidebar({ planTier }: DashboardSidebarProps) {
    const pathname = usePathname()
    const [isCollapsed, setIsCollapsed] = useState(false)
    const userPlan = (planTier || 'FREE') as PlanTier

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' })
        window.location.href = '/login'
    }

    const toggleSidebar = () => {
        const newState = !isCollapsed
        setIsCollapsed(newState)
        window.dispatchEvent(new CustomEvent('sidebar-toggle', {
            detail: { collapsed: newState }
        }))
    }

    // How many nav items are locked for the current plan
    const lockedCount = navGroups
        .flatMap(g => g.items)
        .filter(item => item.minPlan && isRouteLocked(userPlan, item.href))
        .length

    let animIndex = 0

    return (
        <aside className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ''}`}>
            {/* Logo */}
            <div className={styles.header}>
                <Link href="/dashboard" className={styles.logo}>
                    <div className={styles.logoIcon}>
                        <ShieldCheck size={18} strokeWidth={2.5} />
                    </div>
                    <span className={styles.logoText}>Veltra <span style={{ color: '#a8ff3e', fontSize: '0.72em', fontWeight: 700, letterSpacing: '0.08em' }}>RPS</span></span>
                </Link>
                <button
                    className={styles.collapseBtn}
                    onClick={toggleSidebar}
                    aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {isCollapsed ? <ChevronRight size={14} strokeWidth={2.5} /> : <ChevronLeft size={14} strokeWidth={2.5} />}
                </button>
            </div>

            {/* Current plan pill */}
            {!isCollapsed && (
                <div style={{
                    margin: '0 16px 12px',
                    padding: '5px 10px',
                    background: 'rgba(168,255,62,0.1)',
                    border: '1px solid rgba(168,255,62,0.2)',
                    borderRadius: '9999px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: '#a8ff3e',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    letterSpacing: '0.03em',
                }}>
                    <Zap size={11} />
                    {PLAN_DISPLAY_NAMES[userPlan] ?? userPlan} Plan
                    {lockedCount > 0 && (
                        <span style={{ marginLeft: 'auto', color: 'rgba(255,255,255,0.3)', fontSize: '0.68rem' }}>
                            {lockedCount} locked
                        </span>
                    )}
                </div>
            )}

            {/* Navigation */}
            <nav className={styles.nav}>
                {navGroups.map((group, groupIdx) => (
                    <div key={groupIdx} className={styles.navGroup}>
                        {group.label && !isCollapsed && (
                            <div className={styles.navGroupLabel}>{group.label}</div>
                        )}
                        {group.label && isCollapsed && (
                            <div className={styles.navGroupDivider} />
                        )}

                        {group.items.map((item) => {
                            const Icon = item.icon
                            const isActive = pathname === item.href ||
                                (item.href !== '/dashboard' && pathname.startsWith(item.href))
                            const locked = item.minPlan ? isRouteLocked(userPlan, item.href) : false
                            const currentIndex = animIndex++
                            const minPlanName = item.minPlan ? PLAN_DISPLAY_NAMES[item.minPlan] : ''

                            return (
                                <motion.div
                                    key={item.href}
                                    initial={{ opacity: 0, x: -16 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.3, delay: 0.08 + currentIndex * 0.03, ease: 'easeOut' }}
                                    title={locked && isCollapsed ? `${item.label} — ${minPlanName}+ plan required` : undefined}
                                >
                                    <Link
                                        href={item.href}
                                        className={`${styles.navItem} ${isActive ? styles.active : ''} ${locked ? styles.navItemLocked : ''}`}
                                        title={isCollapsed ? item.label : undefined}
                                    >
                                        <span className={styles.navIcon}>
                                            <Icon size={16} strokeWidth={isActive ? 2.5 : 1.75} />
                                        </span>
                                        <span className={styles.navLabel}>{item.label}</span>

                                        {/* Lock badge */}
                                        {locked && !isCollapsed && (
                                            <span className={styles.lockBadge} title={`${minPlanName}+ plan`}>
                                                <LockIcon size={10} strokeWidth={2.5} />
                                                {!isCollapsed && <span>{minPlanName}+</span>}
                                            </span>
                                        )}
                                        {locked && isCollapsed && (
                                            <span className={styles.lockDot} />
                                        )}

                                        {/* Regular badge (only if not locked) */}
                                        {item.badge && !locked && !isCollapsed && (
                                            <span
                                                className={styles.navBadge}
                                                style={badgeStyles[item.badge.variant]}
                                            >
                                                {item.badge.text}
                                            </span>
                                        )}
                                    </Link>
                                </motion.div>
                            )
                        })}
                    </div>
                ))}
            </nav>

            {/* Footer */}
            <motion.div
                className={styles.footer}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.35, ease: 'easeOut' }}
            >
                {/* Upgrade Card — only shown if not on top plan */}
                {userPlan !== 'ENTERPRISE' && userPlan !== 'PRO_AGENCY' && (
                    <div className={styles.upgradeCard}>
                        <div className={styles.upgradeTitle}>
                            {isCollapsed ? '⬆' : (<>Upgrade from <strong>{PLAN_DISPLAY_NAMES[userPlan]}</strong></>)}
                        </div>
                        {!isCollapsed && (
                            <div className={styles.upgradeDesc}>
                                {lockedCount > 0
                                    ? `Unlock ${lockedCount} protected ${lockedCount === 1 ? 'feature' : 'features'}`
                                    : 'Get more sites, faster checks & reports'}
                            </div>
                        )}
                        <Link href="/dashboard/billing" className={styles.upgradeBtn}>
                            {isCollapsed ? '↑' : 'Upgrade Plan'}
                        </Link>
                    </div>
                )}

                <Link href="/docs" className={styles.navItem} title={isCollapsed ? 'Help' : undefined}>
                    <span className={styles.navIcon}>
                        <HelpCircle size={16} strokeWidth={1.75} />
                    </span>
                    <span className={styles.navLabel}>Help &amp; Docs</span>
                </Link>
                <button
                    className={styles.logoutBtn}
                    onClick={handleLogout}
                    title={isCollapsed ? 'Logout' : undefined}
                >
                    <span className={styles.navIcon}>
                        <LogOut size={16} strokeWidth={1.75} />
                    </span>
                    <span className={styles.logoutLabel}>Logout</span>
                </button>
            </motion.div>
        </aside>
    )
}
