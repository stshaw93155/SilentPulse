'use client'

import { useState } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import SectionLabel from '@/components/public/SectionLabel'
import styles from './page.module.css'

const benchmarks = [
    { industry: 'Ecommerce (₹10L/mo store)', hourly: '₹1,389/hour' },
    { industry: 'SaaS product (₹5L/mo MRR)', hourly: '₹694/hour' },
    { industry: 'Agency (₹2L/mo revenue)', hourly: '₹278/hour' },
    { industry: 'Freelancer (₹50K/mo)', hourly: '₹69/hour' },
]

export default function DowntimeCostCalculatorPage() {
    const [monthlyRevenue, setMonthlyRevenue] = useState('')
    const [currency, setCurrency] = useState<'INR' | 'USD'>('INR')

    const revenue = parseFloat(monthlyRevenue) || 0
    const perMinute = revenue / 30 / 24 / 60
    const perHour = perMinute * 60
    const per4Hours = perHour * 4
    const perDay = perHour * 24
    const savedPer30s = perMinute * 0.5

    const fmt = (n: number) => {
        if (n === 0) return currency === 'INR' ? '₹0' : '$0'
        return currency === 'INR'
            ? `₹${Math.round(n).toLocaleString('en-IN')}`
            : `$${Math.round(n / 84).toLocaleString('en-US')}`
    }

    const tweetText = revenue > 0
        ? `My business loses ${fmt(perHour)} every hour it's down. I use @VeltraRPS to detect downtime in 30 seconds. Try it: veltraps.com`
        : 'Calculate your downtime cost at veltraps.com/downtime-cost-calculator'

    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge="FREE TOOL"
                    title="How much does downtime"
                    titleAccent="cost your business?"
                    subtitle="Enter your monthly revenue. Find out what every hour of downtime is costing you — in real time."
                />

                {/* Calculator */}
                <section className={styles.calcSection}>
                    <div className="container">
                        <div className={styles.calcCard}>
                            <div className={styles.calcInputRow}>
                                <div className={styles.inputWrap}>
                                    <span className={styles.currencyPrefix}>{currency === 'INR' ? '₹' : '$'}</span>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="Enter monthly revenue"
                                        value={monthlyRevenue}
                                        onChange={e => setMonthlyRevenue(e.target.value)}
                                        className={`input ${styles.revenueInput}`}
                                        id="monthly-revenue"
                                    />
                                </div>
                                <select
                                    value={currency}
                                    onChange={e => setCurrency(e.target.value as 'INR' | 'USD')}
                                    className={`input ${styles.currencySelect}`}
                                >
                                    <option value="INR">INR ₹</option>
                                    <option value="USD">USD $</option>
                                </select>
                            </div>

                            <div className={styles.calcLabel}>Your downtime cost:</div>
                            <div className={styles.resultsGrid}>
                                <div className={styles.resultRow} style={{ borderColor: 'rgba(251,146,60,0.3)' }}>
                                    <span className={styles.resultLabel}>Per minute</span>
                                    <span className={styles.resultVal} style={{ color: '#fb923c' }}>{fmt(perMinute)}</span>
                                </div>
                                <div className={styles.resultRow} style={{ borderColor: 'rgba(249,115,22,0.3)' }}>
                                    <span className={styles.resultLabel}>Per hour</span>
                                    <span className={styles.resultVal} style={{ color: '#f97316' }}>{fmt(perHour)}</span>
                                </div>
                                <div className={styles.resultRow} style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
                                    <span className={styles.resultLabel}>Per 4 hours</span>
                                    <span className={styles.resultVal} style={{ color: '#ef4444' }}>{fmt(per4Hours)}</span>
                                </div>
                                <div className={styles.resultRow} style={{ borderColor: 'rgba(220,38,38,0.3)' }}>
                                    <span className={styles.resultLabel}>Per day</span>
                                    <span className={styles.resultVal} style={{ color: '#dc2626' }}>{fmt(perDay)}</span>
                                </div>
                            </div>

                            {revenue > 0 && (
                                <div className={styles.saveNote}>
                                    Veltra RPS detects downtime in 30 seconds — saving you <strong>{fmt(savedPer30s)}</strong> per incident on average.
                                </div>
                            )}

                            <Link href="/signup" className={`btn btn-primary ${styles.signupBtn}`}>
                                Start Monitoring Free
                            </Link>

                            {/* Share */}
                            {revenue > 0 && (
                                <div className={styles.shareRow}>
                                    <a
                                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.tweetBtn}
                                    >
                                        Share your result on X
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Benchmarks */}
                <section className={styles.benchSection}>
                    <div className="container">
                        <div style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
                            <SectionLabel text="Industry benchmarks" color="orange" />
                            <h2 style={{ marginBottom: 28 }}>Average downtime cost by industry</h2>
                            <div className={styles.benchTable}>
                                <div className={styles.benchHeader}>
                                    <span>Industry</span>
                                    <span>Avg hourly cost</span>
                                </div>
                                {benchmarks.map(b => (
                                    <div key={b.industry} className={styles.benchRow}>
                                        <span className={styles.benchIndustry}>{b.industry}</span>
                                        <span className={styles.benchCost}>{b.hourly}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Final CTA */}
                <section className={styles.finalCta}>
                    <div className="container">
                        <div className={styles.finalCtaCard}>
                            <h2>Veltra RPS detects downtime in 30 seconds.</h2>
                            <p>Instant alerts via email, Discord, Telegram, or Slack. React before customers notice.</p>
                            <Link href="/signup" className="btn btn-primary btn-lg">Start Monitoring Free</Link>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
