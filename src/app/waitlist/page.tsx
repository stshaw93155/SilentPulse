'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { CheckCircle2, Zap, Tag, Map } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import SectionLabel from '@/components/public/SectionLabel'
import styles from './page.module.css'

export default function WaitlistPage() {
    const [email, setEmail] = useState('')
    const [name, setName] = useState('')
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
    const [count, setCount] = useState<number | null>(null)
    const [errorMsg, setErrorMsg] = useState('')

    useEffect(() => {
        fetch('/api/waitlist')
            .then(r => r.json())
            .then(d => setCount(d.count))
            .catch(() => { })
    }, [])

    const handleJoin = async () => {
        if (!email || !email.includes('@')) {
            setErrorMsg('Please enter a valid email address.')
            return
        }
        setErrorMsg('')
        setStatus('loading')
        try {
            const res = await fetch('/api/waitlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, name }),
            })
            const data = await res.json()
            if (res.ok) {
                setStatus('success')
                setCount(data.count)
            } else {
                setErrorMsg(data.error || 'Something went wrong.')
                setStatus('error')
            }
        } catch {
            setErrorMsg('Network error. Please try again.')
            setStatus('error')
        }
    }

    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge="EARLY ACCESS"
                    title="Get Early Access to"
                    titleAccent="Veltra RPS"
                    subtitle="Join the waitlist and be first to know when we launch. Early members get 30% off their first 3 months — forever."
                />

                {/* Email capture form */}
                <section className={styles.formSection}>
                    <div className={styles.formCard}>
                        <div className={styles.countBlock}>
                            <div className={styles.countNum}>
                                <span style={{ color: '#A3FF3F' }}>{count !== null ? count.toLocaleString('en-IN') : '—'}</span> people waiting
                            </div>
                            <p className={styles.countSub}>Spots are limited — free plan users locked in first</p>
                        </div>

                        {status === 'success' ? (
                            <div className={styles.successMsg}>
                                <div className={styles.successIcon}><CheckCircle2 size={40} color="#A3FF3F" /></div>
                                <h3>You&apos;re on the list!</h3>
                                <p>We&apos;ll email you at <strong>{email}</strong> when we launch. Early access = 30% off.</p>
                            </div>
                        ) : (
                            <>
                                <input
                                    type="email"
                                    placeholder="your@email.com"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    className={`input ${styles.formInput}`}
                                />
                                <input
                                    type="text"
                                    placeholder="Your name (optional)"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    className={`input ${styles.formInput}`}
                                />
                                {errorMsg && <p className={styles.errMsg}>{errorMsg}</p>}
                                <button
                                    onClick={handleJoin}
                                    disabled={status === 'loading'}
                                    className="btn btn-primary btn-lg"
                                    style={{ width: '100%' }}
                                >
                                    {status === 'loading' ? 'Joining...' : 'Join the Waitlist'}
                                </button>
                                <p className={styles.noSpam}>No spam. Unsubscribe any time.</p>
                            </>
                        )}
                    </div>
                </section>

                {/* Benefits */}
                <section className={styles.benefitsSection}>
                    <div className="container">
                        <div style={{ textAlign: 'center', marginBottom: 40 }}>
                            <SectionLabel text="Why join early" />
                            <h2 style={{ color: '#111111', letterSpacing: '-0.03em' }}>What you get by joining</h2>
                        </div>
                        <div className={styles.benefitGrid}>
                            {[
                                { Icon: Tag, title: '30% off first 3 months', desc: 'Exclusively for waitlist members. Price locked in forever — even if we raise prices.' },
                                { Icon: Zap, title: 'Beta access first', desc: 'Use Veltra RPS before the public launch. Shape it before anyone else sees it.' },
                                { Icon: Map, title: 'Shape the roadmap', desc: 'Your feedback decides what gets built next. Direct line to the founder.' },
                            ].map(b => (
                                <div key={b.title} className={styles.benefitCard}>
                                    <div className={styles.benefitEmoji}><b.Icon size={28} color="#A3FF3F" /></div>
                                    <h3 className={styles.benefitTitle}>{b.title}</h3>
                                    <p className={styles.benefitDesc}>{b.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Stats strip */}
                <section className={styles.statsStrip}>
                    <div className="container">
                        <div className={styles.statsRow}>
                            {[
                                { val: count !== null ? `${count}+` : '—', label: 'People on waitlist' },
                                { val: 'Soon', label: 'Launching' },
                                { val: 'Free', label: 'Plan available' },
                                { val: '30%', label: 'Off for early members' },
                            ].map(s => (
                                <div key={s.label} className={styles.statItem}>
                                    <div className={styles.statVal}>{s.val}</div>
                                    <div className={styles.statLabel}>{s.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
