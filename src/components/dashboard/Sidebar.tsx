'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    Zap, LayoutDashboard, Globe, Link2, Bell,
    Settings, HelpCircle, LogOut, ChevronLeft, ChevronRight,
    ShieldCheck, Server, Globe2, Lock, Gauge, TrendingDown, FileText
} from '@/lib/icons'
import { motion } from 'motion/react'
import { useState } from 'react'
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
    }[]
}

const navGroups: NavGroup[] = [
    {
        // No label for top group
        items: [
            { href: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
            { href: '/dashboard/websites', icon: Globe, label: 'Websites' },
            { href: '/dashboard/broken-links', icon: Link2, label: 'Broken Links' },
        ],
    },
    {
        label: 'HEALTH',
        items: [
            { href: '/dashboard/ssl', icon: ShieldCheck, label: 'SSL Certificates' },
            { href: '/dashboard/dns', icon: Server, label: 'DNS Health' },
            { href: '/dashboard/cdn', icon: Globe2, label: 'CDN & Regions' },
            { href: '/dashboard/security', icon: Lock, label: 'Security Audit' },
        ],
    },
    {
        label: 'INSIGHTS',
        items: [
            { href: '/dashboard/performance', icon: Gauge, label: 'Performance' },
            { href: '/dashboard/revenue', icon: TrendingDown, label: 'Revenue Loss' },
            { href: '/dashboard/reports', icon: FileText, label: 'PDF Reports' },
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

export default function DashboardSidebar() {
    const pathname = usePathname()
    const [isCollapsed, setIsCollapsed] = useState(false)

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

    // Flatten all items for animation index counter
    let animIndex = 0

    return (
        <aside className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ''}`}>
            {/* Logo */}
            <div className={styles.header}>
                <Link href="/dashboard" className={styles.logo}>
                    <div className={styles.logoIcon}>
                        <Zap size={18} strokeWidth={2.5} />
                    </div>
                    <span className={styles.logoText}>SilentPulse</span>
                </Link>
                <button
                    className={styles.collapseBtn}
                    onClick={toggleSidebar}
                    aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {isCollapsed ? <ChevronRight size={14} strokeWidth={2.5} /> : <ChevronLeft size={14} strokeWidth={2.5} />}
                </button>
            </div>

            {/* Navigation */}
            <nav className={styles.nav}>
                {navGroups.map((group, groupIdx) => (
                    <div key={groupIdx} className={styles.navGroup}>
                        {/* Group label */}
                        {group.label && !isCollapsed && (
                            <div className={styles.navGroupLabel}>{group.label}</div>
                        )}
                        {group.label && isCollapsed && (
                            <div className={styles.navGroupDivider} />
                        )}

                        {/* Group items */}
                        {group.items.map((item) => {
                            const Icon = item.icon
                            const isActive = pathname === item.href ||
                                (item.href !== '/dashboard' && pathname.startsWith(item.href))
                            const currentIndex = animIndex++

                            return (
                                <motion.div
                                    key={item.href}
                                    initial={{ opacity: 0, x: -16 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.3, delay: 0.08 + currentIndex * 0.03, ease: 'easeOut' }}
                                >
                                    <Link
                                        href={item.href}
                                        className={`${styles.navItem} ${isActive ? styles.active : ''}`}
                                        title={isCollapsed ? item.label : undefined}
                                    >
                                        <span className={styles.navIcon}>
                                            <Icon size={16} strokeWidth={isActive ? 2.5 : 1.75} />
                                        </span>
                                        <span className={styles.navLabel}>{item.label}</span>
                                        {item.badge && !isCollapsed && (
                                            <span
                                                className={styles.navBadge}
                                                style={badgeStyles[item.badge.variant]}
                                            >
                                                {item.badge.text}
                                            </span>
                                        )}
                                        {/* Collapsed badge dot for alerts */}
                                        {item.badge && isCollapsed && item.badge.variant === 'alert' && (
                                            <span className={styles.navBadgeDot} />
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
                {/* Premium Upgrade Card */}
                <div className={styles.upgradeCard}>
                    <div className={styles.upgradeTitle}>SilentPulse<br />Premium</div>
                    <div className={styles.upgradeDesc}>Unlock unlimited websites &amp; real-time alerts</div>
                    <Link href="/dashboard/billing" className={styles.upgradeBtn}>Get Now</Link>
                </div>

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
