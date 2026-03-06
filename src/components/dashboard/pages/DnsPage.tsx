'use client'

import { CheckCircle, WarningTriangle, Server, Globe } from 'iconoir-react'
import styles from './DashPages.module.css'

interface DnsCheck {
    isMatch: boolean
    resolvedIps: string
    errorMessage: string | null
    checkedAt: Date
}

interface Website {
    id: string
    name: string
    url: string
    lastChecked: Date | null
    dnsChecks: DnsCheck[]
}

export default function DnsPage({ websites }: { websites: Website[] }) {
    const healthy = websites.filter(w => { const d = w.dnsChecks[0]; return !d || (d.isMatch && !d.errorMessage) }).length
    const issues = websites.length - healthy
    const noScan = websites.filter(w => w.dnsChecks.length === 0).length

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>DNS Health</h1>
                    <p className={styles.subtitle}>Track DNS record consistency and propagation for all monitored sites.</p>
                </div>
            </div>

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconGreen}`}><CheckCircle width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${styles.green}`}>{healthy}</div>
                    <div className={styles.statLabel}>Healthy</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconRed}`}><WarningTriangle width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${issues > 0 ? styles.red : ''}`}>{issues}</div>
                    <div className={styles.statLabel}>DNS Issues</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconBlue}`}><Server width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={styles.statNum}>{websites.length - noScan}</div>
                    <div className={styles.statLabel}>Scanned</div>
                </div>
            </div>

            {websites.length === 0 ? (
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}><Globe width={32} height={32} strokeWidth={1.25} /></div>
                    <div className={styles.emptyTitle}>No websites yet</div>
                    <div className={styles.emptyDesc}>Add a website to start monitoring DNS health automatically.</div>
                    <a href="/dashboard/websites" className={styles.emptyBtn}>Add Website</a>
                </div>
            ) : (
                <div className={styles.tableCard}>
                    <div className={styles.tableCardHead}>
                        <div>
                            <div className={styles.cardTitle}>DNS Records</div>
                            <div className={styles.cardSubtitle}>A records, CNAMEs, and propagation status</div>
                        </div>
                    </div>
                    <div className={styles.tableHead} style={{ gridTemplateColumns: '2fr 2fr 1.5fr 1fr' }}>
                        <span>Website</span>
                        <span>Resolved IPs</span>
                        <span>Last Checked</span>
                        <span>Status</span>
                    </div>
                    {websites.map(site => {
                        const dns = site.dnsChecks[0]
                        const isHealthy = !dns || (dns.isMatch && !dns.errorMessage)
                        const ips = dns ? (() => {
                            try { return (JSON.parse(dns.resolvedIps) as string[]).slice(0, 2).join(', ') } catch { return dns.resolvedIps }
                        })() : '—'
                        return (
                            <div key={site.id} className={styles.tableRow} style={{ gridTemplateColumns: '2fr 2fr 1.5fr 1fr' }}>
                                <div className={styles.siteMeta}>
                                    <div className={styles.siteName}>{site.name}</div>
                                    <div className={styles.siteUrl}>{site.url}</div>
                                </div>
                                <div className={styles.muted} style={{ fontFamily: 'monospace', fontSize: 12 }}>{ips}</div>
                                <div className={styles.muted}>
                                    {dns ? new Date(dns.checkedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Never'}
                                </div>
                                <span className={`${styles.badge} ${isHealthy ? styles.badgeGreen : styles.badgeRed}`}>
                                    {isHealthy ? 'Healthy' : 'Issue'}
                                </span>
                            </div>
                        )
                    })}
                </div>
            )}

            <div className={styles.infoBox}>
                <strong>What we check:</strong> A records, CNAME resolution, NS authority, and propagation consistency. DNS checks run automatically on every scheduled scan.
            </div>
        </div>
    )
}
