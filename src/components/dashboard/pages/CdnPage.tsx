'use client'

import { Globe, WarningTriangle, Flash, Map } from 'iconoir-react'
import styles from './DashPages.module.css'

interface UptimeCheck {
    responseTime: number
    isUp: boolean
    checkedAt: Date
    region: string
}

interface Website {
    id: string
    name: string
    url: string
    isUp: boolean
    lastChecked: Date | null
    uptimeChecks: UptimeCheck[]
}

const REGIONS = [
    { code: 'us-east', label: 'US East', flag: '🇺🇸' },
    { code: 'us-west', label: 'US West', flag: '🇺🇸' },
    { code: 'eu-west', label: 'Europe', flag: '🇪🇺' },
    { code: 'asia-pacific', label: 'Asia Pacific', flag: '🇸🇬' },
    { code: 'global', label: 'Global', flag: '🌐' },
]

function rtClass(rt: number | null, isUp: boolean, cssStyles: Record<string, string>) {
    if (!isUp) return cssStyles.regionTimeRed
    if (!rt) return cssStyles.muted
    if (rt < 300) return cssStyles.regionTimeGreen
    if (rt < 800) return cssStyles.muted
    return cssStyles.regionTimeRed
}

export default function CdnPage({ websites }: { websites: Website[] }) {
    const online = websites.filter(w => w.isUp).length
    const down = websites.length - online
    const allRts = websites.flatMap(w => w.uptimeChecks.map(c => c.responseTime)).filter(Boolean)
    const avgRt = allRts.length ? Math.round(allRts.reduce((a, b) => a + b, 0) / allRts.length) : null

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>CDN & Regions</h1>
                    <p className={styles.subtitle}>Multi-region availability checks to detect edge node and CDN failures.</p>
                </div>
            </div>

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconGreen}`}><Globe width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${styles.green}`}>{online}</div>
                    <div className={styles.statLabel}>Sites Online</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconRed}`}><WarningTriangle width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${down > 0 ? styles.red : ''}`}>{down}</div>
                    <div className={styles.statLabel}>Sites Down</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconBlue}`}><Flash width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={styles.statNum} style={{ fontSize: '1.6rem' }}>{avgRt !== null ? `${avgRt}ms` : '—'}</div>
                    <div className={styles.statLabel}>Avg Response</div>
                </div>
            </div>

            {websites.length === 0 ? (
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}><Map width={32} height={32} strokeWidth={1.25} /></div>
                    <div className={styles.emptyTitle}>No websites yet</div>
                    <div className={styles.emptyDesc}>Add a website to start monitoring CDN performance across regions.</div>
                    <a href="/dashboard/websites" className={styles.emptyBtn}>Add Website</a>
                </div>
            ) : (
                <div className={styles.cdnGrid}>
                    {websites.map(site => {
                        const latest = site.uptimeChecks[0]
                        return (
                            <div key={site.id} className={styles.cdnCard}>
                                <div className={styles.cdnCardHeader}>
                                    <div className={styles.siteMeta}>
                                        <div className={styles.siteName}>{site.name}</div>
                                        <div className={styles.siteUrl}>{site.url}</div>
                                    </div>
                                    <span className={`${styles.badge} ${site.isUp ? styles.badgeGreen : styles.badgeRed}`}>
                                        {site.isUp ? 'Online' : 'Down'}
                                    </span>
                                </div>
                                <div className={styles.regionsGrid}>
                                    {REGIONS.map(region => {
                                        const check = site.uptimeChecks.find(c => c.region === region.code) ?? latest
                                        const rt = check?.responseTime ?? null
                                        return (
                                            <div key={region.code} className={styles.regionItem}>
                                                <span className={styles.regionFlag}>{region.flag}</span>
                                                <span className={styles.regionLabel}>{region.label}</span>
                                                <span className={rtClass(rt, site.isUp, styles as unknown as Record<string, string>)}>
                                                    {!site.isUp ? 'Down' : rt ? `${rt}ms` : '—'}
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>
                                {site.lastChecked && (
                                    <div className={styles.muted} style={{ fontSize: 11, marginTop: 10 }}>
                                        Last check: {new Date(site.lastChecked).toLocaleString()}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
