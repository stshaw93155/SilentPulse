'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
    Globe, CheckCircle, XCircle, Link2, AlertTriangle,
    TrendingUp, Clock, ArrowRight, Plus, Activity, Zap,
    BarChart3, Check, Settings, FileText, Bell, Mail,
    MessageSquare, Phone, Webhook, Power, Trash2
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import styles from './Overview.module.css'
import OnboardingModal from './OnboardingModal'

interface DashboardData {
    stats: {
        totalWebsites: number
        websitesUp: number
        websitesDown: number
        totalBrokenLinks: number
        activeIncidents: number
        overallUptime: number
    }
    websites: Array<{
        id: string
        name: string
        url: string
        isUp: boolean
        lastCheck: Date | null
        responseTime: number | null
        brokenLinksCount: number
        hasActiveIncident: boolean
    }>
    recentIncidents: Array<{
        id: string
        websiteName: string
        websiteUrl: string
        type: string
        startedAt: Date
        resolvedAt: Date | null
        duration: number | null
    }>
    alertConfigs: Array<{
        id: string
        channel: string
        destination: string
        alertTypes: string[]
        isEnabled: boolean
        websiteId: string | null
        websiteName: string
    }>
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
    const { stats, websites, recentIncidents, alertConfigs } = data
    const [showOnboarding, setShowOnboarding] = useState(false)

    const channelIcons: Record<string, typeof Mail> = {
        EMAIL: Mail,
        SLACK: MessageSquare,
        DISCORD: MessageSquare,
        SMS: Phone,
        WEBHOOK: Webhook,
    }

