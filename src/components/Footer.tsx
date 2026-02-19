import Link from 'next/link'
import { Zap, Twitter, Github, Linkedin, Mail } from 'lucide-react'
import styles from './Footer.module.css'

export default function Footer() {
    return (
        <footer className={styles.footer}>
            <div className={styles.container}>
                <div className={styles.grid}>
                    <div className={styles.brand}>
                        <Link href="/" className={styles.logo}>
                            <div className={styles.logoIcon}>
                                <Zap size={18} />
                            </div>
                            <span className={styles.logoText}>SilentPulse</span>
                        </Link>
                        <p className={styles.tagline}>
                            Simple, affordable website monitoring. Know when your site goes down.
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
                            <a href="mailto:hello@SilentPulse.com" className={styles.socialLink}>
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
                        <h4 className={styles.columnTitle}>Resources</h4>
                        <nav className={styles.columnNav}>
                            <Link href="/docs" className={styles.columnLink}>Documentation</Link>
                        </nav>
                    </div>

                    <div className={styles.column}>
                        <h4 className={styles.columnTitle}>Company</h4>
                        <nav className={styles.columnNav}>
                            <Link href="/about" className={styles.columnLink}>About</Link>
                            <Link href="/support" className={styles.columnLink}>Support</Link>
                            <Link href="/privacy" className={styles.columnLink}>Privacy Policy</Link>
                            <Link href="/terms" className={styles.columnLink}>Terms of Service</Link>
                            <Link href="/cookies" className={styles.columnLink}>Cookie Policy</Link>
                            <Link href="/refund" className={styles.columnLink}>Refund Policy</Link>
                        </nav>
                    </div>
                </div>

                <div className={styles.bottom}>
                    <p className={styles.copyright}>
                        © {new Date().getFullYear()} SilentPulse. All rights reserved.
                    </p>
                    <p className={styles.built}>
                        Built with ❤️ for small businesses & creators
                    </p>
                </div>
            </div>
        </footer>
    )
}
