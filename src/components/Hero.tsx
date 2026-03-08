'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight, ShieldCheck, TrendingDown, AlertTriangle, Clock, DollarSign, Zap, Lock, Activity } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import styles from './Hero.module.css'

const rotatingPhrases = [
    'When Your Site Goes Down',
    'Through Broken Links & 404s',
    'Every Second Your Page Is Slow',
    'When SSL Expires Unnoticed',
    'Every Time DNS Fails Silently',
]

// Revenue loss ticker
function RevenueLossTicker() {
    const [lostRevenue, setLostRevenue] = useState(0)
    const [incidents, setIncidents] = useState([
        { site: 'store.example.com', issue: 'Site Down', loss: '₹4,200/hr', status: 'down' },
        { site: 'shop.agency.io', issue: 'Broken Checkout', loss: '₹1,800/hr', status: 'down' },
        { site: 'app.startup.co', issue: 'SSL Expired', loss: '₹900/hr', status: 'warning' },
        { site: 'landing.brand.in', issue: 'Slow (4.2s)', loss: '₹620/hr', status: 'degraded' },
        { site: 'blog.mybiz.com', issue: '23 Broken Links', loss: '₹380/hr SEO', status: 'warning' },
    ])

    useEffect(() => {
        const interval = setInterval(() => {
            setLostRevenue(prev => prev + Math.floor(Math.random() * 80) + 20)
        }, 800)
        return () => clearInterval(interval)
    }, [])

    return (
        <div className={styles.statusCard}>
            <div className={styles.statusHeader}>
                <div className={styles.statusHeaderLeft}>
                    <div className={styles.liveIndicator}>
                        <span className={styles.liveDot}></span>
                        Revenue Protection Active
                    </div>
                </div>
                <div className={styles.statusStats}>
                    <span className={styles.statProtected}>5 Protected</span>
                </div>
            </div>

            {/* Revenue loss counter */}
            <div className={styles.revenueCounter}>
                <div className={styles.revenueCounterLabel}>
                    <TrendingDown size={13} /> Revenue at risk right now
                </div>
                <div className={styles.revenueCounterVal}>
                    ₹{lostRevenue.toLocaleString('en-IN')}
                </div>
                <div className={styles.revenueCounterSub}>from unresolved incidents — Veltra RPS alerts you instantly</div>
            </div>

            <div className={styles.statusList}>
                {incidents.map((inc, i) => (
                    <motion.div
                        key={i}
                        className={`${styles.statusItem} ${inc.status === 'down' ? styles.statusDown : inc.status === 'warning' ? styles.statusWarning : styles.statusDegraded}`}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + i * 0.08, type: 'spring', stiffness: 200, damping: 20 }}
                    >
                        <div className={styles.statusItemLeft}>
                            {inc.status === 'down'
                                ? <AlertTriangle size={14} className={styles.statusIconDown} />
                                : <Clock size={14} className={styles.statusIconDegraded} />
                            }
                            <div>
                                <div className={styles.siteName}>{inc.site}</div>
                                <div className={styles.issueLabel}>{inc.issue}</div>
                            </div>
                        </div>
                        <div className={styles.lossTag}>{inc.loss}</div>
                    </motion.div>
                ))}
            </div>
            <div className={styles.statusFooter}>
                <span className={styles.uptimeLabel}><ShieldCheck size={12} /> Protected since joining Veltra:</span>
                <span className={styles.uptimeValue} style={{ color: 'var(--color-success)' }}>₹2.4L saved</span>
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
                        <ShieldCheck size={14} />
                        Veltra RPS — Active on 2,000+ websites right now
                    </motion.div>

                    <motion.h1
                        className={styles.title}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
                    >
                        You Lose Revenue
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
                        Veltra RPS watches your websites around the clock — alerting you the instant uptime drops, links break, pages slow down, SSL expires, or DNS fails. Built so revenue threats never become revenue losses.
                    </motion.p>

                    {/* Revenue impact stats */}
                    <motion.div
                        className={styles.impactRow}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.25 }}
                    >
                        {[
                            { icon: DollarSign, val: '₹4,200/hr', label: 'lost during downtime on average' },
                            { icon: TrendingDown, val: '−7%', label: 'conversions lost per 1 sec delay' },
                            { icon: Activity, val: '88%', label: 'of visitors never come back after a bad experience' },
                        ].map((s, i) => (
                            <div key={i} className={styles.impactStat}>
                                <s.icon size={14} className={styles.impactIcon} />
                                <span className={styles.impactVal}>{s.val}</span>
                                <span className={styles.impactLabel}>{s.label}</span>
                            </div>
                        ))}
                    </motion.div>

                    <motion.div
                        className={styles.cta}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
                    >
                        <Link href="/signup" className={`btn btn-primary btn-lg ${styles.ctaBtn}`}>
                            Start Protecting Revenue — Free
                            <ArrowRight size={18} />
                        </Link>
                        <p className={styles.ctaNote}>
                            No credit card needed · Free plan available · Setup in 2 minutes
                        </p>
                    </motion.div>

                    <motion.div
                        className={styles.features}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5, delay: 0.45 }}
                    >
                        {[
                            { icon: Zap, label: '30s response checks' },
                            { icon: Lock, label: 'SSL & DNS shields' },
                            { icon: AlertTriangle, label: 'Broken link radar' },
                            { icon: ShieldCheck, label: 'Instant revenue alerts' },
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
                    <RevenueLossTicker />
                </motion.div>
            </div>
        </section>
    )
}