    const handleToggle = async (id: string, enabled: boolean) => {
        try {
            const res = await fetch(`/api/alerts/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isEnabled: !enabled }),
            })

            if (!res.ok) {
                const error = await res.json()
                console.error('Failed to toggle alert:', error)
                alert('Failed to update alert: ' + (error.error || 'Unknown error'))
                return
            }

            window.location.reload()
        } catch (err) {
            console.error('Error toggling alert:', err)
            alert('Failed to update alert')
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this alert configuration?')) return

        try {
            const res = await fetch(`/api/alerts/${id}`, { method: 'DELETE' })

            if (!res.ok) {
                const error = await res.json()
                console.error('Failed to delete alert:', error)
                alert('Failed to delete alert: ' + (error.error || 'Unknown error'))
                return
            }

            window.location.reload()
        } catch (err) {
            console.error('Error deleting alert:', err)
            alert('Failed to delete alert')
        }
    }

    useEffect(() => {
        // Show onboarding if user has no websites and hasn't dismissed it before
        if (typeof window !== 'undefined') {
            const hasCompletedOnboarding = localStorage.getItem('brokfinder_onboarding_complete')
            if (stats.totalWebsites === 0 && !hasCompletedOnboarding) {
                setShowOnboarding(true)
            }
        }
    }, [stats.totalWebsites])

    const avgResponseTime = websites.length > 0
        ? Math.round(websites.reduce((acc, w) => acc + (w.responseTime || 0), 0) / websites.length)
        : 0

    return (
        <>
            <OnboardingModal
                isOpen={showOnboarding}
                onClose={() => setShowOnboarding(false)}
            />
            <div className={styles.overview}>
                {/* Header */}
                <div className={styles.header}>
                    <div>
                        <h1 className={styles.title}>Dashboard</h1>
                        <p className={styles.subtitle}>Monitor your websites at a glance</p>
                    </div>
                    <Link href="/dashboard/websites/new" className={styles.addBtn}>
                        <Plus size={18} />
                        Add Website
                    </Link>
                </div>

                {/* Bento Grid */}
                <div className={styles.bentoGrid}>
                    {/* Quick Actions - Top Left */}
                    <div className={`${styles.bentoCard} ${styles.quickActions}`}>
                        <h3 className={styles.bentoTitle}>Quick Actions</h3>
                        <div className={styles.actionsGrid}>
                            <Link href="/dashboard/websites/new" className={styles.actionItem}>
                                <div className={styles.actionIcon} style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                                    <Plus size={20} />
                                </div>
                                <span>Add Website</span>
                            </Link>
                            <Link href="/dashboard/websites" className={styles.actionItem}>
                                <div className={styles.actionIcon} style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                                    <Globe size={20} />
                                </div>
                                <span>View All Sites</span>
                            </Link>
                            <Link href="/dashboard/broken-links" className={styles.actionItem}>
                                <div className={styles.actionIcon} style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
                                    <Link2 size={20} />
                                </div>
                                <span>Fix Links</span>
                            </Link>
                            <Link href="/dashboard/settings" className={styles.actionItem}>
                                <div className={styles.actionIcon} style={{ background: 'linear-gradient(135deg, #6b7280, #4b5563)' }}>
                                    <Settings size={20} />
                                </div>
                                <span>Settings</span>
                            </Link>
                        </div>
                    </div>

                    {/* Stats Overview - Top Center/Right */}
                    <div className={`${styles.bentoCard} ${styles.statsOverview}`}>
                        <div className={styles.statRow}>
                            <div className={styles.miniStat}>
                                <div className={styles.miniStatIcon} style={{ background: 'var(--primary-100)', color: 'var(--primary-600)' }}>
                                    <Globe size={18} />
                                </div>
                                <div className={styles.miniStatContent}>
                                    <span className={styles.miniStatValue}>{stats.totalWebsites}</span>
                                    <span className={styles.miniStatLabel}>Websites</span>
                                </div>
                            </div>
                            <div className={styles.miniStat}>
                                <div className={styles.miniStatIcon} style={{ background: 'var(--success-100)', color: 'var(--success-600)' }}>
                                    <CheckCircle size={18} />
                                </div>
                                <div className={styles.miniStatContent}>
                                    <span className={styles.miniStatValue}>{stats.websitesUp}</span>
                                    <span className={styles.miniStatLabel}>Up</span>
                                </div>
                            </div>
                            <div className={styles.miniStat}>
                                <div className={styles.miniStatIcon} style={{ background: 'var(--error-100)', color: 'var(--error-600)' }}>
                                    <XCircle size={18} />
                                </div>
                                <div className={styles.miniStatContent}>
                                    <span className={styles.miniStatValue}>{stats.websitesDown}</span>
                                    <span className={styles.miniStatLabel}>Down</span>
                                </div>
                            </div>
                        </div>
                        <div className={styles.statDivider} />
                        <div className={styles.statRow}>
                            <div className={styles.miniStat}>
                                <div className={styles.miniStatIcon} style={{ background: 'var(--warning-100)', color: 'var(--warning-600)' }}>
                                    <Link2 size={18} />
                                </div>
                                <div className={styles.miniStatContent}>
                                    <span className={styles.miniStatValue}>{stats.totalBrokenLinks}</span>
                                    <span className={styles.miniStatLabel}>Broken Links</span>
                                </div>
                            </div>
                            <div className={styles.miniStat}>
                                <div className={styles.miniStatIcon} style={{ background: 'var(--primary-100)', color: 'var(--primary-600)' }}>
                                    <Clock size={18} />
                                </div>
                                <div className={styles.miniStatContent}>
                                    <span className={styles.miniStatValue}>{avgResponseTime}ms</span>
                                    <span className={styles.miniStatLabel}>Avg Response</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Activity Chart - Top Right */}
                    <div className={`${styles.bentoCard} ${styles.activityCard}`}>
                        <h3 className={styles.bentoTitle}>24h Activity</h3>
                        <div className={styles.activityGrid}>
                            {Array.from({ length: 24 }, (_, i) => {
                                // Simulate activity data - in real app, this would come from actual monitoring data
                                const isActive = stats.overallUptime >= 95 ? Math.random() > 0.05 : Math.random() > 0.3
                                const hour = (new Date().getHours() - (23 - i) + 24) % 24
                                return (
                                    <div
                                        key={i}
                                        className={`${styles.activityBlock} ${isActive ? styles.active : styles.inactive}`}
                                        title={`${hour}:00 - ${isActive ? 'Up' : 'Down'}`}
                                    />
                                )
                            })}
                        </div>
                        <div className={styles.activityFooter}>
                            <div className={styles.activityStat}>
                                <TrendingUp size={16} />
                                <span>{stats.overallUptime}% uptime</span>
                            </div>
                            <span className={styles.activityLabel}>Last 24 hours</span>
                        </div>
                    </div>

                    {/* Websites List - Large Card */}
                    <div className={`${styles.bentoCard} ${styles.websitesCard}`}>
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>
                                <Activity size={18} />
                                Your Websites
                            </h2>
                            <Link href="/dashboard/websites" className={styles.viewAllLink}>
                                View all <ArrowRight size={14} />
                            </Link>
                        </div>

                        {websites.length === 0 ? (
                            <div className={styles.emptyState}>
                                <Globe size={48} className={styles.emptyIcon} />
                                <h3>No websites yet</h3>
                                <p>Add your first website to start monitoring</p>
                                <Link href="/dashboard/websites/new" className={styles.emptyBtn}>
                                    <Plus size={18} />
                                    Add Website
                                </Link>
                            </div>
                        ) : (
                            <div className={styles.websiteList}>
                                {websites.slice(0, 5).map(website => (
                                    <Link
                                        key={website.id}
                                        href={`/dashboard/websites/${website.id}`}
                                        className={styles.websiteItem}
                                    >
                                        <div className={styles.websiteStatus}>
                                            <span className={`${styles.statusDot} ${website.isUp ? styles.up : styles.down}`} />
                                        </div>
                                        <div className={styles.websiteInfo}>
                                            <span className={styles.websiteName}>{website.name}</span>
                                            <span className={styles.websiteUrl}>{website.url}</span>
                                        </div>
                                        <div className={styles.websiteMeta}>
                                            {website.responseTime && (
                                                <span className={styles.responseTime}>
                                                    <Clock size={12} />
                                                    {website.responseTime}ms
                                                </span>
                                            )}
                                            {website.brokenLinksCount > 0 && (
                                                <span className={styles.brokenCount}>
                                                    <Link2 size={12} />
                                                    {website.brokenLinksCount}
                                                </span>
                                            )}
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Recent Incidents */}
                    <div className={`${styles.bentoCard} ${styles.incidentsCard}`}>
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>
                                <AlertTriangle size={18} />
                                Recent Incidents
                            </h2>
                        </div>

                        {recentIncidents.length === 0 ? (
                            <div className={styles.emptyStateSmall}>
                                <CheckCircle size={32} className={styles.emptyIconSuccess} />
                                <p>No incidents in the last 7 days</p>
                            </div>
                        ) : (
                            <div className={styles.incidentList}>
                                {recentIncidents.slice(0, 4).map(incident => (
                                    <div key={incident.id} className={styles.incidentItem}>
                                        <div className={styles.incidentIcon}>
                                            <AlertTriangle size={16} />
                                        </div>
                                        <div className={styles.incidentInfo}>
                                            <span className={styles.incidentSite}>{incident.websiteName}</span>
                                            <span className={styles.incidentType}>
                                                {incident.type === 'DOWNTIME' ? 'Site Down' : incident.type}
                                            </span>
                                        </div>
                                        <div className={styles.incidentTime}>
                                            {formatDistanceToNow(new Date(incident.startedAt), { addSuffix: true })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Status Badge */}
                    <div className={`${styles.bentoCard} ${styles.statusBadge}`}>
                        <div className={styles.statusContent}>
                            <Zap size={24} className={styles.statusIcon} />
                            <div className={styles.statusText}>
                                <div className={styles.statusTitle}>System Status</div>
                                <div className={styles.statusValue}>
                                    <Check size={16} />
                                    All Systems Operational
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Alert Configs */}
                    <div className={`${styles.bentoCard} ${styles.alertsCard}`}>
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>
                                <Bell size={18} />
                                Configured Alerts
                            </h2>
                            <Link href="/dashboard/alerts" className={styles.viewAllLink}>
                                View all <ArrowRight size={14} />
                            </Link>
                        </div>

                        {alertConfigs.length === 0 ? (
                            <div className={styles.emptyStateSmall}>
                                <Bell size={32} style={{ opacity: 0.4 }} />
                                <p>No alerts configured</p>
                                <Link href="/dashboard/alerts" className={styles.emptyLink}>
                                    Add Alert
                                </Link>
                            </div>
                        ) : (
                            <div className={styles.alertsList}>
                                {alertConfigs.map(alert => {
                                    const Icon = channelIcons[alert.channel] || Bell
                                    return (
                                        <div key={alert.id} className={`${styles.alertItem} ${!alert.isEnabled ? styles.alertDisabled : ''}`}>
                                            <div className={styles.alertIconWrapper}>
                                                <Icon size={16} />
                                            </div>
                                            <div className={styles.alertDetails}>
                                                <span className={styles.alertChannel}>{alert.channel}</span>
                                                <span className={styles.alertDest}>{alert.destination}</span>
                                            </div>
                                            <div className={styles.alertActions}>
                                                <button
                                                    className={`${styles.alertToggle} ${alert.isEnabled ? styles.alertEnabled : ''}`}
                                                    onClick={() => handleToggle(alert.id, alert.isEnabled)}
                                                    title={alert.isEnabled ? 'Disable' : 'Enable'}
                                                >
                                                    <Power size={14} />
                                                </button>
                                                <button
                                                    className={styles.alertDelete}
                                                    onClick={() => handleDelete(alert.id)}
                                                    title="Delete"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}
