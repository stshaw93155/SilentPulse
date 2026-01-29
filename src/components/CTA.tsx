import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import styles from './CTA.module.css'

export default function CTA() {
    return (
        <section className={styles.cta}>
            <div className={styles.bgGradient}></div>
            <div className={styles.bgPattern}></div>

            <div className={styles.container}>
                <h2 className={styles.title}>
                    Ready to monitor your website?
                </h2>
                <p className={styles.subtitle}>
                    Start for free. No credit card required. Set up in under 5 minutes.
                </p>

                <div className={styles.actions}>
                    <Link href="/signup" className={styles.primaryBtn}>
                        Start Monitoring Free
                        <ArrowRight size={18} />
                    </Link>
                    <Link href="#pricing" className={styles.secondaryBtn}>
                        View Pricing
                    </Link>
                </div>

                <div className={styles.stats}>
                    <div className={styles.stat}>
                        <span className={styles.statValue}>2,000+</span>
                        <span className={styles.statLabel}>Websites Monitored</span>
                    </div>
                    <div className={styles.divider}></div>
                    <div className={styles.stat}>
                        <span className={styles.statValue}>99.9%</span>
                        <span className={styles.statLabel}>Uptime SLA</span>
                    </div>
                    <div className={styles.divider}></div>
                    <div className={styles.stat}>
                        <span className={styles.statValue}>50M+</span>
                        <span className={styles.statLabel}>Checks Performed</span>
                    </div>
                </div>
            </div>
        </section>
    )
}
