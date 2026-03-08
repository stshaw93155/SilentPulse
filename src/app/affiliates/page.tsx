'use client'

import { useState } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import SectionLabel from '@/components/public/SectionLabel'
import styles from './page.module.css'

const plans = [
    { name: 'Starter', price: 799, cut: 240 },
    { name: 'Freelancer', price: 1499, cut: 450 },
    { name: 'Agency', price: 3499, cut: 1050 },
    { name: 'Pro Agency', price: 5999, cut: 1800 },
    { name: 'Enterprise', price: 11999, cut: 3600 },
]

const faqs = [
    { q: 'When do I get paid?', a: 'Monthly via bank transfer or UPI. Minimum payout threshold of ₹500.' },
    { q: 'How long do cookies last?', a: '90 days. If someone clicks your link and pays within 90 days, you get credit for the referral.' },
    { q: 'Is there a limit to earnings?', a: 'No cap at all. Refer 100 agencies and earn ₹1,05,000/month in passive income.' },
    { q: 'Can I refer myself?', a: 'No — self-referrals are not eligible and will be disqualified.' },
]

export default function AffiliatesPage() {
    const [referrals, setReferrals] = useState(5)
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [website, setWebsite] = useState('')
    const [promotion, setPromotion] = useState('My freelance clients')
    const [applyStatus, setApplyStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
    const [applyError, setApplyError] = useState('')
    const [openFaq, setOpenFaq] = useState<number | null>(null)

    const avgPlan = 1499
    const monthly = Math.round(referrals * avgPlan * 0.3)
    const annual = monthly * 12

    const handleApply = async () => {
        if (!name || !email || !email.includes('@')) {
            setApplyError('Please enter your name and a valid email.')
            return
        }
        setApplyError('')
        setApplyStatus('loading')
        try {
            const res = await fetch('/api/affiliates/apply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, website, promotion }),
            })
            if (res.ok) {
                setApplyStatus('success')
            } else {
                const d = await res.json()
                setApplyError(d.error || 'Failed to submit. Please try again.')
                setApplyStatus('error')
            }
        } catch {
            setApplyError('Network error. Please try again.')
            setApplyStatus('error')
        }
    }

    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge="AFFILIATE PROGRAM"
                    title="Earn"
                    titleAccent="30% recurring commission"
                    subtitle="Refer Veltra RPS to your network. Earn 30% of every payment — every month — for as long as they stay subscribed."
                />

                {/* How it works */}
                <section className={styles.howSection}>
                    <div className="container">
                        <div style={{ textAlign: 'center', marginBottom: 48 }}>
                            <SectionLabel text="How it works" />
                            <h2>Three simple steps</h2>
                        </div>
                        <div className={styles.stepsGrid}>
                            {[
                                { num: '1', title: 'Get your link', desc: 'Sign up below and receive a unique referral URL to share.' },
                                { num: '2', title: 'Share it', desc: 'Share with your clients, followers, newsletter, or agency network.' },
                                { num: '3', title: 'Earn forever', desc: 'Receive 30% of every payment they make — every month, forever.' },
                            ].map(s => (
                                <div key={s.num} className={styles.stepCard}>
                                    <div className={styles.stepNum}>{s.num}</div>
                                    <h3 className={styles.stepTitle}>{s.title}</h3>
                                    <p className={styles.stepDesc}>{s.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Calculator */}
                <section className={styles.calcSection}>
                    <div className="container">
                        <div className={styles.calcCard}>
                            <SectionLabel text="Earnings calculator" color="purple" />
                            <h2 className={styles.calcTitle}>How much could you earn?</h2>
                            <div className={styles.sliderRow}>
                                <label className={styles.sliderLabel}>{referrals} referrals on Freelancer plan</label>
                                <input
                                    type="range"
                                    min={1}
                                    max={50}
                                    value={referrals}
                                    onChange={e => setReferrals(Number(e.target.value))}
                                    className={styles.slider}
                                />
                            </div>
                            <div className={styles.calcResults}>
                                <div className={styles.calcResult}>
                                    <div className={styles.calcVal}>₹{monthly.toLocaleString('en-IN')}</div>
                                    <div className={styles.calcLabel}>per month</div>
                                </div>
                                <div className={styles.calcDivider}>=</div>
                                <div className={styles.calcResult}>
                                    <div className={styles.calcVal} style={{ color: '#A3FF3F' }}>₹{annual.toLocaleString('en-IN')}</div>
                                    <div className={styles.calcLabel}>per year</div>
                                </div>
                            </div>
                            <p className={styles.calcNote}>30% commission on ₹1,499/mo Freelancer plan. Commission applies to all plans.</p>
                        </div>
                    </div>
                </section>

                {/* Commission table */}
                <section className={styles.tableSection}>
                    <div className="container">
                        <div style={{ textAlign: 'center', marginBottom: 40 }}>
                            <SectionLabel text="Commission structure" color="green" />
                            <h2>Your 30% cut per plan</h2>
                        </div>
                        <div className={styles.commTable}>
                            <div className={styles.commHeader}>
                                <span>Plan</span>
                                <span>Monthly price</span>
                                <span className={styles.greenCol}>Your 30% cut</span>
                            </div>
                            {plans.map(p => (
                                <div key={p.name} className={styles.commRow}>
                                    <span className={styles.commPlan}>{p.name}</span>
                                    <span className={styles.commPrice}>₹{p.price.toLocaleString('en-IN')}</span>
                                    <span className={styles.commCut}>₹{p.cut.toLocaleString('en-IN')}/mo per referral</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Signup form */}
                <section className={styles.formSection}>
                    <div className="container">
                        <div className={styles.formCard}>
                            <SectionLabel text="Apply to join" />
                            <h2>Apply for the affiliate program</h2>
                            <p className={styles.formSubtitle}>Applications reviewed within 48 hours.</p>

                            {applyStatus === 'success' ? (
                                <div className={styles.successMsg}>
                                    <div className={styles.successIcon}>✓</div>
                                    <h3>Application received!</h3>
                                    <p>We&apos;ll review your application and email you within 48 hours.</p>
                                </div>
                            ) : (
                                <div className={styles.formGrid}>
                                    <input placeholder="Full name" value={name} onChange={e => setName(e.target.value)} className="input" />
                                    <input placeholder="Email address" type="email" value={email} onChange={e => setEmail(e.target.value)} className="input" />
                                    <input placeholder="Website or social profile URL (optional)" value={website} onChange={e => setWebsite(e.target.value)} className={`input ${styles.fullCol}`} />
                                    <select value={promotion} onChange={e => setPromotion(e.target.value)} className={`input ${styles.fullCol}`}>
                                        <option>My freelance clients</option>
                                        <option>Blog or newsletter</option>
                                        <option>YouTube / social media</option>
                                        <option>Agency network</option>
                                        <option>Other</option>
                                    </select>
                                    {applyError && <p className={`${styles.errMsg} ${styles.fullCol}`}>{applyError}</p>}
                                    <div className={styles.fullCol}>
                                        <button onClick={handleApply} disabled={applyStatus === 'loading'} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                                            {applyStatus === 'loading' ? 'Submitting...' : 'Apply to Join'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* FAQ */}
                <section className={styles.faqSection}>
                    <div className="container">
                        <div style={{ maxWidth: 640, margin: '0 auto' }}>
                            <SectionLabel text="FAQ" />
                            <h2 style={{ marginBottom: 28 }}>Common questions</h2>
                            {faqs.map((f, i) => (
                                <div key={i} className={styles.faqItem}>
                                    <button className={styles.faqQ} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                                        <span>{f.q}</span>
                                        <span className={styles.faqToggle}>{openFaq === i ? '−' : '+'}</span>
                                    </button>
                                    {openFaq === i && <div className={styles.faqA}>{f.a}</div>}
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
