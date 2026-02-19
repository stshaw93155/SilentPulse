'use client'

import { CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'
import styles from './PublicStatusPage.module.css'

interface StatusData {
    name: string
    url: string
    isUp: boolean
    lastCheck: Date | null
    uptime: {
        day: number
        week: number
        month: number
        quarter: number
    }
    dailyUptime: Array<{ date: string; uptime: number }>
    incidents: Array<{
        id: string
        type: string
        startedAt: Date
        resolvedAt: Date | null
        duration: number | null
    }>
}

export default function PublicStatusPage({ data }: { data: StatusData }) {
    const getUptimeClass = (uptime: number) => {
        if (uptime >= 99.9) return styles.excellent
        if (uptime >= 99) return styles.good
        if (uptime >= 95) return styles.fair
        return styles.poor
    }

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div className={styles.container}>
                    <h1 className={styles.title}>{data.name} Status</h1>
                    <a href={data.url} target="_blank" rel="noopener noreferrer" className={styles.url}>
                        {data.url}
                    </a>
                </div>
            </header>

            <main className={styles.main}>
                <div className={styles.container}>
                    {/* Current Status */}
                    <div className={`${styles.statusBanner} ${data.isUp ? styles.up : styles.down}`}>
                        <div className={styles.statusIcon}>
                            {data.isUp ? <CheckCircle size={32} /> : <XCircle size={32} />}
                        </div>
                        <div className={styles.statusInfo}>
                            <span className={styles.statusText}>
                                {data.isUp ? 'All Systems Operational' : 'Service Disruption'}
                            </span>
                            <span className={styles.lastUpdate}>
                                Last checked: {data.lastCheck
                                    ? formatDistanceToNow(new Date(data.lastCheck), { addSuffix: true })
                                    : 'Never'}
                            </span>
                        </div>
                    </div>

                    {/* Uptime Stats */}
                    <div className={styles.statsGrid}>
                        <div className={styles.statCard}>
                            <span className={styles.statLabel}>24 Hours</span>
                            <span className={`${styles.statValue} ${getUptimeClass(data.uptime.day)}`}>
                                {data.uptime.day}%
                            </span>
                        </div>
                        <div className={styles.statCard}>
                            <span className={styles.statLabel}>7 Days</span>
                            <span className={`${styles.statValue} ${getUptimeClass(data.uptime.week)}`}>
                                {data.uptime.week}%
                            </span>
                        </div>
                        <div className={styles.statCard}>
                            <span className={styles.statLabel}>30 Days</span>
                            <span className={`${styles.statValue} ${getUptimeClass(data.uptime.month)}`}>
                                {data.uptime.month}%
                            </span>
                        </div>
                        <div className={styles.statCard}>
                            <span className={styles.statLabel}>90 Days</span>
                            <span className={`${styles.statValue} ${getUptimeClass(data.uptime.quarter)}`}>
                                {data.uptime.quarter}%
                            </span>
                        </div>
                    </div>

                    {/* Uptime Graph */}
                    <div className={styles.card}>
                        <h2 className={styles.cardTitle}>90-Day Uptime History</h2>
                        <div className={styles.uptimeGraph}>
                            {data.dailyUptime.map((day, i) => (
                                <div
                                    key={i}
                                    className={`${styles.uptimeBar} ${day.uptime === 100 ? styles.uptimeFull :
                                            day.uptime >= 95 ? styles.uptimeGood :
                                                day.uptime >= 50 ? styles.uptimePartial :
                                                    styles.uptimeDown
                                        }`}
                                    title={`${day.date}: ${day.uptime}% uptime`}
                                />
                            ))}
                        </div>
                        <div className={styles.uptimeLegend}>
                            <span>90 days ago</span>
                            <span>Today</span>
                        </div>
                    </div>

                    {/* Incidents */}
                    <div className={styles.card}>
                        <h2 className={styles.cardTitle}>Recent Incidents</h2>
                        {data.incidents.length === 0 ? (
                            <div className={styles.noIncidents}>
                                <CheckCircle size={32} />
                                <p>No incidents in the last 90 days</p>
                            </div>
                        ) : (
                            <div className={styles.incidentList}>
                                {data.incidents.map(incident => (
                                    <div key={incident.id} className={styles.incident}>
                                        <div className={styles.incidentHeader}>
                                            <div className={styles.incidentIcon}>
                                                <AlertTriangle size={16} />
                                            </div>
                                            <span className={styles.incidentType}>
                                                {incident.type === 'DOWNTIME' ? 'Downtime' : incident.type}
                                            </span>
                                            <span className={styles.incidentDate}>
                                                {format(new Date(incident.startedAt), 'MMM d, yyyy HH:mm')}
                                            </span>
                                        </div>
                                        <div className={styles.incidentDetails}>
                                            <span>
                                                Duration: {incident.duration
                                                    ? formatDuration(incident.duration)
                                                    : incident.resolvedAt
                                                        ? 'Resolved'
                                                        : 'Ongoing'}
                                            </span>
                                            {incident.resolvedAt && (
                                                <span className={styles.resolved}>✓ Resolved</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <footer className={styles.footer}>
                <div className={styles.container}>
                    <p>
                        Powered by <a href="/" target="_blank">SilentPulse</a> — Website Uptime Monitoring
                    </p>
                </div>
            </footer>
        </div>
    )
}

function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds} seconds`
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    return `${hours}h ${mins}m`
}
