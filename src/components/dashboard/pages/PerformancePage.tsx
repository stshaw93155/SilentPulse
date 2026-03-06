'use client'

import { Flash, CheckCircle, WarningTriangle } from 'iconoir-react'
import styles from './DashPages.module.css'

interface UptimeCheck {
    responseTime: number
    isUp: boolean
    checkedAt: Date
}

interface Website {
    id: string
    name: string
    url: string
    lastChecked: Date | null
    uptimeChecks: UptimeCheck[]
}

const T = 500 // APDEX satisfaction threshold (ms)

function calcApdex(checks: UptimeCheck[]): number {
    const valid = checks.filter(c => c.isUp)
    if (valid.length === 0) return 0
    let satisfied = 0, tolerated = 0
    for (const c of valid) {
        if (c.responseTime <= T) satisfied++
        else if (c.responseTime <= T * 4) tolerated++
    }
    return Math.round(((satisfied + tolerated / 2) / valid.length) * 100) / 100
}

function apdexLevel(score: number): { label: string; color: string; badgeCls: string } {
    if (score >= 0.94) return { label: 'Excellent', color: '#3a7d00', badgeCls: styles.badgeGreen }
    if (score >= 0.85) return { label: 'Good', color: '#3a7d00', badgeCls: styles.badgeGreen }
    if (score >= 0.70) return { label: 'Fair', color: '#d97706', badgeCls: styles.badgeAmber }
    if (score >= 0.50) return { label: 'Poor', color: '#ea580c', badgeCls: styles.badgeAmber }
    return { label: 'Critical', color: '#ef4444', badgeCls: styles.badgeRed }
}

function avgRt(checks: UptimeCheck[]): number | null {
    const v = checks.filter(c => c.isUp)
    return v.length ? Math.round(v.reduce((s, c) => s + c.responseTime, 0) / v.length) : null
}

export default function PerformancePage({ websites }: { websites: Website[] }) {
    const scores = websites.map(w => calcApdex(w.uptimeChecks))
    const avgApdex = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2) : '—'
    const worst = websites.filter(w => calcApdex(w.uptimeChecks) < 0.70).length
    const excellent = websites.filter(w => calcApdex(w.uptimeChecks) >= 0.85).length

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>Performance</h1>
                    <p className={styles.subtitle}>APDEX scores and response time trends based on your uptime check history.</p>
                </div>
            </div>

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconGreen}`}><Flash width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={styles.statNum} style={{ fontSize: '1.8rem' }}>{avgApdex}</div>
                    <div className={styles.statLabel}>Avg APDEX Score</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconGreen}`}><CheckCircle width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${styles.green}`}>{excellent}</div>
                    <div className={styles.statLabel}>Good / Excellent</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconRed}`}><WarningTriangle width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${worst > 0 ? styles.red : ''}`}>{worst}</div>
                    <div className={styles.statLabel}>Need Attention</div>
                </div>
            </div>

            <div className={styles.infoBox}>
                <strong>APDEX</strong> (Application Performance Index) scores user satisfaction 0.0–1.0 using a T={T}ms threshold.&nbsp;
                Excellent ≥ 0.94 · Good ≥ 0.85 · Fair ≥ 0.70 · Poor &lt; 0.50 · Critical &lt; 0.50.
            </div>

            {websites.length === 0 ? (
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}><Flash width={32} height={32} strokeWidth={1.25} /></div>
                    <div className={styles.emptyTitle}>No websites yet</div>
                    <div className={styles.emptyDesc}>Add a website to start tracking performance metrics and APDEX scores.</div>
                    <a href="/dashboard/websites" className={styles.emptyBtn}>Add Website</a>
                </div>
            ) : (
                <div className={styles.tableCard}>
                    <div className={styles.tableCardHead}>
                        <div>
                            <div className={styles.cardTitle}>APDEX Scores</div>
                            <div className={styles.cardSubtitle}>Calculated from last 100 uptime checks per site</div>
                        </div>
                    </div>
                    <div className={styles.tableHead} style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr' }}>
                        <span>Website</span>
                        <span>APDEX</span>
                        <span>Avg Response</span>
                        <span>Checks</span>
                        <span>Grade</span>
                    </div>
                    {websites.map(site => {
                        const score = calcApdex(site.uptimeChecks)
                        const { label, color, badgeCls } = apdexLevel(score)
                        const avg = avgRt(site.uptimeChecks)
                        const pct = Math.max(3, score * 100)
                        return (
                            <div key={site.id} className={styles.tableRow} style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr' }}>
                                <div className={styles.siteMeta}>
                                    <div className={styles.siteName}>{site.name}</div>
                                    <div className={styles.siteUrl}>{site.url}</div>
                                    <div className={styles.apdexBar}>
                                        <div className={styles.apdexBarFill} style={{ width: `${pct}%`, background: color }} />
                                    </div>
                                </div>
                                <div className={styles.apdexBig} style={{ color, fontSize: '1.4rem' }}>
                                    {site.uptimeChecks.length === 0 ? '—' : score.toFixed(2)}
                                </div>
                                <div className={styles.muted}>{avg !== null ? `${avg}ms` : '—'}</div>
                                <div className={styles.muted}>{site.uptimeChecks.length}</div>
                                {site.uptimeChecks.length > 0 ? (
                                    <span className={`${styles.badge} ${badgeCls}`}>{label}</span>
                                ) : (
                                    <span className={`${styles.badge} ${styles.badgeGray}`}>No data</span>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
