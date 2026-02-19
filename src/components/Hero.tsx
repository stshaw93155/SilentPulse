'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle, XCircle, AlertTriangle, Clock, Link2, Zap, Shield, Bell } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import styles from './Hero.module.css'

const rotatingPhrases = [
    'Goes Down',
    'Has Broken Links',
    'Is Running Slow',
    'Loses Visitors',
    'Needs You',
]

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
                    <motion.div
                        key={i}
                        className={`${styles.statusItem} ${getStatusClass(site.status)}`}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 + i * 0.08, type: 'spring', stiffness: 200, damping: 20 }}
                    >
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
                    </motion.div>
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
    const [phraseIndex, setPhraseIndex] = useState(0)

    useEffect(() => {
        const interval = setInterval(() => {
            setPhraseIndex(prev => (prev + 1) % rotatingPhrases.length)
        }, 2500)
        return () => clearInterval(interval)
    }, [])

    return (
        <section className={styles.hero}>
            {/* Background Effects */}
            <div className={styles.bgGradient}></div>
            <div className={styles.bgGrid}></div>
            <div className={styles.bgOrb1}></div>
            <div className={styles.bgOrb2}></div>

            <div className={styles.container}>
                <div className={styles.content}>
                    <motion.div
                        className={styles.badge}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                        <Zap size={14} />
                        Trusted by 2,000+ websites
                    </motion.div>

                    <motion.h1
                        className={styles.title}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
                    >
                        Know When Your Site
                        <span className={styles.rotatingWrapper}>
                            <AnimatePresence mode="wait">
                                <motion.span
                                    key={phraseIndex}
                                    className={styles.titleGradient}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                                >
                                    {rotatingPhrases[phraseIndex]}
                                </motion.span>
                            </AnimatePresence>
                        </span>
                    </motion.h1>

                    <motion.p
                        className={styles.subtitle}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
                    >
                        Simple, affordable website monitoring. Get instant alerts when your site is down and find broken links before your visitors do.
                    </motion.p>

                    <motion.div
                        className={styles.cta}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
                    >
                        <Link href="/signup" className={`btn btn-primary btn-lg ${styles.ctaBtn}`}>
                            Start Monitoring Free
                            <ArrowRight size={18} />
                        </Link>
                        <p className={styles.ctaNote}>
                            No credit card required • 1 website free forever
                        </p>
                    </motion.div>

                    <motion.div
                        className={styles.features}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5, delay: 0.45 }}
                    >
                        {[
                            { icon: CheckCircle, label: '5-minute checks' },
                            { icon: Link2, label: 'Broken link detection' },
                            { icon: Bell, label: 'Instant alerts' },
                            { icon: Shield, label: 'SSL monitoring' },
                        ].map((item, i) => (
                            <motion.div
                                key={i}
                                className={styles.feature}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 + i * 0.07, duration: 0.4 }}
                            >
                                <item.icon size={18} className={styles.featureIcon} />
                                <span>{item.label}</span>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>

                <motion.div
                    className={styles.visual}
                    initial={{ opacity: 0, x: 40, scale: 0.96 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ duration: 0.7, delay: 0.3, type: 'spring', stiffness: 120, damping: 20 }}
                >
                    <StatusIndicator />
                </motion.div>
            </div>
        </section>
    )
}
