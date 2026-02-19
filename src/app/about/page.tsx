import Link from 'next/link'
import { ArrowLeft, Zap, Target, Users, Heart } from 'lucide-react'
import styles from './about.module.css'

export const metadata = {
    title: 'About Us | SilentPulse',
    description: 'Learn about SilentPulse - Simple, affordable website monitoring for everyone',
}

export default function AboutPage() {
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
                    <div className={styles.logoWrapper}>
                        <div className={styles.logo}>
                            <Zap size={32} />
                        </div>
                    </div>
                    <h1>About <span>SilentPulse</span></h1>
                    <p className={styles.tagline}>
                        Simple, affordable website monitoring. Know when your site goes down.
                    </p>
                </header>

                <div className={styles.content}>
                    <section className={styles.section}>
                        <h2>Our Mission</h2>
                        <p>
                            Website downtime costs businesses money, customers, and reputation. Yet many small businesses
                            and independent developers can't afford expensive monitoring solutions or don't have the technical
                            expertise to set them up.
                        </p>
                        <p>
                            <strong>SilentPulse was built to change that.</strong>
                        </p>
                        <p>
                            We believe that everyone deserves reliable website monitoring, regardless of their budget or
                            technical skill. That's why we've created a monitoring service that's both powerful and simple
                            to use, with pricing that makes sense for businesses of all sizes.
                        </p>
                    </section>

                    <div className={styles.values}>
                        <div className={styles.valueCard}>
                            <div className={styles.valueIcon}>
                                <Target size={24} />
                            </div>
                            <h3>Simple & Focused</h3>
                            <p>
                                No bloated dashboards or complicated setups. Just add your website URL and start monitoring
                                in seconds.
                            </p>
                        </div>

                        <div className={styles.valueCard}>
                            <div className={styles.valueIcon}>
                                <Heart size={24} />
                            </div>
                            <h3>Affordable for Everyone</h3>
                            <p>
                                From free plans for hobbyists to pro plans for agencies, we offer pricing that respects
                                your budget.
                            </p>
                        </div>

                        <div className={styles.valueCard}>
                            <div className={styles.valueIcon}>
                                <Users size={24} />
                            </div>
                            <h3>Built for Humans</h3>
                            <p>
                                Clear alerts, readable dashboards, and helpful support. No jargon, no confusion, just
                                information you can act on.
                            </p>
                        </div>
                    </div>

                    <section className={styles.section}>
                        <h2>What We Do</h2>
                        <p>
                            SilentPulse monitors your websites 24/7 and immediately alerts you when something goes wrong:
                        </p>
                        <ul>
                            <li><strong>Uptime Monitoring</strong> - Get notified instantly when your site goes down</li>
                            <li><strong>Performance Tracking</strong> - Monitor response times and detect slow pages</li>
                            <li><strong>Broken Link Detection</strong> - Find and fix broken links before they hurt your SEO</li>
                            <li><strong>Email Alerts</strong> - Receive detailed reports when issues are detected</li>
                            <li><strong>Historical Data</strong> - Track uptime and performance trends over time</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>Why We Built This</h2>
                        <p>
                            After seeing too many small businesses lose customers because they didn't know their website
                            was down, we decided to create a monitoring solution that anyone could use. One that didn't
                            require a CS degree to set up or a corporate budget to afford.
                        </p>
                        <p>
                            SilentPulse is the result of that mission. It's the monitoring tool we wish we'd had when we
                            were starting out.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>Our Commitment</h2>
                        <ul>
                            <li><strong>Privacy First</strong> - We only collect data necessary to provide the service</li>
                            <li><strong>No Hidden Fees</strong> - Transparent pricing, no surprises</li>
                            <li><strong>Always Improving</strong> - Regularly adding features based on user feedback</li>
                            <li><strong>Responsive Support</strong> - Real people ready to help when you need it</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>Our Technology</h2>
                        <p>
                            SilentPulse is built with modern, reliable technology:
                        </p>
                        <ul>
                            <li>Next.js and React for a fast, responsive interface</li>
                            <li>PostgreSQL for reliable data storage</li>
                            <li>Automated monitoring checks every 1-30 minutes</li>
                            <li>99.9% uptime SLA for our monitoring infrastructure</li>
                            <li>Enterprise-grade security and encryption</li>
                        </ul>
                    </section>

                    <section className={styles.cta}>
                        <h2>Join Thousands of Happy Users</h2>
                        <p>
                            Start monitoring your websites today. No credit card required for the free tier.
                        </p>
                        <div className={styles.ctaButtons}>
                            <Link href="/signup" className={styles.primaryButton}>
                                Get Started Free
                            </Link>
                            <Link href="/pricing" className={styles.secondaryButton}>
                                View Pricing
                            </Link>
                        </div>
                    </section>

                    <section className={styles.section}>
                        <h2>Get in Touch</h2>
                        <p>
                            Have questions or feedback? We'd love to hear from you.
                        </p>
                        <div className={styles.contact}>
                            <p><strong>Email:</strong> <a href="mailto:sumitshaw.design@gmail.com">sumitshaw.design@gmail.com</a></p>
                            <p><strong>Support:</strong> <Link href="/support">Contact Support</Link></p>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
