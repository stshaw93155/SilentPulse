'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, X, ShieldCheck } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import styles from './Header.module.css'

export default function Header() {
    const [isScrolled, setIsScrolled] = useState(false)
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 10)
        }
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    return (
        <motion.header
            className={`${styles.header} ${isScrolled ? styles.scrolled : ''}`}
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
        >
            <div className={styles.container}>
                <Link href="/" className={styles.logo}>
                    <div className={styles.logoIcon}>
                        <ShieldCheck size={20} />
                    </div>
                    <span className={styles.logoText}>Veltra <span style={{ color: 'var(--color-primary)', fontSize: '0.75em', fontWeight: 600, letterSpacing: '0.08em', verticalAlign: 'middle' }}>RPS</span></span>
                </Link>

                <nav className={styles.nav}>
                    <Link href="#features" className={styles.navLink}>Features</Link>
                    <Link href="#pricing" className={styles.navLink}>Pricing</Link>
                    <Link href="/integrations" className={styles.navLink}>Integrations</Link>
                    <Link href="/compare/veltra-vs-uptimerobot" className={styles.navLink}>Compare</Link>
                    <Link href="/waitlist" className={styles.navLink}>Waitlist</Link>
                </nav>

                <div className={styles.actions}>
                    <Link href="/login" className={styles.loginBtn}>Log in</Link>
                    <Link href="/signup" className={`btn btn-primary ${styles.signupBtn}`}>
                        Protect My Revenue
                    </Link>
                </div>

                <button
                    className={styles.mobileMenuBtn}
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    aria-label="Toggle menu"
                >
                    {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>

            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        className={styles.mobileMenu}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        style={{ overflow: 'hidden' }}
                    >
                        <nav className={styles.mobileNav}>
                            <Link href="#features" className={styles.mobileNavLink} onClick={() => setIsMobileMenuOpen(false)}>Features</Link>
                            <Link href="#pricing" className={styles.mobileNavLink} onClick={() => setIsMobileMenuOpen(false)}>Pricing</Link>
                            <Link href="#faq" className={styles.mobileNavLink} onClick={() => setIsMobileMenuOpen(false)}>FAQ</Link>
                            <hr className={styles.divider} />
                            <Link href="/login" className={styles.mobileNavLink}>Log in</Link>
                            <Link href="/signup" className={`btn btn-primary ${styles.mobileSignupBtn}`}>Start Free</Link>
                        </nav>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.header>
    )
}
