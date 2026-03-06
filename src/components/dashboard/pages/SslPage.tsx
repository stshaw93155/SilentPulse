'use client'

import { Lock, Timer, WarningTriangle, CheckCircle } from 'iconoir-react'
import styles from './DashPages.module.css'

interface SslCheck {
    isValid: boolean
    daysRemaining: number | null
    issuer: string | null
    validTo: Date | null
    errorMessage: string | null
    checkedAt: Date
}

interface Website {
    id: string
    name: string
    url: string
    isUp: boolean
    lastChecked: Date | null
    sslChecks: SslCheck[]
}

function getSslBadge(ssl: SslCheck | undefined) {
    if (!ssl) return { label: 'No scan yet', cls: styles.badgeGray }
    if (!ssl.isValid) return { label: ssl.errorMessage ? 'Invalid' : 'Error', cls: styles.badgeRed }
    if (ssl.daysRemaining !== null && ssl.daysRemaining < 0) return { label: 'Expired', cls: styles.badgeRed }
    if (ssl.daysRemaining !== null && ssl.daysRemaining < 14) return { label: `Expires in ${ssl.daysRemaining}d`, cls: styles.badgeRed }
    if (ssl.daysRemaining !== null && ssl.daysRemaining < 30) return { label: `Expires in ${ssl.daysRemaining}d`, cls: styles.badgeAmber }
    return { label: 'Valid', cls: styles.badgeGreen }
}

export default function SslPage({ websites }: { websites: Website[] }) {
    const valid = websites.filter(w => w.sslChecks[0]?.isValid && (w.sslChecks[0]?.daysRemaining ?? 999) >= 30).length
    const expiring = websites.filter(w => { const d = w.sslChecks[0]?.daysRemaining; return d !== null && d !== undefined && d >= 0 && d < 30 }).length
    const invalid = websites.filter(w => { const ssl = w.sslChecks[0]; return ssl && !ssl.isValid }).length

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>SSL Certificates</h1>
                    <p className={styles.subtitle}>Monitor certificate validity and expiry across all your websites.</p>
                </div>
            </div>

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconGreen}`}><Lock width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={styles.statNum}>{valid}</div>
                    <div className={styles.statLabel}>Valid Certs</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconAmber}`}><Timer width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${expiring > 0 ? styles.amber : ''}`}>{expiring}</div>
                    <div className={styles.statLabel}>Expiring Soon</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconRed}`}><WarningTriangle width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${invalid > 0 ? styles.red : ''}`}>{invalid}</div>
                    <div className={styles.statLabel}>Invalid / Error</div>
                </div>
            </div>

            {expiring > 0 && (
                <div className={styles.alertBanner}>
                    <span className={styles.alertBannerIcon}><WarningTriangle width={16} height={16} color="#92400e" /></span>
                    <span>{expiring} certificate{expiring > 1 ? 's' : ''} expiring within 30 days — renew now to avoid downtime.</span>
                </div>
            )}

            {websites.length === 0 ? (
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}><Lock width={32} height={32} strokeWidth={1.25} /></div>
                    <div className={styles.emptyTitle}>No websites yet</div>
                    <div className={styles.emptyDesc}>Add a website to start monitoring SSL certificates automatically.</div>
                    <a href="/dashboard/websites" className={styles.emptyBtn}>Add Website</a>
                </div>
            ) : (
                <div className={styles.tableCard}>
                    <div className={styles.tableCardHead}>
                        <div>
                            <div className={styles.cardTitle}>All Certificates</div>
                            <div className={styles.cardSubtitle}>{websites.length} website{websites.length !== 1 ? 's' : ''} monitored</div>
                        </div>
                    </div>
                    <div className={styles.tableHead} style={{ gridTemplateColumns: '2fr 1.5fr 1.5fr 1fr' }}>
                        <span>Website</span>
                        <span>Issuer</span>
                        <span>Expires</span>
                        <span>Status</span>
                    </div>
                    {websites.map(site => {
                        const ssl = site.sslChecks[0]
                        const badge = getSslBadge(ssl)
                        return (
                            <div key={site.id} className={styles.tableRow} style={{ gridTemplateColumns: '2fr 1.5fr 1.5fr 1fr' }}>
                                <div className={styles.siteMeta}>
                                    <div className={styles.siteName}>{site.name}</div>
                                    <div className={styles.siteUrl}>{site.url}</div>
                                </div>
                                <div className={styles.muted}>{ssl?.issuer || '—'}</div>
                                <div className={styles.muted}>
                                    {ssl?.validTo
                                        ? new Date(ssl.validTo).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                                        : '—'}
                                </div>
                                <span className={`${styles.badge} ${badge.cls}`}>{badge.label}</span>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
