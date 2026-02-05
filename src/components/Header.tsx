'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, X, Zap, Shield } from 'lucide-react'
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
        <>
            <header className={`${styles.header} ${isScrolled ? styles.scrolled : ''}`}>
                <div className={styles.container}>
                    <Link href="/" className={styles.logo}>
                        <div className={styles.logoIcon}>
                            <Zap size={20} />
                        </div>
                        <span className={styles.logoText}>BrokFinder</span>
                    </Link>

                    <nav className={styles.nav}>
                        <Link href="#features" className={styles.navLink}>Features</Link>
                        <Link href="#pricing" className={styles.navLink}>Pricing</Link>
                        <Link href="#faq" className={styles.navLink}>FAQ</Link>
                    </nav>

                    <div className={styles.actions}>
                        <Link href="/login" className={styles.loginBtn}>Log in</Link>
                        <Link href="/signup" className={`btn btn-primary ${styles.signupBtn}`}>
                            Start Free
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

                {isMobileMenuOpen && (
                    <div className={styles.mobileMenu}>
                        <nav className={styles.mobileNav}>
                            <Link href="#features" className={styles.mobileNavLink} onClick={() => setIsMobileMenuOpen(false)}>Features</Link>
                            <Link href="#pricing" className={styles.mobileNavLink} onClick={() => setIsMobileMenuOpen(false)}>Pricing</Link>
                            <Link href="#faq" className={styles.mobileNavLink} onClick={() => setIsMobileMenuOpen(false)}>FAQ</Link>
                            <hr className={styles.divider} />
                            <Link href="/login" className={styles.mobileNavLink}>Log in</Link>
                            <Link href="/signup" className={`btn btn-primary ${styles.mobileSignupBtn}`}>Start Free</Link>
                        </nav>
                    </div>
                )}
            </header>

            <div className={styles.betaBanner}>
                <div className={styles.bannerContainer}>
                    <div className={styles.bannerContent}>
                        <div className={styles.bannerBadge}>
                            <Shield size={12} />
                            <span>BETA</span>
                        </div>
                        <p className={styles.bannerText}>
                            We value your feedback to improve our system. Your data is encrypted, secured, and never sold.
                        </p>
                    </div>
                    <Link href="/beta-guide" className={styles.bannerButton}>
                        🚀 Beta Guide - Start Here!
                    </Link>
                </div>
            </div>
        </>
    )
}
