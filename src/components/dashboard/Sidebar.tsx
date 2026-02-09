'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    Zap, LayoutDashboard, Globe, Link2, Bell,
    Settings, HelpCircle, LogOut, ChevronLeft, ChevronRight
} from 'lucide-react'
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
        // Dispatch event for main content to listen
        window.dispatchEvent(new CustomEvent('sidebar-toggle', {
            detail: { collapsed: newState }
        }))
    }

    return (
        <aside className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ''}`}>
            <div className={styles.header}>
                <Link href="/dashboard" className={styles.logo}>
                    <div className={styles.logoIcon}>
                        <Zap size={20} />
                    </div>
                    <span className={styles.logoText}>BrokFinder</span>
                </Link>
                <button
                    className={styles.collapseBtn}
                    onClick={toggleSidebar}
                    aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
            </div>

            <nav className={styles.nav}>
                {navItems.map((item) => {
                    const Icon = item.icon
                    const isActive = pathname === item.href ||
                        (item.href !== '/dashboard' && pathname.startsWith(item.href))

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`${styles.navItem} ${isActive ? styles.active : ''}`}
                            title={isCollapsed ? item.label : undefined}
                        >
                            <span className={styles.navIcon}><Icon size={20} /></span>
                            <span className={styles.navLabel}>{item.label}</span>
                        </Link>
                    )
                })}
            </nav>

            <div className={styles.footer}>
                <Link href="/docs" className={styles.navItem} title={isCollapsed ? 'Help' : undefined}>
                    <span className={styles.navIcon}><HelpCircle size={20} /></span>
                    <span className={styles.navLabel}>Help & Docs</span>
                </Link>
                <button
                    className={styles.logoutBtn}
                    onClick={handleLogout}
                    title={isCollapsed ? 'Logout' : undefined}
                >
                    <span className={styles.navIcon}><LogOut size={20} /></span>
                    <span className={styles.logoutLabel}>Logout</span>
                </button>
            </div>
        </aside >
    )
}
