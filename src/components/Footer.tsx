import Link from 'next/link'
import { ShieldCheck, Twitter, Github, Linkedin, Mail } from 'lucide-react'
import styles from './Footer.module.css'

export default function Footer() {
    return (
        <footer className={styles.footer}>
            <div className={styles.container}>
                <div className={styles.grid}>
                    <div className={styles.brand}>
                        <Link href="/" className={styles.logo}>
                            <div className={styles.logoIcon}>
                                <ShieldCheck size={18} />
                            </div>
                            <span className={styles.logoText}>Veltra <span style={{ color: 'var(--color-primary)', fontSize: '0.75em', fontWeight: 600, letterSpacing: '0.06em' }}>RPS</span></span>
                        </Link>
                        <p className={styles.tagline}>
                            Your 24/7 Revenue Protection System. Stop losing money to downtime, broken links, and slow pages.
                        </p>
                        <div className={styles.social}>
                            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className={styles.socialLink}>
                                <Twitter size={18} />
                            </a>
                            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className={styles.socialLink}>
                                <Github size={18} />
                            </a>
                            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className={styles.socialLink}>
                                <Linkedin size={18} />
                            </a>
                            <a href="mailto:hello@veltra.io" className={styles.socialLink}>
                                <Mail size={18} />
                            </a>
                        </div>
                    </div>

                    <div className={styles.column}>
                        <h4 className={styles.columnTitle}>Product</h4>
                        <nav className={styles.columnNav}>
                            <Link href="#features" className={styles.columnLink}>Features</Link>
                            <Link href="#pricing" className={styles.columnLink}>Pricing</Link>
                            <Link href="/changelog" className={styles.columnLink}>Changelog</Link>
                            <Link href="/status" className={styles.columnLink}>Status Page</Link>
                        </nav>
                    </div>

                    <div className={styles.column}>
                        <h4 className={styles.columnTitle}>Compare</h4>
                        <nav className={styles.columnNav}>
                            <Link href="/compare/veltra-vs-uptimerobot" className={styles.columnLink}>vs UptimeRobot</Link>
                            <Link href="/compare/veltra-vs-oh-dear" className={styles.columnLink}>vs Oh Dear</Link>
                            <Link href="/compare/veltra-vs-better-stack" className={styles.columnLink}>vs Better Stack</Link>
                            <Link href="/compare/veltra-vs-pingdom" className={styles.columnLink}>vs Pingdom</Link>
                        </nav>
                    </div>

                    <div className={styles.column}>
                        <h4 className={styles.columnTitle}>Use Cases</h4>
                        <nav className={styles.columnNav}>
                            <Link href="/use-cases/freelancers" className={styles.columnLink}>For Freelancers</Link>
                            <Link href="/use-cases/agencies" className={styles.columnLink}>For Agencies</Link>
                            <Link href="/use-cases/ecommerce" className={styles.columnLink}>For Ecommerce</Link>
                            <Link href="/use-cases/saas-founders" className={styles.columnLink}>For SaaS Founders</Link>
                        </nav>
                    </div>

                    <div className={styles.column}>
                        <h4 className={styles.columnTitle}>Resources</h4>
                        <nav className={styles.columnNav}>
                            <Link href="/security" className={styles.columnLink}>Security</Link>
                            <Link href="/open" className={styles.columnLink}>Open Metrics</Link>
                            <Link href="/affiliates" className={styles.columnLink}>Affiliates</Link>
                            <Link href="/waitlist" className={styles.columnLink}>Waitlist</Link>
                            <Link href="/integrations" className={styles.columnLink}>Integrations</Link>
                            <Link href="/downtime-cost-calculator" className={styles.columnLink}>Downtime Calculator</Link>
                        </nav>
                    </div>

                    <div className={styles.column}>
                        <h4 className={styles.columnTitle}>Company</h4>
                        <nav className={styles.columnNav}>
                            <Link href="/about" className={styles.columnLink}>About</Link>
                            <Link href="/wall-of-love" className={styles.columnLink}>Wall of Love</Link>
                            <Link href="/report-sample" className={styles.columnLink}>Sample Report</Link>
                            <Link href="/privacy" className={styles.columnLink}>Privacy Policy</Link>
                            <Link href="/terms" className={styles.columnLink}>Terms of Service</Link>
                        </nav>
                    </div>
                </div>

                <div className={styles.bottom}>
                    <p className={styles.copyright}>
                        © {new Date().getFullYear()} Veltra. All rights reserved.
                    </p>
                    <p className={styles.built}>
                        Built to protect revenue for businesses & agencies
                    </p>
                </div>
            </div>
        </footer>
    )
}
