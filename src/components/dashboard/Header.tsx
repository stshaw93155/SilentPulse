'use client'

import { useState } from 'react'
import { Bell, Search, Plus, User, ChevronDown } from 'lucide-react'
import Link from 'next/link'
import styles from './Header.module.css'

interface UserData {
    name: string | null
    email: string
    planTier: string
}

export default function DashboardHeader({ user }: { user: UserData | null }) {
    const [isProfileOpen, setIsProfileOpen] = useState(false)

    const displayName = user?.name || user?.email?.split('@')[0] || 'User'
    const displayEmail = user?.email || ''
    const planLabel = user?.planTier ? `${user.planTier.charAt(0)}${user.planTier.slice(1).toLowerCase()} Plan` : 'Free Plan'

    return (
        <header className={styles.header}>
            <div className={styles.left}>
                <div className={styles.searchWrapper}>
                    <Search size={18} className={styles.searchIcon} />
                    <input
                        type="text"
                        className={styles.searchInput}
                        placeholder="Search websites..."
                    />
                </div>
            </div>

            <div className={styles.right}>
                <Link href="/dashboard/websites/new" className={styles.addBtn}>
                    <Plus size={18} />
                    <span>Add Website</span>
                </Link>

                <button className={styles.iconBtn} aria-label="Notifications">
                    <Bell size={20} />
                </button>

                <div className={styles.profileWrapper}>
                    <button
                        className={styles.profileBtn}
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                    >
                        <div className={styles.avatar}>
                            <User size={18} />
                        </div>
                        <ChevronDown size={16} className={styles.chevron} />
                    </button>

                    {isProfileOpen && (
                        <div className={styles.profileMenu}>
                            <div className={styles.profileInfo}>
                                <p className={styles.profileName}>{displayName}</p>
                                <p className={styles.profileEmail}>{displayEmail}</p>
                                <span className={styles.planBadge}>{planLabel}</span>
                            </div>
                            <div className={styles.profileDivider} />
                            <Link href="/dashboard/settings" className={styles.profileItem}>
                                Settings
                            </Link>
                            <Link href="/dashboard/billing" className={styles.profileItem}>
                                Billing
                            </Link>
                            <div className={styles.profileDivider} />
                            <button
                                className={styles.profileItemDanger}
                                onClick={async () => {
                                    await fetch('/api/auth/logout', { method: 'POST' })
                                    window.location.href = '/login'
                                }}
                            >
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}
