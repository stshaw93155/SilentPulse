'use client'

import { useState, useRef, useEffect } from 'react'
import { Bell, Search, Plus, User, ChevronDown, AlertCircle, CheckCircle, Clock } from 'lucide-react'
import Link from 'next/link'
import styles from './Header.module.css'

interface UserData {
    name: string | null
    email: string
    planTier: string
}

interface Notification {
    id: string
    type: string
    title: string
    message: string
    time: string
    read: boolean
}

export default function DashboardHeader({ user }: { user: UserData | null }) {
    const [isProfileOpen, setIsProfileOpen] = useState(false)
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [isLoading, setIsLoading] = useState(true)
    const notifTimeoutRef = useRef<NodeJS.Timeout | null>(null)

    const displayName = user?.name || user?.email?.split('@')[0] || 'User'
    const displayEmail = user?.email || ''
    const planLabel = user?.planTier ? `${user.planTier.charAt(0)}${user.planTier.slice(1).toLowerCase()} Plan` : 'Free Plan'

    // Fetch real notifications
    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const response = await fetch('/api/notifications')
                if (response.ok) {
                    const data = await response.json()
                    setNotifications(data.notifications || [])
                    setUnreadCount(data.unreadCount || 0)
                }
            } catch (error) {
                console.error('Error fetching notifications:', error)
            } finally {
                setIsLoading(false)
            }
        }

        fetchNotifications()

        // Refresh notifications every 60 seconds
        const interval = setInterval(fetchNotifications, 60000)

        return () => clearInterval(interval)
    }, [])

    const handleNotificationMouseEnter = () => {
        if (notifTimeoutRef.current) {
            clearTimeout(notifTimeoutRef.current)
        }
        setIsNotificationsOpen(true)
    }

    const handleNotificationMouseLeave = () => {
        // Add a small delay before closing to make it easier to move mouse to dropdown
        notifTimeoutRef.current = setTimeout(() => {
            setIsNotificationsOpen(false)
        }, 200)
    }

    const getNotificationIcon = (type: string) => {
        switch (type) {
            case 'down':
                return <AlertCircle size={16} className={styles.notifIconError} />
            case 'success':
                return <CheckCircle size={16} className={styles.notifIconSuccess} />
            case 'warning':
                return <Clock size={16} className={styles.notifIconWarning} />
            default:
                return <Bell size={16} />
        }
    }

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

                {/* Notifications */}
                <div
                    className={styles.notificationWrapper}
                    onMouseEnter={handleNotificationMouseEnter}
                    onMouseLeave={handleNotificationMouseLeave}
                >
                    <button
                        className={styles.iconBtn}
                        aria-label="Notifications"
                    >
                        <Bell size={20} />
                        {unreadCount > 0 && (
                            <span className={styles.badge}>{unreadCount}</span>
                        )}
                    </button>

                    {isNotificationsOpen && (
                        <div className={styles.notificationMenu}>
                            <div className={styles.notificationHeader}>
                                <h3>Notifications</h3>
                                {unreadCount > 0 && (
                                    <span className={styles.unreadBadge}>{unreadCount} new</span>
                                )}
                            </div>
                            <div className={styles.notificationList}>
                                {notifications.length > 0 ? (
                                    notifications.map(notif => (
                                        <div
                                            key={notif.id}
                                            className={`${styles.notificationItem} ${!notif.read ? styles.notificationUnread : ''}`}
                                        >
                                            <div className={styles.notifIcon}>
                                                {getNotificationIcon(notif.type)}
                                            </div>
                                            <div className={styles.notifContent}>
                                                <h4>{notif.title}</h4>
                                                <p>{notif.message}</p>
                                                <span className={styles.notifTime}>{notif.time}</span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className={styles.notificationEmpty}>
                                        <Bell size={32} />
                                        <p>No notifications</p>
                                    </div>
                                )}
                            </div>
                            <div className={styles.notificationFooter}>
                                <Link href="/dashboard/alerts">View all alerts</Link>
                            </div>
                        </div>
                    )}
                </div>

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
