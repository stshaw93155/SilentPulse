'use client'

import { Link, CheckCircle, StatsDownSquare, WarningTriangle } from 'iconoir-react'
import styles from './DashPages.module.css'

interface BrokenLink {
    id: string
    url: string
    errorType: string | null
    sourceUrl: string | null
}

interface Website {
    id: string
    name: string
    url: string
    siteProfile: string | null
    lastChecked: Date | null
    brokenLinks: BrokenLink[]
}

const PROFILE_RATES: Record<string, { rate: number; label: string }> = {
    ecommerce: { rate: 45, label: 'E-commerce' },
    saas: { rate: 28, label: 'SaaS' },
    business: { rate: 28, label: 'Business' },
    blog: { rate: 8, label: 'Blog' },
    portfolio: { rate: 4, label: 'Portfolio' },
    other: { rate: 12, label: 'Other' },
}

function getProfile(profile: string | null) {
    return PROFILE_RATES[(profile ?? 'other').toLowerCase()] ?? PROFILE_RATES.other
}

export default function RevenuePage({ websites }: { websites: Website[] }) {
    const totalBroken = websites.reduce((s, w) => s + w.brokenLinks.length, 0)
    const totalPerMin = websites.reduce((s, w) => s + w.brokenLinks.length * getProfile(w.siteProfile).rate, 0)
    const totalPerDay = totalPerMin * 60 * 24
    const totalPerMonth = totalPerDay * 30

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>Revenue Loss</h1>
                    <p className={styles.subtitle}>Estimated business impact from broken links, based on your website profile.</p>
                </div>
            </div>

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${totalBroken > 0 ? styles.statIconRed : styles.statIconGreen}`}>
                        {totalBroken > 0 ? <Link width={20} height={20} strokeWidth={1.5} /> : <CheckCircle width={20} height={20} strokeWidth={1.5} />}
                    </div>
                    <div className={`${styles.statNum} ${totalBroken > 0 ? styles.red : styles.green}`}>{totalBroken}</div>
                    <div className={styles.statLabel}>Broken Links</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${totalPerMin > 0 ? styles.statIconRed : styles.statIconGreen}`}><StatsDownSquare width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${totalPerMin > 0 ? styles.red : styles.green}`} style={{ fontSize: '1.5rem' }}>
                        {totalPerMin > 0 ? `₹${totalPerDay.toLocaleString()}` : '₹0'}
                    </div>
                    <div className={styles.statLabel}>Est. Loss / Day</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${totalPerMonth > 0 ? styles.statIconRed : styles.statIconGreen}`}><StatsDownSquare width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${totalPerMonth > 0 ? styles.red : styles.green}`} style={{ fontSize: '1.5rem' }}>
                        {totalPerMonth > 0 ? `₹${totalPerMonth.toLocaleString()}` : '₹0'}
                    </div>
                    <div className={styles.statLabel}>Est. Loss / Month</div>
                </div>
            </div>

            {totalBroken > 0 && (
                <div className={styles.alertBanner}>
                    <span className={styles.alertBannerIcon}><WarningTriangle width={16} height={16} color="#92400e" /></span>
                    <span>You have {totalBroken} broken link{totalBroken > 1 ? 's' : ''} leaking approximately ₹{totalPerMin.toFixed(0)} per minute. <a href="/dashboard/broken-links" className={styles.inlineLink}>Fix them now →</a></span>
                </div>
            )}

            {websites.length === 0 ? (
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}><StatsDownSquare width={32} height={32} strokeWidth={1.25} /></div>
                    <div className={styles.emptyTitle}>No websites yet</div>
                    <div className={styles.emptyDesc}>Add a website and run a broken link scan to see revenue impact estimates.</div>
                    <a href="/dashboard/websites" className={styles.emptyBtn}>Add Website</a>
                </div>
            ) : (
                <div className={styles.tableCard}>
                    <div className={styles.tableCardHead}>
                        <div>
                            <div className={styles.cardTitle}>Impact Breakdown</div>
                            <div className={styles.cardSubtitle}>Per-site revenue loss estimate based on profile</div>
                        </div>
                    </div>
                    <div className={styles.tableHead} style={{ gridTemplateColumns: '2fr 1fr 1fr 1.2fr 1fr' }}>
                        <span>Website</span>
                        <span>Profile</span>
                        <span>Broken Links</span>
                        <span>Est. Loss / Day</span>
                        <span>Impact</span>
                    </div>
                    {websites.map(site => {
                        const { rate, label } = getProfile(site.siteProfile)
                        const perDay = site.brokenLinks.length * rate * 60 * 24
                        const hasIssues = site.brokenLinks.length > 0
                        return (
                            <div key={site.id} className={styles.tableRow} style={{ gridTemplateColumns: '2fr 1fr 1fr 1.2fr 1fr' }}>
                                <div className={styles.siteMeta}>
                                    <div className={styles.siteName}>{site.name}</div>
                                    <div className={styles.siteUrl}>{site.url}</div>
                                </div>
                                <span className={`${styles.badge} ${styles.badgeGray}`}>{label}</span>
                                <div className={hasIssues ? styles.red : styles.green} style={{ fontWeight: 700 }}>
                                    {site.brokenLinks.length}
                                </div>
                                <div className={hasIssues ? styles.red : styles.muted} style={{ fontWeight: hasIssues ? 700 : 400 }}>
                                    {hasIssues ? `₹${perDay.toLocaleString()}` : '—'}
                                </div>
                                <span className={`${styles.badge} ${hasIssues ? styles.badgeRed : styles.badgeGreen}`}>
                                    {hasIssues ? 'Action needed' : 'All good'}
                                </span>
                            </div>
                        )
                    })}
                </div>
            )}

            <div className={styles.infoBox}>
                <strong>Estimate method:</strong> Revenue rate per broken link per minute — E-commerce: ₹45, SaaS: ₹28, Blog: ₹8, Portfolio: ₹4. Based on industry-average conversion loss per missing page. Go to <a href="/dashboard/broken-links" className={styles.inlineLink}>Broken Links</a> to fix issues.
            </div>
        </div>
    )
}
