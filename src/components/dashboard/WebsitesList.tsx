'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
    Globe, Plus, MoreVertical, CheckCircle, XCircle,
    Clock, Link2, ExternalLink, Trash2, Settings, Play, X
} from 'lucide-react'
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
}

export default function WebsitesList({ websites }: { websites: Website[] }) {
    const [scanningAll, setScanningAll] = useState(false)
    const [scanMessage, setScanMessage] = useState('')

    const handleScanAll = async () => {
        if (websites.length < 2) {
            setScanMessage('You need at least 2 websites to use this feature')
            return
        }

        setScanningAll(true)
        setScanMessage('')

        try {
            const response = await fetch('/api/websites/scan-all', {
                method: 'POST',
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to scan websites')
            }

            setScanMessage('✅ All websites scanned! Check your email for the detailed report.')
            setTimeout(() => {
                window.location.reload()
            }, 2000)
        } catch (err: any) {
            setScanMessage(err.message || 'Failed to scan websites. Please try again.')
        } finally {
            setScanningAll(false)
        }
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Websites</h1>
                    <p className={styles.subtitle}>Manage your monitored websites</p>
                </div>
                <div className={styles.headerActions}>
                    {websites.length >= 2 && (
                        <button
                            onClick={handleScanAll}
                            disabled={scanningAll}
                            className={styles.scanAllBtn}
                        >
                            <Play size={18} />
                            {scanningAll ? 'Scanning...' : 'Scan All'}
                        </button>
                    )}
                    <Link href="/dashboard/websites/new" className={styles.addBtn}>
                        <Plus size={18} />
                        Add Website
                    </Link>
                </div>
            </div>

            {scanMessage && (
                <div className={scanMessage.startsWith('✅') ? styles.successMessage : styles.errorMessage}>
                    {scanMessage}
                </div>
            )}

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
                    {websites.map(website => (
                        <div key={website.id} className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div className={styles.status}>
                                    {website.isUp ? (
                                        <CheckCircle size={20} className={styles.statusUp} />
                                    ) : (
                                        <XCircle size={20} className={styles.statusDown} />
                                    )}
                                </div>
                                <div className={styles.info}>
                                    <Link href={`/dashboard/websites/${website.id}`} className={styles.name}>
                                        {website.name}
                                    </Link>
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
                        </div>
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
