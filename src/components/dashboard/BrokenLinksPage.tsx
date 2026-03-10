'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Link2, ExternalLink, AlertCircle, XCircle, CheckCircle, ChevronDown, ChevronRight, AlertTriangle } from '@/lib/icons'
import { formatDistanceToNow } from 'date-fns'
import styles from './BrokenLinksPage.module.css'
import { getErrorExplanation, formatErrorType } from '@/lib/utils/error-messages'

interface BrokenLinksData {
    totalBrokenLinks: number
    groupedLinks: Array<{
        website: { id: string; name: string; url: string }
        links: Array<{
            id: string
            sourceUrl: string
            brokenUrl: string
            linkText: string | null
            errorType: string
            statusCode: number | null
            linkType: string
            context: string | null
            discoveredAt: Date
        }>
    }>
}

export default function BrokenLinksPage({ data }: { data: BrokenLinksData }) {
    const [expandedSites, setExpandedSites] = useState<Set<string>>(new Set(data.groupedLinks.map(g => g.website.id)))

    // Build the HTML element snippet for the broken link
    const buildHtmlSnippet = (link: BrokenLinksData['groupedLinks'][0]['links'][0]): string => {
        const t = (link.linkType || '').toUpperCase()
        const url = link.brokenUrl
        const text = link.linkText || link.brokenUrl
        if (t === 'IMAGE') return `<img src="${url}" alt="${link.linkText || ''}">`
        if (t === 'SCRIPT') return `<script src="${url}"></script>`
        if (t === 'STYLESHEET') return `<link rel="stylesheet" href="${url}">`
        // INTERNAL / EXTERNAL / default → anchor
        return `<a href="${url}">${text}</a>`
    }

    const toggleSite = (id: string) => {
        const newSet = new Set(expandedSites)
        if (newSet.has(id)) {
            newSet.delete(id)
        } else {
            newSet.add(id)
        }
        setExpandedSites(newSet)
    }

    const handleMarkResolved = async (linkId: string) => {
        await fetch(`/api/broken-links/${linkId}/resolve`, { method: 'POST' })
        window.location.reload()
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Broken Links</h1>
                    <p className={styles.subtitle}>
                        {data.totalBrokenLinks === 0
                            ? 'No broken links found across your websites'
                            : `${data.totalBrokenLinks} broken link${data.totalBrokenLinks !== 1 ? 's' : ''} found`}
                    </p>
                </div>
            </div>

            {data.groupedLinks.length === 0 ? (
                <div className={styles.emptyState}>
                    <CheckCircle size={64} className={styles.emptyIcon} />
                    <h2>All links are healthy!</h2>
                    <p>No broken links were found across your monitored websites.</p>
                </div>
            ) : (
                <div className={styles.groups}>
                    {data.groupedLinks.map(group => (
                        <div key={group.website.id} className={styles.group}>
                            <button
                                className={styles.groupHeader}
                                onClick={() => toggleSite(group.website.id)}
                            >
                                <div className={styles.groupLeft}>
                                    {expandedSites.has(group.website.id)
                                        ? <ChevronDown size={18} />
                                        : <ChevronRight size={18} />
                                    }
                                    <span className={styles.groupName}>{group.website.name}</span>
                                    <span className={styles.groupCount}>{group.links.length} broken</span>
                                </div>
                                <Link
                                    href={`/dashboard/websites/${group.website.id}`}
                                    className={styles.viewLink}
                                    onClick={e => e.stopPropagation()}
                                >
                                    View Website
                                </Link>
                            </button>

                            {expandedSites.has(group.website.id) && (
                                <div className={styles.linksList}>
                                    {group.links.map(link => (
                                        <div key={link.id} className={styles.linkItem}>
                                            <div className={styles.linkMain}>
                                                <div className={styles.errorBadgeContainer}>
                                                    <span className={`${styles.errorBadge} ${link.statusCode ? styles.httpError : styles.networkError}`}>
                                                        {formatErrorType(link.statusCode, link.errorType)}
                                                    </span>
                                                    <span className={styles.errorExplanation}>
                                                        {getErrorExplanation(link.statusCode, link.errorType)}
                                                    </span>
                                                </div>
                                                <div className={styles.linkInfo}>
                                                    <a
                                                        href={link.brokenUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className={styles.brokenUrl}
                                                    >
                                                        {link.brokenUrl}
                                                        <ExternalLink size={12} />
                                                    </a>

                                                    {/* ── Source page where this broken link lives ── */}
                                                    <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                        <span style={{ fontSize: 11, color: '#9ca3af', fontWeight: 500 }}>Page with broken link:</span>
                                                        <a
                                                            href={link.sourceUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            title={link.sourceUrl}
                                                            style={{
                                                                display: 'inline-flex', alignItems: 'center', gap: 3,
                                                                fontSize: 12, color: '#6366f1',
                                                                fontWeight: 600,
                                                                textDecoration: 'underline',
                                                                textDecorationColor: 'rgba(99,102,241,0.35)',
                                                                maxWidth: 340, overflow: 'hidden',
                                                                textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                                            }}
                                                        >
                                                            {(() => {
                                                                try {
                                                                    const u = new URL(link.sourceUrl)
                                                                    return (u.pathname + u.search) || '/'
                                                                } catch { return link.sourceUrl }
                                                            })()}
                                                            <ExternalLink size={11} />
                                                        </a>
                                                        <span style={{ fontSize: 11, color: '#9ca3af' }}>·</span>
                                                        <span style={{ fontSize: 11, color: '#9ca3af' }}>{formatDistanceToNow(new Date(link.discoveredAt), { addSuffix: true })}</span>
                                                    </div>

                                                    {/* ── HTML code block of the broken element ── */}
                                                    <div style={{
                                                        marginTop: 10,
                                                        background: '#0f0f14',
                                                        border: '1px solid rgba(99,102,241,0.2)',
                                                        borderLeft: '3px solid #6366f1',
                                                        borderRadius: 8,
                                                        padding: '10px 14px',
                                                    }}>
                                                        <div style={{ fontSize: 10, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                                                            Element to fix
                                                        </div>
                                                        <code style={{
                                                            fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
                                                            fontSize: 12,
                                                            color: '#a5b4fc',
                                                            wordBreak: 'break-all',
                                                            whiteSpace: 'pre-wrap',
                                                            display: 'block',
                                                        }}>
                                                            {buildHtmlSnippet(link)}
                                                        </code>
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                className={styles.resolveBtn}
                                                onClick={() => handleMarkResolved(link.id)}
                                            >
                                                Mark Resolved
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
