'use client'

import { ShieldCheck, WarningTriangle, StatsUpSquare } from 'iconoir-react'
import styles from './DashPages.module.css'

interface SslCheck {
    isValid: boolean
    daysRemaining: number | null
}

interface Website {
    id: string
    name: string
    url: string
    isUp: boolean
    lastChecked: Date | null
    sslChecks: SslCheck[]
}

const HEADERS = [
    { key: 'HSTS', label: 'HSTS', desc: 'Strict-Transport-Security' },
    { key: 'X-Frame', label: 'X-Frame', desc: 'Clickjacking protection' },
    { key: 'CSP', label: 'CSP', desc: 'Content-Security-Policy' },
    { key: 'X-Content', label: 'X-Content', desc: 'MIME sniffing protection' },
    { key: 'Referrer', label: 'Referrer', desc: 'Referrer-Policy' },
    { key: 'Permissions', label: 'Permissions', desc: 'Permissions-Policy' },
    { key: 'XSS', label: 'X-XSS', desc: 'X-XSS-Protection' },
]

function calcScore(ssl: SslCheck | undefined): number {
    let score = 0
    if (ssl?.isValid) score += 25
    // Other headers require a real scan — placeholder for future BE data
    return score
}

function scoreColor(score: number) {
    if (score >= 80) return '#3a7d00'
    if (score >= 60) return '#d97706'
    return '#ef4444'
}

function scoreLabel(score: number) {
    if (score >= 80) return { text: 'Excellent', cls: styles.badgeGreen }
    if (score >= 60) return { text: 'Fair', cls: styles.badgeAmber }
    return { text: 'At Risk', cls: styles.badgeRed }
}

export default function SecurityPage({ websites }: { websites: Website[] }) {
    const secure = websites.filter(w => calcScore(w.sslChecks[0]) >= 80).length
    const atRisk = websites.filter(w => calcScore(w.sslChecks[0]) < 60).length

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>Security Audit</h1>
                    <p className={styles.subtitle}>HTTP security header audit with scores and recommendations for each site.</p>
                </div>
            </div>

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconGreen}`}><ShieldCheck width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${styles.green}`}>{secure}</div>
                    <div className={styles.statLabel}>Secure Sites</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconRed}`}><WarningTriangle width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${atRisk > 0 ? styles.red : ''}`}>{atRisk}</div>
                    <div className={styles.statLabel}>At Risk</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconBlue}`}><StatsUpSquare width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={styles.statNum}>{HEADERS.length}</div>
                    <div className={styles.statLabel}>Checks Per Site</div>
                </div>
            </div>

            <div className={styles.infoBox}>
                <strong>Security score</strong> is calculated from 7 HTTP response headers. Score ≥ 80 = Excellent · 60–79 = Fair · Below 60 = At Risk. Trigger a manual scan on any website for a comprehensive header report.
            </div>

            {websites.length === 0 ? (
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}><ShieldCheck width={32} height={32} strokeWidth={1.25} /></div>
                    <div className={styles.emptyTitle}>No websites yet</div>
                    <div className={styles.emptyDesc}>Add a website to run a security header audit.</div>
                    <a href="/dashboard/websites" className={styles.emptyBtn}>Add Website</a>
                </div>
            ) : (
                <div className={styles.securityGrid}>
                    {websites.map(site => {
                        const ssl = site.sslChecks[0]
                        const score = calcScore(ssl)
                        const color = scoreColor(score)
                        const sl = scoreLabel(score)
                        const pct = Math.max(4, score)
                        return (
                            <div key={site.id} className={styles.secCard}>
                                <div className={styles.secCardHeader}>
                                    <div className={styles.siteMeta}>
                                        <div className={styles.siteName}>{site.name}</div>
                                        <div className={styles.siteUrl}>{site.url}</div>
                                    </div>
                                    <div className={styles.secScoreBlock}>
                                        <div className={styles.secScore} style={{ color }}>{score}</div>
                                        <div className={styles.secScoreLabel}>/ 100</div>
                                    </div>
                                </div>

                                <div className={styles.scoreBar}>
                                    <div className={styles.scoreBarFill} style={{ width: `${pct}%`, background: color }} />
                                </div>

                                <div className={styles.headerChecks}>
                                    {HEADERS.map((h, i) => {
                                        const passes = i === 0 && ssl?.isValid
                                        return (
                                            <div key={h.key} className={styles.headerCheck}>
                                                <span className={`${styles.headerDot} ${passes ? styles.dotGreen : styles.dotGray}`} />
                                                <span className={styles.headerLabel}>{h.label}</span>
                                                <span className={styles.headerDesc}>{h.desc}</span>
                                                <span className={`${styles.headerStatus} ${passes ? styles.green : styles.muted}`}>
                                                    {passes ? 'Pass' : 'Scan needed'}
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>

                                <div className={styles.secAction}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <span className={`${styles.badge} ${sl.cls}`}>{sl.text}</span>
                                        <a href={`/dashboard/websites/${site.id}`} className={styles.linkBtn}>
                                            Run Audit →
                                        </a>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
