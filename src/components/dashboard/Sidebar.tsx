'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    Zap, LayoutDashboard, Globe, Link2, Bell,
    Settings, HelpCircle, LogOut, ChevronLeft, ChevronRight
} from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import styles from './Sidebar.module.css'

const navItems = [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
    { href: '/dashboard/websites', icon: Globe, label: 'Websites' },
    { href: '/dashboard/broken-links', icon: Link2, label: 'Broken Links' },
    { href: '/dashboard/alerts', icon: Bell, label: 'Alerts' },
    { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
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
                {navItems.map((item, index) => {
                    const Icon = item.icon
                    const isActive = pathname === item.href ||
                        (item.href !== '/dashboard' && pathname.startsWith(item.href))

                    return (
                        <motion.div
                            key={item.href}
                            initial={{ opacity: 0, x: -16 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.3, delay: 0.1 + index * 0.04, ease: 'easeOut' }}
                        >
                            <Link
                                href={item.href}
                                className={`${styles.navItem} ${isActive ? styles.active : ''}`}
                                title={isCollapsed ? item.label : undefined}
                            >
                                <span className={styles.navIcon}>
                                    <Icon size={18} strokeWidth={isActive ? 2.5 : 1.8} />
                                </span>
                                <span className={styles.navLabel}>{item.label}</span>
                            </Link>
                        </motion.div>
                    )
                })}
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
                        <HelpCircle size={18} strokeWidth={1.8} />
                    </span>
                    <span className={styles.navLabel}>Help &amp; Docs</span>
                </Link>
                <button
                    className={styles.logoutBtn}
                    onClick={handleLogout}
                    title={isCollapsed ? 'Logout' : undefined}
                >
                    <span className={styles.navIcon}>
                        <LogOut size={18} strokeWidth={1.8} />
                    </span>
                    <span className={styles.logoutLabel}>Logout</span>
                </button>
            </motion.div>
        </aside>
    )
}
