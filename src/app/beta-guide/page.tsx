import Link from 'next/link'
import { Shield, CheckCircle, XCircle, Info, Zap, Lock, Mail } from 'lucide-react'
import styles from './BetaGuide.module.css'

export default function BetaGuidePage() {
    return (
        <div className={styles.page}>
            <div className={styles.container}>
                <div className={styles.header}>
                    <Shield className={styles.headerIcon} size={48} />
                    <h1 className={styles.title}>BrokFinder Beta Guide</h1>
                    <p className={styles.subtitle}>
                        Welcome to the BrokFinder beta! Here's everything you need to know to get started.
                    </p>
                </div>

                {/* Getting Started Section */}
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                        <Zap size={24} />
                        Getting Started
                    </h2>
                    <div className={styles.card}>
                        <h3>How to Sign Up</h3>
                        <ol className={styles.stepsList}>
                            <li>Click the <strong>"Start Free"</strong> button on the homepage</li>
                            <li>Enter your email address and create a password</li>
                            <li>Verify your email via the link sent to your inbox</li>
                            <li>You'll be automatically enrolled in the <strong>BETA plan</strong></li>
                            <li>Start monitoring your websites immediately!</li>
                        </ol>
                    </div>

                    <div className={styles.card}>
                        <h3>How to Log In</h3>
                        <ol className={styles.stepsList}>
                            <li>Click <strong>"Log in"</strong> in the navigation</li>
                            <li>Enter your registered email and password</li>
                            <li>Access your dashboard instantly</li>
                        </ol>
                        <div className={styles.infoBox}>
                            <Info size={16} />
                            <span>OTP verification available for enhanced security</span>
                        </div>
                    </div>
                </section>

                {/* Beta Features Section */}
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                        <CheckCircle size={24} />
                        Available Features (Beta)
                    </h2>
                    <div className={styles.featuresGrid}>
                        <div className={`${styles.featureCard} ${styles.available}`}>
                            <CheckCircle size={20} />
                            <h4>Website Monitoring</h4>
                            <p>Real-time uptime monitoring for your websites</p>
                        </div>
                        <div className={`${styles.featureCard} ${styles.available}`}>
                            <CheckCircle size={20} />
                            <h4>Broken Link Detection</h4>
                            <p>Automatically scan and identify broken links</p>
                        </div>
                        <div className={`${styles.featureCard} ${styles.available}`}>
                            <CheckCircle size={20} />
                            <h4>Email Alerts</h4>
                            <p>Instant notifications when issues are detected</p>
                        </div>
                        <div className={`${styles.featureCard} ${styles.available}`}>
                            <CheckCircle size={20} />
                            <h4>Dashboard Analytics</h4>
                            <p>View detailed reports and statistics</p>
                        </div>
                        <div className={`${styles.featureCard} ${styles.available}`}>
                            <CheckCircle size={20} />
                            <h4>Multi-Website Support</h4>
                            <p>Monitor multiple websites from one account</p>
                        </div>
                        <div className={`${styles.featureCard} ${styles.available}`}>
                            <CheckCircle size={20} />
                            <h4>Response Time Tracking</h4>
                            <p>Monitor website performance metrics</p>
                        </div>
                    </div>
                </section>

                {/* Currently Unavailable Section */}
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                        <XCircle size={24} />
                        Temporarily Unavailable
                    </h2>
                    <div className={styles.alertBox}>
                        <Lock size={24} />
                        <div>
                            <h3>Payment Gateway - Coming Soon</h3>
                            <p>
                                During the beta testing phase, <strong>all payment features are disabled</strong>.
                                You have full access to all beta features <strong>completely free</strong>.
                                Payment options will be enabled after the beta period ends.
                            </p>
                        </div>
                    </div>
                    <div className={styles.featuresGrid}>
                        <div className={`${styles.featureCard} ${styles.unavailable}`}>
                            <XCircle size={20} />
                            <h4>Paid Subscriptions</h4>
                            <p>Available after beta testing</p>
                        </div>
                        <div className={`${styles.featureCard} ${styles.unavailable}`}>
                            <XCircle size={20} />
                            <h4>Plan Upgrades</h4>
                            <p>Available after beta testing</p>
                        </div>
                    </div>
                </section>

                {/* Beta Expectations Section */}
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                        <Info size={24} />
                        What to Expect During Beta
                    </h2>
                    <div className={styles.card}>
                        <ul className={styles.expectationsList}>
                            <li>
                                <strong>Free Access:</strong> All features are free during beta testing
                            </li>
                            <li>
                                <strong>Your Feedback Matters:</strong> We use your reviews and feedback to improve the system
                            </li>
                            <li>
                                <strong>Data Security:</strong> Your data is encrypted and secured - we will never sell your information
                            </li>
                            <li>
                                <strong>Possible Updates:</strong> Features may change based on feedback and testing
                            </li>
                            <li>
                                <strong>Bug Reports Welcome:</strong> Found an issue? Let us know and we'll fix it!
                            </li>
                            <li>
                                <strong>Limited Support:</strong> Priority support coming in full release
                            </li>
                        </ul>
                    </div>
                </section>

                {/* Contact Section */}
                <section className={styles.section}>
                    <div className={styles.ctaCard}>
                        <Mail size={32} />
                        <h3>Need Help or Have Feedback?</h3>
                        <p>We'd love to hear from you! Your input helps us build a better product.</p>
                        <div className={styles.ctaButtons}>
                            <Link href="/signup" className={styles.primaryBtn}>
                                Get Started
                            </Link>
                            <Link href="/" className={styles.secondaryBtn}>
                                Back to Home
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    )
}
