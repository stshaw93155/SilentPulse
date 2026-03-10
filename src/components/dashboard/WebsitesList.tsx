'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
    Globe, Plus, MoreVertical, CheckCircle, XCircle,
    Clock, Link2, ExternalLink, Trash2, Settings, Play, X, RefreshCw,
    AlertTriangle, CheckCircle2, Send
} from '@/lib/icons'
import { CartAlt, Building, Page, Palette } from 'iconoir-react'
import { motion } from 'motion/react'
import { formatDistanceToNow } from 'date-fns'
import styles from './WebsitesList.module.css'

interface Website {
    id: string
    name: string
    url: string
    checkInterval: number
    isActive: boolean
    isUp: boolean
    lastCheck: Date | null
    responseTime: number | null
    uptime24h: number
    brokenLinksCount: number
    createdAt: Date
    siteProfile?: string | null
}

export default function WebsitesList({ websites }: { websites: Website[] }) {
    const [menuOpen, setMenuOpen] = useState<string | null>(null)
    const [editingWebsite, setEditingWebsite] = useState<Website | null>(null)
    const [deletingWebsite, setDeletingWebsite] = useState<Website | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [editForm, setEditForm] = useState({ name: '', url: '' })
    const [isCheckingAll, setIsCheckingAll] = useState(false)
    const [checkAllResult, setCheckAllResult] = useState<{ sitesUp: number; sitesDown: number; telegramsSent: number } | null>(null)
    const [perSiteChecking, setPerSiteChecking] = useState<Record<string, boolean>>({})
    const [perSiteResult, setPerSiteResult] = useState<Record<string, { isUp: boolean; telegramsSent: number }>>({})

    const handleCheckNow = async (websiteId: string) => {
        setMenuOpen(null)
        setPerSiteChecking(prev => ({ ...prev, [websiteId]: true }))
        try {
            const res = await fetch(`/api/websites/${websiteId}/check-now`, { method: 'POST' })
            const json = await res.json()
            setPerSiteResult(prev => ({ ...prev, [websiteId]: { isUp: json.isUp, telegramsSent: json.telegramsSent ?? 0 } }))
        } catch (err) {
            console.error('Failed to check website:', err)
        } finally {
            setPerSiteChecking(prev => ({ ...prev, [websiteId]: false }))
        }
    }

    const handleCheckAll = async () => {
        setIsCheckingAll(true)
        setCheckAllResult(null)
        try {
            const res = await fetch('/api/websites/check-all', { method: 'POST' })
            const json = await res.json()
            setCheckAllResult({ sitesUp: json.sitesUp, sitesDown: json.sitesDown, telegramsSent: json.telegramsSent ?? 0 })
        } catch {
            console.error('Check all failed')
        } finally {
            setIsCheckingAll(false)
        }
    }

    const handleEditClick = (website: Website) => {
        setMenuOpen(null)
        setEditingWebsite(website)
        setEditForm({ name: website.name, url: website.url })
        setError('')
    }

    const handleDeleteClick = (website: Website) => {
        setMenuOpen(null)
        setDeletingWebsite(website)
    }

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingWebsite) return

        setLoading(true)
        setError('')

        try {
            const response = await fetch(`/api/websites/${editingWebsite.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editForm),
            })

            if (!response.ok) {
                const data = await response.json()
                throw new Error(data.error || 'Failed to update website')
            }

            window.location.reload()
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const handleDeleteConfirm = async () => {
        if (!deletingWebsite) return

        setLoading(true)

        try {
            const response = await fetch(`/api/websites/${deletingWebsite.id}`, {
                method: 'DELETE',
            })

            if (!response.ok) {
                throw new Error('Failed to delete website')
            }

            window.location.reload()
        } catch (err) {
            console.error('Failed to delete website:', err)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className={styles.container}>
            <motion.div
                className={styles.header}
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
            >
                <div>
                    <h1 className={styles.title}>Websites</h1>
                    <p className={styles.subtitle}>Manage your monitored websites</p>
                </div>
                <div className={styles.headerActions}>
                    {websites.length > 0 && (
                        <>
                            <button
                                onClick={handleCheckAll}
                                disabled={isCheckingAll}
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 7,
                                    padding: '10px 18px', borderRadius: 9999,
                                    background: isCheckingAll ? '#e5e5e5' : '#111',
                                    color: isCheckingAll ? '#666' : '#A3FF3F',
                                    fontWeight: 700, fontSize: '0.875rem',
                                    border: 'none', cursor: isCheckingAll ? 'not-allowed' : 'pointer',
                                    fontFamily: 'inherit', transition: 'all 150ms',
                                }}
                            >
                                <RefreshCw size={15} style={{ animation: isCheckingAll ? 'spin 1s linear infinite' : 'none' }} />
                                {isCheckingAll ? 'Checking All…' : 'Check Now'}
                            </button>
                            {checkAllResult && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', fontWeight: 700, color: checkAllResult.sitesDown > 0 ? '#ef4444' : '#22c55e' }}>
                                    {checkAllResult.sitesDown > 0
                                        ? <><AlertTriangle size={13} /> {checkAllResult.sitesDown} down</>
                                        : <><CheckCircle2 size={13} /> All healthy</>}
                                    {checkAllResult.telegramsSent > 0 && <><Send size={12} style={{ marginLeft: 4 }} /> Sent</>}
                                </span>
                            )}
                        </>
                    )}
                    <Link href="/dashboard/websites/new" className={styles.addBtn}>
                        <Plus size={18} />
                        Add Website
                    </Link>
                </div>
            </motion.div>

            {websites.length === 0 ? (
                <div className={styles.emptyState}>
                    <Globe size={64} className={styles.emptyIcon} />
                    <h2>No websites yet</h2>
                    <p>Add your first website to start monitoring its uptime and broken links.</p>
                    <Link href="/dashboard/websites/new" className={styles.emptyBtn}>
                        <Plus size={18} />
                        Add Your First Website
                    </Link>
                </div>
            ) : (
                <div className={styles.grid}>
                    {websites.map((website, index) => (
                        <motion.div
                            key={website.id}
                            className={styles.card}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, delay: index * 0.05, ease: 'easeOut' }}
                        >
                            <div className={styles.cardHeader}>
                                <div className={styles.status}>
                                    {website.isUp ? (
                                        <CheckCircle size={20} className={styles.statusUp} />
                                    ) : (
                                        <XCircle size={20} className={styles.statusDown} />
                                    )}
                                </div>
                                <div className={styles.info}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                        {website.siteProfile && (() => {
                                            const profileMap: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
                                                ecommerce: { icon: CartAlt, color: '#10b981', bg: 'rgba(16,185,129,0.1)', label: 'Ecommerce' },
                                                business: { icon: Building, color: '#6366f1', bg: 'rgba(99,102,241,0.1)', label: 'Business' },
                                                blog: { icon: Page, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', label: 'Blog' },
                                                portfolio: { icon: Palette, color: '#ec4899', bg: 'rgba(236,72,153,0.1)', label: 'Portfolio' },
                                            }
                                            const p = profileMap[website.siteProfile] ?? profileMap.portfolio
                                            const Icon = p.icon
                                            return (
                                                <span title={p.label} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 22, height: 22, borderRadius: 7, background: p.bg, flexShrink: 0 }}>
                                                    <Icon width={13} height={13} color={p.color} />
                                                </span>
                                            )
                                        })()}
                                        <Link href={`/dashboard/websites/${website.id}`} className={styles.name}>
                                            {website.name}
                                        </Link>
                                    </div>
                                    <a href={website.url} target="_blank" rel="noopener noreferrer" className={styles.url}>
                                        {website.url.replace(/^https?:\/\//, '')}
                                        <ExternalLink size={12} />
                                    </a>
                                </div>
                                <div className={styles.actions}>
                                    <button
                                        className={styles.menuBtn}
                                        onClick={() => setMenuOpen(menuOpen === website.id ? null : website.id)}
                                    >
                                        <MoreVertical size={18} />
                                    </button>
                                    {menuOpen === website.id && (
                                        <div className={styles.menu}>
                                            <button onClick={() => handleCheckNow(website.id)}>
                                                <Play size={14} /> Check Now
                                            </button>
                                            <button onClick={() => handleEditClick(website)}>
                                                <Settings size={14} /> Settings
                                            </button>
                                            <button className={styles.menuDanger} onClick={() => handleDeleteClick(website)}>
                                                <Trash2 size={14} /> Delete
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className={styles.stats}>
                                <div className={styles.stat}>
                                    <span className={styles.statValue}>{website.uptime24h}%</span>
                                    <span className={styles.statLabel}>24h Uptime</span>
                                </div>
                                <div className={styles.stat}>
                                    <span className={styles.statValue}>
                                        {website.responseTime ? `${website.responseTime}ms` : '-'}
                                    </span>
                                    <span className={styles.statLabel}>Response</span>
                                </div>
                                <div className={styles.stat}>
                                    <span className={`${styles.statValue} ${website.brokenLinksCount > 0 ? styles.warning : ''}`}>
                                        {website.brokenLinksCount}
                                    </span>
                                    <span className={styles.statLabel}>Broken Links</span>
                                </div>
                            </div>

                            <div className={styles.cardFooter}>
                                <span className={styles.lastCheck}>
                                    <Clock size={12} />
                                    {website.lastCheck
                                        ? formatDistanceToNow(new Date(website.lastCheck), { addSuffix: true })
                                        : 'Never checked'}
                                </span>
                                <span className={styles.interval}>Every {website.checkInterval} min</span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}

            {/* Edit Modal */}
            {editingWebsite && (
                <div className={styles.modalOverlay} onClick={() => !loading && setEditingWebsite(null)}>
                    <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h2>Edit Website</h2>
                            <button
                                className={styles.closeBtn}
                                onClick={() => setEditingWebsite(null)}
                                disabled={loading}
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleEditSubmit}>
                            <div className={styles.formGroup}>
                                <label htmlFor="name">Website Name</label>
                                <input
                                    id="name"
                                    type="text"
                                    value={editForm.name}
                                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                    placeholder="My Website"
                                    disabled={loading}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label htmlFor="url">Website URL</label>
                                <input
                                    id="url"
                                    type="text"
                                    value={editForm.url}
                                    onChange={(e) => setEditForm({ ...editForm, url: e.target.value })}
                                    placeholder="https://example.com"
                                    disabled={loading}
                                />
                            </div>
                            {error && <div className={styles.errorMessage}>{error}</div>}
                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    className={styles.cancelBtn}
                                    onClick={() => setEditingWebsite(null)}
                                    disabled={loading}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={styles.saveBtn}
                                    disabled={loading}
                                >
                                    {loading ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingWebsite && (
                <div className={styles.modalOverlay} onClick={() => !loading && setDeletingWebsite(null)}>
                    <div className={styles.deleteModal} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.deleteIcon}>
                            <Trash2 size={32} />
                        </div>
                        <h2>Delete Website?</h2>
                        <p>
                            Are you sure you want to delete <strong>{deletingWebsite.name}</strong>?
                            This action cannot be undone and all monitoring data will be permanently removed.
                        </p>
                        <div className={styles.deleteActions}>
                            <button
                                type="button"
                                className={styles.cancelBtn}
                                onClick={() => setDeletingWebsite(null)}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={styles.deleteBtn}
                                onClick={handleDeleteConfirm}
                                disabled={loading}
                            >
                                {loading ? 'Deleting...' : 'Delete Website'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
