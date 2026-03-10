'use client'

import { useState } from 'react'
import { PageEdit, Lock, Link as LinkIcon, Timer } from 'iconoir-react'
import { CheckCircle2, Download, Globe, Copy, ExternalLink, ToggleLeft, ToggleRight, AlertCircle } from 'lucide-react'
import styles from './DashPages.module.css'

interface SslCheck { isValid: boolean; validTo: Date | null }
interface UptimeCheck { isUp: boolean; responseTime: number }
interface Website {
    id: string
    name: string
    url: string
    isUp: boolean
    lastChecked: Date | null
    statusPageSlug: string | null
    healthPageEnabled: boolean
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

    // Publish state per site
    const [publishLoading, setPublishLoading] = useState<string | null>(null)
    const [publishedSlugs, setPublishedSlugs] = useState<Record<string, string>>(() => {
        const init: Record<string, string> = {}
        websites.forEach(w => { if (w.statusPageSlug && w.healthPageEnabled) init[w.id] = w.statusPageSlug })
        return init
    })
    const [copied, setCopied] = useState<string | null>(null)

    const appUrl = typeof window !== 'undefined' ? window.location.origin : ''

    // ── PDF Download ─────────────────────────────────────────────────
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
                const err = await res.json().catch(() => ({})) as { message?: string; error?: string }
                throw new Error(err.message || err.error || `Server error: ${res.status}`)
            }
            const blob = await res.blob()
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `${websiteName.replace(/\s+/g, '-')}-health-report.pdf`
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

    // ── Publish / Unpublish Status Page ──────────────────────────────
    const handlePublish = async (websiteId: string, enable: boolean) => {
        setPublishLoading(websiteId)
        try {
            const res = await fetch(`/api/websites/${websiteId}/publish-status`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enable }),
            })
            const data = await res.json() as { slug?: string; enabled?: boolean }
            if (enable && data.slug) {
                setPublishedSlugs(prev => ({ ...prev, [websiteId]: data.slug! }))
            } else {
                setPublishedSlugs(prev => { const n = { ...prev }; delete n[websiteId]; return n })
            }
        } catch {
            // silently fail
        } finally {
            setPublishLoading(null)
        }
    }

    const handleCopy = (text: string, websiteId: string) => {
        navigator.clipboard.writeText(text).then(() => {
            setCopied(websiteId)
            setTimeout(() => setCopied(null), 2000)
        })
    }

    // ── Stats ────────────────────────────────────────────────────────
    const totalSites = websites.length
    const sslValid = websites.filter(w => w.sslChecks[0]?.isValid).length
    const totalBroken = websites.reduce((s, w) => s + w.brokenLinks.length, 0)
    const published = Object.keys(publishedSlugs).length

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>Reports & Status Pages</h1>
                    <p className={styles.subtitle}>Download PDF health reports and publish live status pages for any monitored website.</p>
                </div>
            </div>

            {!hasPdfAccess && (
                <div className={styles.upgradeBanner}>
                    <div className={styles.upgradeBannerTitle}>
                        <Lock width={16} height={16} strokeWidth={1.5} />
                        &nbsp; Upgrade to Freelancer for PDF Reports
                    </div>
                    <div className={styles.upgradeBannerDesc}>
                        You&apos;re on the <strong>{planTier}</strong> plan. Upgrade to generate and download detailed PDF health reports covering SSL, broken links, uptime history, APDEX, and incidents.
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
                    <div className={`${styles.statIcon} ${totalBroken > 0 ? styles.statIconRed : styles.statIconGreen}`}><LinkIcon width={20} height={20} strokeWidth={1.5} /></div>
                    <div className={`${styles.statNum} ${totalBroken > 0 ? styles.red : styles.green}`}>{totalBroken}</div>
                    <div className={styles.statLabel}>Broken Links</div>
                </div>
                <div className={styles.statCard}>
                    <div className={`${styles.statIcon} ${styles.statIconBlue}`}><Globe size={20} /></div>
                    <div className={styles.statNum}>{published}</div>
                    <div className={styles.statLabel}>Pages Published</div>
                </div>
            </div>

            {websites.length === 0 ? (
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}><PageEdit width={32} height={32} strokeWidth={1.25} /></div>
                    <div className={styles.emptyTitle}>No websites yet</div>
                    <div className={styles.emptyDesc}>Add a website first to generate reports and publish status pages.</div>
                    <a href="/dashboard/websites" className={styles.emptyBtn}>Add Website</a>
                </div>
            ) : (
                <div className={styles.reportGrid}>
                    {websites.map(site => {
                        const ssl = site.sslChecks[0]
                        const latest = site.uptimeChecks[0]
                        const wasGen = done.has(site.id)
                        const errMsg = errors[site.id]
                        const isPublished = !!publishedSlugs[site.id]
                        const slug = publishedSlugs[site.id]
                        const statusPageUrl = slug ? `${appUrl}/status/${slug}` : ''
                        const isToggling = publishLoading === site.id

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

                                {/* ── PDF Download ── */}
                                <button
                                    className={`${styles.reportBtn} ${!hasPdfAccess ? styles.reportBtnDisabled : ''}`}
                                    onClick={() => hasPdfAccess && handleGenerate(site.id, site.name)}
                                    disabled={!hasPdfAccess || generating === site.id}
                                    title={!hasPdfAccess ? 'Upgrade to Freelancer or higher to generate reports' : undefined}
                                >
                                    {generating === site.id
                                        ? <><Timer width={14} height={14} /> Generating PDF...</>
                                        : wasGen
                                            ? <><CheckCircle2 size={14} /> Downloaded!</>
                                            : hasPdfAccess
                                                ? <><Download size={14} /> Download PDF Report</>
                                                : <><Lock width={13} height={13} /> Upgrade to generate</>}
                                </button>
                                {errMsg && (
                                    <p style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#ef4444', fontSize: 12, marginTop: 6 }}>
                                        <AlertCircle size={12} /> {errMsg}
                                    </p>
                                )}

                                {/* ── Publish Status Page ── */}
                                <div style={{ marginTop: 14, borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: 14 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: isPublished ? 10 : 0 }}>
                                        <div>
                                            <div style={{ fontSize: 13, fontWeight: 600, color: '#111', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <Globe size={14} />
                                                Public Status Page
                                            </div>
                                            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                                                {isPublished ? 'Live — anyone with the link can view' : 'Share live status without login'}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handlePublish(site.id, !isPublished)}
                                            disabled={isToggling}
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: 5,
                                                padding: '6px 12px', borderRadius: 99,
                                                background: isPublished ? '#dcfce7' : '#f3f4f6',
                                                color: isPublished ? '#166534' : '#6b7280',
                                                border: 'none', cursor: isToggling ? 'not-allowed' : 'pointer',
                                                fontSize: 12, fontWeight: 700, fontFamily: 'inherit',
                                                opacity: isToggling ? 0.6 : 1,
                                                transition: 'all 150ms',
                                            }}
                                        >
                                            {isPublished
                                                ? <><ToggleRight size={16} /> Published</>
                                                : <><ToggleLeft size={16} /> Publish</>}
                                        </button>
                                    </div>

                                    {/* Published URL */}
                                    {isPublished && statusPageUrl && (
                                        <div style={{
                                            display: 'flex', alignItems: 'center', gap: 6,
                                            background: '#f8fef8', border: '1px solid #bbf7d0',
                                            borderRadius: 8, padding: '8px 12px',
                                        }}>
                                            <span style={{ flex: 1, fontSize: 11, color: '#166534', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                                                {statusPageUrl}
                                            </span>
                                            <button
                                                onClick={() => handleCopy(statusPageUrl, site.id)}
                                                title="Copy link"
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#16a34a', display: 'flex' }}
                                            >
                                                {copied === site.id ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                                            </button>
                                            <a
                                                href={`/status/${slug}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="Open status page"
                                                style={{ color: '#16a34a', display: 'flex' }}
                                            >
                                                <ExternalLink size={14} />
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
