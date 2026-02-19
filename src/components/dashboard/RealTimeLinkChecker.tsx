'use client'

import { useEffect, useState } from 'react'
import { useSocket } from '@/contexts/SocketContext'
import { Play, Loader2, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import styles from './RealTimeLinkChecker.module.css'

interface BrokenLink {
    url: string
    statusCode: number
    errorType: string
    errorMessage: string
    sourceUrl?: string
}

interface ScanStats {
    totalFound: number
    totalChecked: number
    workingLinks: number
    brokenLinks: number
    progress: number
}

interface Props {
    websiteId: string
    websiteUrl: string
    userId: string
}

export function RealTimeLinkChecker({ websiteId, websiteUrl, userId }: Props) {
    const { socket, isConnected } = useSocket()

    const [isScanning, setIsScanning] = useState(false)
    const [stats, setStats] = useState<ScanStats>({
        totalFound: 0,
        totalChecked: 0,
        workingLinks: 0,
        brokenLinks: 0,
        progress: 0
    })
    const [brokenLinks, setBrokenLinks] = useState<BrokenLink[]>([])
    const [scanComplete, setScanComplete] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!socket) return

        // Subscribe to this website's updates
        socket.emit('subscribe-website', websiteId)

        // Scan started
        socket.on('scan-started', (data) => {
            if (data.websiteId === websiteId) {
                console.log('🚀 Scan started')
                setIsScanning(true)
                setScanComplete(false)
                setError(null)
                setBrokenLinks([])
                setStats({
                    totalFound: 0,
                    totalChecked: 0,
                    workingLinks: 0,
                    brokenLinks: 0,
                    progress: 0
                })
            }
        })

        // Link found (increment total)
        socket.on('link-found', (data) => {
            if (data.websiteId === websiteId) {
                setStats(prev => ({
                    ...prev,
                    totalFound: data.totalFound
                }))
            }
        })

        // Link checked (update progress)
        socket.on('link-checked', (data) => {
            if (data.websiteId === websiteId) {
                setStats(prev => ({
                    ...prev,
                    totalChecked: prev.totalChecked + 1,
                    workingLinks: data.isWorking ? prev.workingLinks + 1 : prev.workingLinks
                }))
            }
        })

        // Broken link found
        socket.on('link-broken', (data) => {
            if (data.websiteId === websiteId) {
                setBrokenLinks(prev => [...prev, data])
            }
        })

        // Progress update
        socket.on('scan-progress', (data) => {
            if (data.websiteId === websiteId) {
                setStats(data)
            }
        })

        // Scan complete
        socket.on('scan-complete', (data) => {
            if (data.websiteId === websiteId) {
                console.log('✅ Scan complete')
                setIsScanning(false)
                setScanComplete(true)
            }
        })

        // Error
        socket.on('scan-error', (data) => {
            if (data.websiteId === websiteId) {
                console.error('❌ Scan error:', data.error)
                setError(data.error)
                setIsScanning(false)
            }
        })

        return () => {
            socket.emit('unsubscribe-website', websiteId)
            socket.off('scan-started')
            socket.off('link-found')
            socket.off('link-checked')
            socket.off('link-broken')
            socket.off('scan-progress')
            socket.off('scan-complete')
            socket.off('scan-error')
        }
    }, [socket, websiteId])

    const handleStartScan = () => {
        if (!socket || !isConnected) {
            setError('Not connected to server')
            return
        }

        console.log('🔍 Starting link check...')
        socket.emit('start-link-check', { websiteId, userId })
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h3 className={styles.title}>
                    <AlertCircle size={20} />
                    Real-Time Link Checker
                </h3>
                <button
                    onClick={handleStartScan}
                    disabled={isScanning || !isConnected}
                    className={styles.checkButton}
                >
                    {isScanning ? (
                        <>
                            <Loader2 size={16} className={styles.spin} />
                            Scanning...
                        </>
                    ) : (
                        <>
                            <Play size={16} />
                            Check Links Now
                        </>
                    )}
                </button>
            </div>

            {!isConnected && (
                <div className={styles.warning}>
                    ⚠️ WebSocket disconnected. Reconnecting...
                </div>
            )}

            {error && (
                <div className={styles.error}>
                    ❌ Error: {error}
                </div>
            )}

            {(isScanning || scanComplete) && (
                <>
                    {/* Progress Bar */}
                    <div className={styles.progressSection}>
                        <div className={styles.progressHeader}>
                            <span>Progress: {stats.progress}%</span>
                            <span>{stats.totalChecked} / {stats.totalFound} links</span>
                        </div>
                        <div className={styles.progressBar}>
                            <div
                                className={styles.progressFill}
                                style={{ width: `${stats.progress}%` }}
                            />
                        </div>
                    </div>

                    {/* Live Counters */}
                    <div className={styles.stats}>
                        <div className={styles.statCard}>
                            <div className={styles.statValue}>{stats.totalFound}</div>
                            <div className={styles.statLabel}>Links Found</div>
                        </div>
                        <div className={`${styles.statCard} ${styles.success}`}>
                            <div className={styles.statValue}>{stats.workingLinks}</div>
                            <div className={styles.statLabel}>Working</div>
                        </div>
                        <div className={`${styles.statCard} ${styles.danger}`}>
                            <div className={styles.statValue}>{stats.brokenLinks}</div>
                            <div className={styles.statLabel}>Broken</div>
                        </div>
                    </div>

                    {/* Broken Links List */}
                    {brokenLinks.length > 0 && (
                        <div className={styles.brokenLinksSection}>
                            <h4 className={styles.sectionTitle}>
                                <XCircle size={18} />
                                Broken Links ({brokenLinks.length})
                            </h4>
                            <div className={styles.brokenLinksList}>
                                {brokenLinks.map((link, index) => (
                                    <div key={index} className={styles.brokenLink}>
                                        <div className={styles.linkHeader}>
                                            <span className={styles.errorBadge}>
                                                {link.statusCode === 0 ? link.errorType : link.statusCode}
                                            </span>
                                            <a
                                                href={link.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={styles.linkUrl}
                                            >
                                                {link.url}
                                            </a>
                                        </div>
                                        <div className={styles.linkDetails}>
                                            <span className={styles.errorType}>{link.errorType}</span>
                                            <span className={styles.errorMessage}>{link.errorMessage}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {scanComplete && (
                        <div className={styles.completeBanner}>
                            <CheckCircle2 size={20} />
                            Scan Complete! Found {stats.brokenLinks} broken link{stats.brokenLinks !== 1 ? 's' : ''}.
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
