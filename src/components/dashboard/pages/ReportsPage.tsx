'use client'

import { useState } from 'react'
import { PageEdit, Lock, Link, Timer } from 'iconoir-react'
import styles from './DashPages.module.css'

interface SslCheck {
    isValid: boolean
    validTo: Date | null
}

interface UptimeCheck {
    isUp: boolean
    responseTime: number
}

interface Website {
    id: string
    name: string
    url: string
    isUp: boolean
    lastChecked: Date | null
    brokenLinks: { id: string }[]
    uptimeChecks: UptimeCheck[]
    sslChecks: SslCheck[]
}

interface ReportsPageProps {
    websites: Website[]
    planTier: string
    hasPdfAccess: boolean
}

export default function ReportsPage({ websites, planTier, hasPdfAccess }: ReportsPageProps) {
    const [generating, setGenerating] = useState<string | null>(null)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [done, setDone] = useState<Set<string>>(new Set())

    const handleGenerate = async (websiteId: string, websiteName: string) => {
        setGenerating(websiteId)
        setErrors(prev => { const n = { ...prev }; delete n[websiteId]; return n })
        try {
            const res = await fetch('/api/reports/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ websiteId }),
            })
            if (!res.ok) {
                const err = await res.json().catch(() => ({})) as { message?: string }
                throw new Error(err.message || `Server error: ${res.status}`)
            }
            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `${websiteName.replace(/\s+/g, '-')}-health-report.html`
            a.click()
            URL.revokeObjectURL(url)
            setDone(prev => new Set([...prev, websiteId]))
        } catch (err: unknown) {
            setErrors(prev => ({
                ...prev,
                [websiteId]: err instanceof Error ? err.message : 'Report generation failed.',
            }))
        } finally {
            setGenerating(null)
        }
    }

    const totalSites = websites.length
    const sslValid = websites.filter(w => w.sslChecks[0]?.isValid).length
    const totalBroken = websites.reduce((s, w) => s + w.brokenLinks.length, 0)

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>PDF Reports</h1>
                    <p className={styles.subtitle}>Generate professional health reports for any monitored website.</p>
                </div>
            </div>

            {!hasPdfAccess && (
                <div className={styles.upgradeBanner}>
                    <div className={styles.upgradeBannerTitle}>
                        <Lock width={16} height={16} strokeWidth={1.5} />
                        &nbsp; Upgrade to Freelancer for PDF Reports
                    </div>
                    <div className={styles.upgradeBannerDesc}>
                        You&apos;re on the <strong>{planTier}</strong> plan. Upgrade to generate shareable PDF health reports covering SSL status, broken links, uptime history, APDEX score, and actionable recommendations.
                    </div>
                    <a href="/dashboard/billing" className={styles.upgradeBannerBtn}>Upgrade Now →</a>
                </div>
            )}

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconBlue}`}><PageEdit width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={styles.statNum}>{totalSites}</div>
                    <div className={styles.statLabel}>Reports Available</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconGreen}`}><Lock width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${styles.green}`}>{sslValid}</div>
                    <div className={styles.statLabel}>SSL Valid</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${totalBroken > 0 ? styles.statIconRed : styles.statIconGreen}`}><Link width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${totalBroken > 0 ? styles.red : styles.green}`}>{totalBroken}</div>
                    <div className={styles.statLabel}>Broken Links</div>
                </div>
            </div>

            {websites.length === 0 ? (
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}><PageEdit width={32} height={32} strokeWidth={1.25} /></div>
                    <div className={styles.emptyTitle}>No websites yet</div>
                    <div className={styles.emptyDesc}>Add a website first, then generate professional health reports here.</div>
                    <a href="/dashboard/websites" className={styles.emptyBtn}>Add Website</a>
                </div>
            ) : (
                <div className={styles.reportGrid}>
                    {websites.map(site => {
                        const ssl = site.sslChecks[0]
                        const latest = site.uptimeChecks[0]
                        const wasGenerated = done.has(site.id)
                        const errMsg = errors[site.id]
                        return (
                            <div key={site.id} className={styles.reportCard}>
                                <div className={styles.reportCardHeader}>
                                    <div className={styles.reportIconWrap}>
                                        <PageEdit width={20} height={20} strokeWidth={1.5} />
                                    </div>
                                    <div className={styles.siteMeta}>
                                        <div className={styles.siteName}>{site.name}</div>
                                        <div className={styles.siteUrl}>{site.url}</div>
                                    </div>
                                </div>

                                <div className={styles.reportSummary}>
                                    <div className={styles.reportStat}>
                                        <span className={styles.reportStatLabel}>Uptime</span>
                                        <span className={`${styles.reportStatVal} ${site.isUp ? styles.green : styles.red}`}>
                                            {site.isUp ? '● Online' : '● Down'}
                                        </span>
                                    </div>
                                    <div className={styles.reportStat}>
                                        <span className={styles.reportStatLabel}>Response</span>
                                        <span className={styles.reportStatVal}>
                                            {latest ? `${latest.responseTime}ms` : '—'}
                                        </span>
                                    </div>
                                    <div className={styles.reportStat}>
                                        <span className={styles.reportStatLabel}>Broken Links</span>
                                        <span className={`${styles.reportStatVal} ${site.brokenLinks.length > 0 ? styles.red : styles.green}`}>
                                            {site.brokenLinks.length}
                                        </span>
                                    </div>
                                    <div className={styles.reportStat}>
                                        <span className={styles.reportStatLabel}>SSL</span>
                                        <span className={`${styles.reportStatVal} ${ssl?.isValid ? styles.green : styles.muted}`}>
                                            {ssl ? (ssl.isValid ? 'Valid' : 'Invalid') : '—'}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    className={`${styles.reportBtn} ${!hasPdfAccess ? styles.reportBtnDisabled : ''}`}
                                    onClick={() => hasPdfAccess && handleGenerate(site.id, site.name)}
                                    disabled={!hasPdfAccess || generating === site.id}
                                    title={!hasPdfAccess ? 'Upgrade to Freelancer or higher to generate reports' : undefined}
                                >
                                    {generating === site.id
                                        ? <><Timer width={14} height={14} /> Generating...</>
                                        : wasGenerated
                                            ? '✓ Downloaded!'
                                            : hasPdfAccess
                                                ? '⬇ Download Report'
                                                : <><Lock width={13} height={13} /> Upgrade to generate</>}
                                </button>
                                {errMsg && (
                                    <p style={{ color: '#ef4444', fontSize: 12, marginTop: 6 }}>{errMsg}</p>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
