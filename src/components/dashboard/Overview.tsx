'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
    Globe, CheckCircle, XCircle, Link2, AlertTriangle,
    TrendingUp, Clock, ArrowRight, Plus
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
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
    const { stats, websites, recentIncidents } = data
    const [showOnboarding, setShowOnboarding] = useState(false)

    useEffect(() => {
        // Show onboarding if user has no websites and hasn't dismissed it before
        if (typeof window !== 'undefined') {
            const hasCompletedOnboarding = localStorage.getItem('brokfinder_onboarding_complete')
            if (stats.totalWebsites === 0 && !hasCompletedOnboarding) {
                setShowOnboarding(true)
            }
        }
    }, [stats.totalWebsites])

    return (
        <>
            <OnboardingModal
                isOpen={showOnboarding}
                onClose={() => setShowOnboarding(false)}
            />
            <div className={styles.overview}>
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

                {/* Stats Cards */}
                <div className={styles.statsGrid}>
                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: 'var(--primary-100)', color: 'var(--primary-600)' }}>
                            <Globe size={24} />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statValue}>{stats.totalWebsites}</span>
                            <span className={styles.statLabel}>Total Websites</span>
                        </div>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: 'var(--success-100)', color: 'var(--success-600)' }}>
                            <CheckCircle size={24} />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statValue}>{stats.websitesUp}</span>
                            <span className={styles.statLabel}>Sites Up</span>
                        </div>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: 'var(--error-100)', color: 'var(--error-600)' }}>
                            <XCircle size={24} />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statValue}>{stats.websitesDown}</span>
                            <span className={styles.statLabel}>Sites Down</span>
                        </div>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: 'var(--warning-100)', color: 'var(--warning-600)' }}>
                            <Link2 size={24} />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statValue}>{stats.totalBrokenLinks}</span>
                            <span className={styles.statLabel}>Broken Links</span>
                        </div>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: 'var(--primary-100)', color: 'var(--primary-600)' }}>
                            <TrendingUp size={24} />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statValue}>{stats.overallUptime}%</span>
                            <span className={styles.statLabel}>24h Uptime</span>
                        </div>
                    </div>
                </div>

                <div className={styles.mainGrid}>
                    {/* Websites List */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>Your Websites</h2>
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
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>Recent Incidents</h2>
                        </div>

                        {recentIncidents.length === 0 ? (
                            <div className={styles.emptyStateSmall}>
                                <CheckCircle size={32} className={styles.emptyIconSuccess} />
                                <p>No incidents in the last 7 days</p>
                            </div>
                        ) : (
                            <div className={styles.incidentList}>
                                {recentIncidents.map(incident => (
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
                </div>
            </div>
        </>
    )
}

