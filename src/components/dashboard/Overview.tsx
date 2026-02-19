'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
    Globe, CheckCircle, XCircle, Link2, AlertTriangle,
    TrendingUp, Clock, ArrowRight, Plus, Activity, Zap,
    Check, Settings, Bell, Mail,
    MessageSquare, Phone, Webhook, Power, Trash2
} from 'lucide-react'
import { motion } from 'motion/react'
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
    hourlyUptime: boolean[]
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
    const { stats, hourlyUptime, websites, recentIncidents, alertConfigs } = data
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
        if (typeof window !== 'undefined') {
            const hasCompletedOnboarding = localStorage.getItem('SilentPulse_onboarding_complete')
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
                {/* ── Page Header ── */}
                <motion.div
                    className={styles.header}
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                >
                    <div>
                        <h1 className={styles.title}>Dashboard</h1>
                        <p className={styles.subtitle}>Monitor your websites at a glance</p>
                    </div>
                    <div className={styles.headerRight}>
                        <Link href="/dashboard/websites/new" className={styles.addBtn}>
                            <Plus size={18} />
                            Add Website
                        </Link>
                    </div>
                </motion.div>

                {/* ── Two Column Layout ── */}
                <div className={styles.columns}>
                    {/* ════ LEFT COLUMN ════ */}
                    <div className={styles.mainCol}>

                        {/* ── Uptime Overview (hero card) ── */}
                        <motion.div className={styles.card}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.1, ease: 'easeOut' }}
                        >
                            <div className={styles.cardHead}>
                                <div className={styles.cardHeadLeft}>
                                    <Activity size={18} className={styles.cardIcon} />
                                    <span className={styles.cardLabel}>Watching</span>
                                </div>
                                <div className={styles.uptimeBadge}>
                                    <TrendingUp size={14} />
                                    {stats.overallUptime}%
                                </div>
                            </div>
                            <div className={styles.uptimeValue}>
                                <span className={styles.bigNumber}>{stats.overallUptime}%</span>
                                <span className={styles.bigLabel}>Overall Uptime · 24h</span>
                            </div>
                            <div className={styles.activityGrid}>
                                {hourlyUptime.map((isUp, i) => {
                                    const hour = (new Date().getHours() - (23 - i) + 24) % 24
                                    return (
                                        <div
                                            key={i}
                                            className={`${styles.activityBar} ${isUp ? styles.barUp : styles.barDown}`}
                                            title={`${hour}:00 — ${isUp ? 'Up' : 'Down'}`}
                                        />
                                    )
                                })}
                            </div>
                            <div className={styles.chartFooter}>
                                <span className={styles.chartLabel}>24 hours ago</span>
                                <span className={styles.chartLabel}>Now</span>
                            </div>
                        </motion.div>

                        {/* ── Websites (horizontal cards) ── */}
                        <motion.div className={styles.card}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.18, ease: 'easeOut' }}
                        >
                            <div className={styles.cardHead}>
                                <div className={styles.cardHeadLeft}>
                                    <Globe size={18} className={styles.cardIcon} />
                                    <span className={styles.cardLabel}>Your Websites</span>
                                </div>
                                <Link href="/dashboard/websites" className={styles.viewAll}>
                                    <ArrowRight size={16} />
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
                                <div className={styles.websiteCards}>
                                    {websites.slice(0, 4).map(website => (
                                        <Link
                                            key={website.id}
                                            href={`/dashboard/websites/${website.id}`}
                                            className={styles.websiteCard}
                                        >
                                            <div className={styles.wcTop}>
                                                <div className={styles.wcStatus}>
                                                    <span className={`${styles.dot} ${website.isUp ? styles.dotUp : styles.dotDown}`} />
                                                </div>
                                                <div className={styles.wcInfo}>
                                                    <span className={styles.wcName}>{website.name}</span>
                                                    <span className={styles.wcUrl}>{website.url.replace(/^https?:\/\//, '')}</span>
                                                </div>
                                                {website.isUp ? (
                                                    <span className={styles.wcBadgeUp}>
                                                        <TrendingUp size={12} />
                                                        Up
                                                    </span>
                                                ) : (
                                                    <span className={styles.wcBadgeDown}>
                                                        <XCircle size={12} />
                                                        Down
                                                    </span>
                                                )}
                                            </div>
                                            <div className={styles.wcStats}>
                                                <span className={styles.wcStat}>
                                                    <Clock size={12} />
                                                    {website.responseTime ? `${website.responseTime}ms` : '—'}
                                                </span>
                                                {website.brokenLinksCount > 0 && (
                                                    <span className={styles.wcBroken}>
                                                        <Link2 size={12} />
                                                        {website.brokenLinksCount}
                                                    </span>
                                                )}
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </motion.div>

                        {/* ── Configured Alerts ── */}
                        <motion.div className={styles.card}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.26, ease: 'easeOut' }}
                        >
                            <div className={styles.cardHead}>
                                <div className={styles.cardHeadLeft}>
                                    <Bell size={18} className={styles.cardIcon} />
                                    <span className={styles.cardLabel}>Configured Alerts</span>
                                </div>
                                <Link href="/dashboard/alerts" className={styles.viewAll}>
                                    <ArrowRight size={16} />
                                </Link>
                            </div>

                            {alertConfigs.length === 0 ? (
                                <div className={styles.emptySmall}>
                                    <Bell size={32} style={{ opacity: 0.4 }} />
                                    <p>No alerts configured</p>
                                    <Link href="/dashboard/alerts" className={styles.emptyLink}>Add Alert</Link>
                                </div>
                            ) : (
                                <div className={styles.alertsGrid}>
                                    {alertConfigs.map(alert => {
                                        const Icon = channelIcons[alert.channel] || Bell
                                        return (
                                            <div key={alert.id} className={`${styles.alertCard} ${!alert.isEnabled ? styles.alertOff : ''}`}>
                                                <div className={styles.alertTop}>
                                                    <div className={styles.alertIcon}>
                                                        <Icon size={16} />
                                                    </div>
                                                    <div className={styles.alertInfo}>
                                                        <span className={styles.alertChannel}>{alert.channel}</span>
                                                        <span className={styles.alertDest}>{alert.destination}</span>
                                                    </div>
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
                        </motion.div>
                    </div>

                    {/* ════ RIGHT COLUMN ════ */}
                    <div className={styles.sideCol}>

                        {/* ── Recent Incidents ── */}
                        <motion.div className={styles.card}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.08, ease: 'easeOut' }}
                        >
                            <div className={styles.cardHead}>
                                <div className={styles.cardHeadLeft}>
                                    <AlertTriangle size={18} className={styles.cardIcon} />
                                    <span className={styles.cardLabel}>Recent Incidents</span>
                                </div>
                                <Link href="/dashboard/incidents" className={styles.viewAll}>
                                    <ArrowRight size={16} />
                                </Link>
                            </div>

                            {recentIncidents.length === 0 ? (
                                <div className={styles.emptySmall}>
                                    <CheckCircle size={32} className={styles.emptySuccess} />
                                    <p>No incidents in the last 7 days</p>
                                </div>
                            ) : (
                                <div className={styles.incidentList}>
                                    {recentIncidents.slice(0, 6).map(incident => (
                                        <div key={incident.id} className={styles.incidentRow}>
                                            <div className={styles.incidentDot}>
                                                <AlertTriangle size={14} />
                                            </div>
                                            <div className={styles.incidentContent}>
                                                <span className={styles.incidentSite}>{incident.websiteName}</span>
                                                <span className={styles.incidentType}>
                                                    {incident.type === 'DOWNTIME' ? 'Site Down' : incident.type}
                                                </span>
                                            </div>
                                            <span className={styles.incidentTime}>
                                                {formatDistanceToNow(new Date(incident.startedAt), { addSuffix: true })}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </motion.div>

                        {/* ── System Summary ── */}
                        <motion.div className={styles.card}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.12, ease: 'easeOut' }}
                        >
                            <div className={styles.cardHead}>
                                <div className={styles.cardHeadLeft}>
                                    <Zap size={18} className={styles.cardIcon} />
                                    <span className={styles.cardLabel}>My Dashboard</span>
                                </div>
                                <Link href="/dashboard/websites" className={styles.viewAll}>
                                    <ArrowRight size={16} />
                                </Link>
                            </div>

                            <div className={styles.summaryHero}>
                                <span className={styles.summaryBig}>{stats.totalWebsites}</span>
                                <span className={styles.summaryUnit}>Total</span>
                            </div>

                            <div className={styles.summaryStats}>
                                <div className={styles.summaryStat}>
                                    <div className={styles.summaryBar} style={{
                                        background: '#A3FF3F',
                                        height: `${Math.max(stats.totalWebsites > 0 ? (stats.websitesUp / stats.totalWebsites) * 100 : 0, 8)}%`
                                    }} />
                                    <span className={styles.summaryStatVal}>{stats.websitesUp}</span>
                                    <span className={styles.summaryStatLabel}>Up</span>
                                </div>
                                <div className={styles.summaryStat}>
                                    <div className={styles.summaryBar} style={{
                                        background: '#ef4444',
                                        height: `${Math.max(stats.totalWebsites > 0 ? (stats.websitesDown / stats.totalWebsites) * 100 : 0, 8)}%`
                                    }} />
                                    <span className={styles.summaryStatVal}>{stats.websitesDown}</span>
                                    <span className={styles.summaryStatLabel}>Down</span>
                                </div>
                                <div className={styles.summaryStat}>
                                    <div className={styles.summaryBar} style={{
                                        background: '#f59e0b',
                                        height: `${Math.max(stats.totalBrokenLinks > 0 ? Math.min(stats.totalBrokenLinks * 5, 100) : 0, 8)}%`
                                    }} />
                                    <span className={styles.summaryStatVal}>{stats.totalBrokenLinks}</span>
                                    <span className={styles.summaryStatLabel}>Broken</span>
                                </div>
                                <div className={styles.summaryStat}>
                                    <div className={styles.summaryBar} style={{
                                        background: '#8B5CF6',
                                        height: `${Math.max(avgResponseTime > 0 ? Math.min(avgResponseTime / 10, 100) : 0, 8)}%`
                                    }} />
                                    <span className={styles.summaryStatVal}>{avgResponseTime}ms</span>
                                    <span className={styles.summaryStatLabel}>Avg</span>
                                </div>
                            </div>
                        </motion.div>

                        {/* ── Quick Links ── */}
                        <motion.div className={styles.card}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.2, ease: 'easeOut' }}
                        >
                            <div className={styles.quickLinks}>
                                <Link href="/dashboard/websites/new" className={styles.quickLink}>
                                    <div className={styles.qlIcon} style={{ background: 'rgba(139,92,246,0.12)', color: '#8B5CF6' }}>
                                        <Plus size={18} />
                                    </div>
                                    <span>Add Website</span>
                                    <ArrowRight size={14} className={styles.qlArrow} />
                                </Link>
                                <Link href="/dashboard/broken-links" className={styles.quickLink}>
                                    <div className={styles.qlIcon} style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
                                        <Link2 size={18} />
                                    </div>
                                    <span>Fix Broken Links</span>
                                    <ArrowRight size={14} className={styles.qlArrow} />
                                </Link>
                                <Link href="/dashboard/settings" className={styles.quickLink}>
                                    <div className={styles.qlIcon} style={{ background: 'rgba(107,114,128,0.12)', color: '#6b7280' }}>
                                        <Settings size={18} />
                                    </div>
                                    <span>Settings</span>
                                    <ArrowRight size={14} className={styles.qlArrow} />
                                </Link>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div >
        </>
    )
}
