import Link from 'next/link'
import { ArrowLeft, Zap, CheckCircle, XCircle, Clock, Activity } from 'lucide-react'
import styles from './status.module.css'

export const metadata = {
    title: 'Status Page | SilentPulse',
    description: 'Current system status and uptime for SilentPulse services',
}

export default function StatusPage() {
    return (
        <div className={styles.page}>
            <div className={styles.bgOrb1}></div>
            <div className={styles.bgOrb2}></div>
            <div className={styles.container}>
                <Link href="/" className={styles.backLink}>
                    <ArrowLeft size={16} />
                    Back to Home
                </Link>

                <header className={styles.header}>
                    <div className={styles.statusBadge}>
                        <CheckCircle size={20} />
                        All Systems Operational
                    </div>
                    <h1>System <span>Status</span></h1>
                    <p className={styles.subtitle}>
                        Real-time status and uptime monitoring for all SilentPulse services
                    </p>
                </header>

                <div className={styles.content}>
                    <section className={styles.services}>
                        <h2>Current Status</h2>

                        <div className={styles.serviceItem}>
                            <div className={styles.serviceInfo}>
                                <div className={styles.serviceHeader}>
                                    <CheckCircle size={20} className={styles.statusUp} />
                                    <h3>Website Monitoring</h3>
                                </div>
                                <p>Uptime checks and monitoring services</p>
                            </div>
                            <div className={styles.serviceStatus}>
                                <span className={styles.statusLabel}>Operational</span>
                                <span className={styles.uptime}>99.98% uptime</span>
                            </div>
                        </div>

                        <div className={styles.serviceItem}>
                            <div className={styles.serviceInfo}>
                                <div className={styles.serviceHeader}>
                                    <CheckCircle size={20} className={styles.statusUp} />
                                    <h3>Broken Link Detection</h3>
                                </div>
                                <p>Link crawling and analysis services</p>
                            </div>
                            <div className={styles.serviceStatus}>
                                <span className={styles.statusLabel}>Operational</span>
                                <span className={styles.uptime}>99.95% uptime</span>
                            </div>
                        </div>

                        <div className={styles.serviceItem}>
                            <div className={styles.serviceInfo}>
                                <div className={styles.serviceHeader}>
                                    <CheckCircle size={20} className={styles.statusUp} />
                                    <h3>Email Alerts</h3>
                                </div>
                                <p>Notification delivery system</p>
                            </div>
                            <div className={styles.serviceStatus}>
                                <span className={styles.statusLabel}>Operational</span>
                                <span className={styles.uptime}>99.99% uptime</span>
                            </div>
                        </div>

                        <div className={styles.serviceItem}>
                            <div className={styles.serviceInfo}>
                                <div className={styles.serviceHeader}>
                                    <CheckCircle size={20} className={styles.statusUp} />
                                    <h3>API & Dashboard</h3>
                                </div>
                                <p>Web application and API endpoints</p>
                            </div>
                            <div className={styles.serviceStatus}>
                                <span className={styles.statusLabel}>Operational</span>
                                <span className={styles.uptime}>99.97% uptime</span>
                            </div>
                        </div>

                        <div className={styles.serviceItem}>
                            <div className={styles.serviceInfo}>
                                <div className={styles.serviceHeader}>
                                    <CheckCircle size={20} className={styles.statusUp} />
                                    <h3>Database</h3>
                                </div>
                                <p>Data storage and retrieval services</p>
                            </div>
                            <div className={styles.serviceStatus}>
                                <span className={styles.statusLabel}>Operational</span>
                                <span className={styles.uptime}>99.99% uptime</span>
                            </div>
                        </div>
                    </section>

                    <section className={styles.stats}>
                        <h2>Overall Performance</h2>
                        <div className={styles.statsGrid}>
                            <div className={styles.statCard}>
                                <Activity size={24} />
                                <div className={styles.statValue}>99.97%</div>
                                <div className={styles.statLabel}>30-Day Uptime</div>
                            </div>
                            <div className={styles.statCard}>
                                <Clock size={24} />
                                <div className={styles.statValue}>142ms</div>
                                <div className={styles.statLabel}>Avg Response Time</div>
                            </div>
                            <div className={styles.statCard}>
                                <CheckCircle size={24} />
                                <div className={styles.statValue}>0</div>
                                <div className={styles.statLabel}>Active Incidents</div>
                            </div>
                        </div>
                    </section>

                    <section className={styles.history}>
                        <h2>Recent Incidents</h2>
                        <div className={styles.historyItem}>
                            <div className={styles.historyHeader}>
                                <CheckCircle size={16} className={styles.resolved} />
                                <h3>Scheduled Maintenance - Database Upgrade</h3>
                            </div>
                            <p className={styles.historyDate}>January 15, 2026 - 2:00 AM UTC (30 minutes)</p>
                            <p>Successfully upgraded database infrastructure with zero data loss. All services resumed normal operation.</p>
                        </div>

                        <div className={styles.historyItem}>
                            <div className={styles.historyHeader}>
                                <CheckCircle size={16} className={styles.resolved} />
                                <h3>Brief API Slowdown</h3>
                            </div>
                            <p className={styles.historyDate}>December 28, 2025 - 3:45 PM UTC (15 minutes)</p>
                            <p>Temporary increase in API response times due to traffic spike. Automatically resolved by load balancing.</p>
                        </div>

                        <div className={styles.noIncidents}>
                            <Zap size={32} />
                            <p>No major incidents in the past 90 days. We maintain 99.9%+ uptime across all services.</p>
                        </div>
                    </section>
                </div>

                <section className={styles.cta}>
                    <h2>Questions About Our Status?</h2>
                    <p>
                        For real-time updates and incident notifications, follow us or contact support.
                    </p>
                    <Link href="/support" className={styles.primaryButton}>
                        Contact Support
                    </Link>
                </section>
            </div>
        </div>
    )
}
