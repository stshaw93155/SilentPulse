import Link from 'next/link'
import { ArrowLeft, Zap, Calendar, CheckCircle, Sparkles } from 'lucide-react'
import styles from './changelog.module.css'

export const metadata = {
    title: 'Changelog | SilentPulse',
    description: 'Latest updates and improvements to SilentPulse',
}

export default function ChangelogPage() {
    return (
        <div className={styles.page}>
            <div className={styles.bgOrb1}></div>
            <div className={styles.bgOrb2}></div>
            <div className={styles.container}>
                <Link href="/" className={styles.backLink}>
                    <ArrowLeft size={16} />
                    Back to Home
                </Link>

                <header className={styles.header}>
                    <h1>Product <span>Changelog</span></h1>
                    <p className={styles.subtitle}>
                        Track our latest features, updates, and improvements
                    </p>
                </header>

                <div className={styles.content}>
                    <div className={styles.changelogItem}>
                        <div className={styles.badge}>
                            <Sparkles size={16} />
                            Latest
                        </div>
                        <div className={styles.changelogHeader}>
                            <h2>January 2026 - Legal Pages & Design Refresh</h2>
                            <p className={styles.date}>
                                <Calendar size={14} />
                                January 30, 2026
                            </p>
                        </div>
                        <ul>
                            <li>
                                <CheckCircle size={16} />
                                Added comprehensive legal pages (Privacy, Terms, Cookie Policy, Refund Policy)
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Redesigned all pages with modern, vibrant UI matching home page design
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Created Help Center and Support page with FAQ section
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Enhanced About Us page with company values and mission
                            </li>
                        </ul>
                    </div>

                    <div className={styles.changelogItem}>
                        <div className={styles.changelogHeader}>
                            <h2>January 2026 - Email Alert System</h2>
                            <p className={styles.date}>
                                <Calendar size={14} />
                                January 28, 2026
                            </p>
                        </div>
                        <ul>
                            <li>
                                <CheckCircle size={16} />
                                Integrated email alerts for downtime detection
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Added broken link email notifications
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Implemented slow response time alerts
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Beautiful HTML email templates with branding
                            </li>
                        </ul>
                    </div>

                    <div className={styles.changelogItem}>
                        <div className={styles.changelogHeader}>
                            <h2>January 2026 - Core Features Launch</h2>
                            <p className={styles.date}>
                                <Calendar size={14} />
                                January 15, 2026
                            </p>
                        </div>
                        <ul>
                            <li>
                                <CheckCircle size={16} />
                                Uptime monitoring with 5-minute check intervals
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Broken link detection and crawling
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Response time tracking and analytics
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Multi-website dashboard
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                User authentication and account management
                            </li>
                        </ul>
                    </div>

                    <div className={styles.changelogItem}>
                        <div className={styles.changelogHeader}>
                            <h2>December 2025 - Beta Launch</h2>
                            <p className={styles.date}>
                                <Calendar size={14} />
                                December 1, 2025
                            </p>
                        </div>
                        <ul>
                            <li>
                                <CheckCircle size={16} />
                                Initial beta release for early testers
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Basic uptime monitoring functionality
                            </li>
                            <li>
                                <CheckCircle size={16} />
                                Dashboard prototype with real-time updates
                            </li>
                        </ul>
                    </div>
                </div>

                <section className={styles.cta}>
                    <Zap size={32} />
                    <h2>Stay Updated</h2>
                    <p>
                        We're constantly improving SilentPulse. Check back regularly for the latest updates!
                    </p>
                    <Link href="/" className={styles.primaryButton}>
                        Get Started Free
                    </Link>
                </section>
            </div>
        </div>
    )
}
