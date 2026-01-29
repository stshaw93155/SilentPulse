'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle, XCircle, AlertTriangle, Clock, Link2, Zap, Shield, Bell } from 'lucide-react'
import styles from './Hero.module.css'

// Animated status indicator
function StatusIndicator() {
    const [sites, setSites] = useState([
        { name: 'example.com', status: 'up', responseTime: 142 },
        { name: 'mystore.io', status: 'up', responseTime: 89 },
        { name: 'blog.dev', status: 'down', responseTime: 0 },
        { name: 'shop.co', status: 'up', responseTime: 203 },
        { name: 'api.service.io', status: 'degraded', responseTime: 1842 },
    ])

    useEffect(() => {
        const interval = setInterval(() => {
            setSites(prev => prev.map(site => ({
                ...site,
                responseTime: site.status === 'up'
                    ? Math.floor(Math.random() * 200) + 50
                    : site.status === 'degraded'
                        ? Math.floor(Math.random() * 1000) + 1500
                        : 0
            })))
        }, 2000)
        return () => clearInterval(interval)
    }, [])

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'up': return <CheckCircle size={16} className={styles.statusIconUp} />
            case 'down': return <XCircle size={16} className={styles.statusIconDown} />
            case 'degraded': return <AlertTriangle size={16} className={styles.statusIconDegraded} />
        }
    }

    const getStatusClass = (status: string) => {
        switch (status) {
            case 'up': return styles.statusUp
            case 'down': return styles.statusDown
            case 'degraded': return styles.statusDegraded
            default: return ''
        }
    }

    return (
        <div className={styles.statusCard}>
            <div className={styles.statusHeader}>
                <div className={styles.statusHeaderLeft}>
                    <div className={styles.liveIndicator}>
                        <span className={styles.liveDot}></span>
                        Live Monitoring
                    </div>
                </div>
                <div className={styles.statusStats}>
                    <span className={styles.statUp}>4 Up</span>
                    <span className={styles.statDown}>1 Down</span>
                </div>
            </div>
            <div className={styles.statusList}>
                {sites.map((site, i) => (
                    <div key={i} className={`${styles.statusItem} ${getStatusClass(site.status)}`}>
                        <div className={styles.statusItemLeft}>
                            {getStatusIcon(site.status)}
                            <span className={styles.siteName}>{site.name}</span>
                        </div>
                        <div className={styles.statusItemRight}>
                            {site.status !== 'down' && (
                                <span className={styles.responseTime}>
                                    <Clock size={12} />
                                    {site.responseTime}ms
                                </span>
                            )}
                            <span className={`${styles.statusBadge} ${getStatusClass(site.status)}`}>
                                {site.status === 'up' ? 'Operational' : site.status === 'down' ? 'Down' : 'Slow'}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
            <div className={styles.statusFooter}>
                <span className={styles.uptimeLabel}>30-day uptime:</span>
                <span className={styles.uptimeValue}>99.94%</span>
            </div>
        </div>
    )
}

export default function Hero() {
    return (
        <section className={styles.hero}>
            {/* Background Effects */}
            <div className={styles.bgGradient}></div>
            <div className={styles.bgGrid}></div>
            <div className={styles.bgOrb1}></div>
            <div className={styles.bgOrb2}></div>

            <div className={styles.container}>
                <div className={styles.content}>
                    <div className={styles.badge}>
                        <Zap size={14} />
                        Trusted by 2,000+ websites
                    </div>

                    <h1 className={styles.title}>
                        Know When Your Site
                        <span className={styles.titleGradient}> Goes Down</span>
                    </h1>

                    <p className={styles.subtitle}>
                        Simple, affordable website monitoring. Get instant alerts when your site is down and find broken links before your visitors do.
                    </p>

                    <div className={styles.cta}>
                        <Link href="/signup" className={`btn btn-primary btn-lg ${styles.ctaBtn}`}>
                            Start Monitoring Free
                            <ArrowRight size={18} />
                        </Link>
                        <p className={styles.ctaNote}>
                            No credit card required • 1 website free forever
                        </p>
                    </div>

                    <div className={styles.features}>
                        <div className={styles.feature}>
                            <CheckCircle size={18} className={styles.featureIcon} />
                            <span>5-minute checks</span>
                        </div>
                        <div className={styles.feature}>
                            <Link2 size={18} className={styles.featureIcon} />
                            <span>Broken link detection</span>
                        </div>
                        <div className={styles.feature}>
                            <Bell size={18} className={styles.featureIcon} />
                            <span>Instant alerts</span>
                        </div>
                        <div className={styles.feature}>
                            <Shield size={18} className={styles.featureIcon} />
                            <span>SSL monitoring</span>
                        </div>
                    </div>
                </div>

                <div className={styles.visual}>
                    <StatusIndicator />
                </div>
            </div>
        </section>
    )
}
