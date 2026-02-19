'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Globe, Loader2, Plus } from 'lucide-react'
import styles from './AddWebsite.module.css'

export default function AddWebsitePage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [formData, setFormData] = useState({
        name: '',
        url: '',
        checkInterval: 5,
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            // Ensure URL has protocol
            let url = formData.url.trim()
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                url = 'https://' + url
            }

            const response = await fetch('/api/websites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: formData.name,
                    url,
                    checkInterval: formData.checkInterval,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to add website')
            }

            router.push('/dashboard/websites')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className={styles.container}>
            <Link href="/dashboard/websites" className={styles.backLink}>
                <ArrowLeft size={18} />
                Back to Websites
            </Link>

            <div className={styles.card}>
                <div className={styles.header}>
                    <div className={styles.iconWrapper}>
                        <Globe size={24} />
                    </div>
                    <h1 className={styles.title}>Add New Website</h1>
                    <p className={styles.subtitle}>Start monitoring your website&apos;s uptime and broken links</p>
                </div>

                {error && (
                    <div className={styles.error}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className={styles.form}>
                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Website Name</label>
                        <input
                            type="text"
                            className={styles.input}
                            placeholder="My Website"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                        <span className={styles.hint}>A friendly name to identify this website</span>
                    </div>

                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Website URL</label>
                        <input
                            type="text"
                            className={styles.input}
                            placeholder="https://example.com"
                            value={formData.url}
                            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                            required
                        />
                        <span className={styles.hint}>The URL we&apos;ll be monitoring</span>
                    </div>

                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Uptime Check Interval</label>
                        <select
                            className={styles.select}
                            value={formData.checkInterval}
                            onChange={(e) => setFormData({ ...formData, checkInterval: parseInt(e.target.value) })}
                        >
                            <option value={1}>Every 1 minute — Freelancer &amp; above</option>
                            <option value={2}>Every 2 minutes — Starter</option>
                            <option value={3}>Every 3 minutes — Solo</option>
                            <option value={5}>Every 5 minutes — Beta / Free</option>
                        </select>
                        <span className={styles.hint}>How often we&apos;ll check your website&apos;s uptime · Broken link scans run every 12 hours automatically</span>
                    </div>

                    <div className={styles.actions}>
                        <Link href="/dashboard/websites" className={styles.cancelBtn}>
                            Cancel
                        </Link>
                        <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <Loader2 size={18} className={styles.spinner} />
                                    Adding...
                                </>
                            ) : (
                                <>
                                    <Plus size={18} />
                                    Add Website
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
