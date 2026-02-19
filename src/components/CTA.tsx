'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import styles from './CTA.module.css'

export default function CTA() {
    return (
        <section className={styles.cta}>
            <div className={styles.bgGradient}></div>
            <div className={styles.bgPattern}></div>

            <div className={styles.container}>
                <motion.h2
                    className={styles.title}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 0.5 }}
                >
                    Ready to monitor your{' '}
                    <span className={styles.titleAccent}>website?</span>
                </motion.h2>
                <motion.p
                    className={styles.subtitle}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                >
                    Start for free. No credit card required. Set up in under 5 minutes.
                </motion.p>

                <motion.div
                    className={styles.actions}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                >
                    <motion.div whileTap={{ scale: 0.97 }}>
                        <Link href="/signup" className={styles.primaryBtn}>
                            Start Monitoring Free
                            <ArrowRight size={18} />
                        </Link>
                    </motion.div>
                    <Link href="#pricing" className={styles.secondaryBtn}>
                        View Pricing
                    </Link>
                </motion.div>

                <motion.div
                    className={styles.stats}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                >
                    {[
                        { value: '2,000+', label: 'Websites Monitored' },
                        { value: '99.9%', label: 'Uptime SLA' },
                        { value: '50M+', label: 'Checks Performed' },
                    ].map((stat, i) => (
                        <motion.div
                            key={i}
                            className={styles.stat}
                            initial={{ opacity: 0, y: 12 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.35 + i * 0.1, duration: 0.4 }}
                        >
                            <span className={styles.statValue}>{stat.value}</span>
                            <span className={styles.statLabel}>{stat.label}</span>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    )
}
