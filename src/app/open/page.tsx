'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import SectionLabel from '@/components/public/SectionLabel'
import styles from './page.module.css'

interface Stats {
    users: number
    paying: number
    sitesCount: number
    checksToday: number
}

const milestones = [
    { date: 'Jan 2026', text: 'Started building Veltra RPS', done: true },
    { date: 'Mar 2026', text: 'Launched beta', done: true },
    { date: 'Coming soon', text: 'First 100 users', done: false },
    { date: 'Coming soon', text: 'First ₹1L MRR', done: false },
    { date: 'Coming soon', text: 'Desktop app launch', done: false },
]

const stack = ['Next.js 15', 'PostgreSQL', 'Prisma', 'Redis', 'BullMQ', 'Stripe', 'Resend', 'Hetzner VPS', 'Vercel']

function StatCard({ label, value, sub, loading }: { label: string; value: string; sub?: string; loading: boolean }) {
    return (
        <div className={styles.statCard}>
            <div className={styles.statNum}>{loading ? <span className={styles.skeleton} /> : value}</div>
            <div className={styles.statLabel}>{label}</div>
            {sub && <div className={styles.statSub}>{sub}</div>}
        </div>
    )
}

export default function OpenPage() {
    const [stats, setStats] = useState<Stats | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetch('/api/open/stats')
            .then(r => r.json())
            .then(d => { setStats(d); setLoading(false) })
            .catch(() => setLoading(false))
    }, [])

    const updatedDate = 'March 2026'

    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge="OPEN METRICS"
                    title="Building in"
                    titleAccent="public."
                    subtitle="We believe in transparency. Here are Veltra RPS's real numbers, updated monthly."
                />

                {/* Stats grid */}
                <section className={styles.statsSection}>
                    <div className="container">
                        <div style={{ textAlign: 'center', marginBottom: 40 }}>
                            <SectionLabel text="Live metrics" />
                            <h2>Current numbers</h2>
                        </div>
                        <div className={styles.statsGrid}>
                            <StatCard label="Total Users" value={stats ? stats.users.toLocaleString('en-IN') : '—'} sub={`as of ${updatedDate}`} loading={loading} />
                            <StatCard label="Paying Users" value={stats ? stats.paying.toLocaleString('en-IN') : '—'} loading={loading} />
                            <StatCard label="MRR" value="Early stage 🌱" loading={loading} />
                            <StatCard label="ARR" value="Early stage 🌱" loading={loading} />
                            <StatCard label="Sites Monitored" value={stats ? stats.sitesCount.toLocaleString('en-IN') : '—'} loading={loading} />
                            <StatCard label="Checks Today" value={stats ? stats.checksToday.toLocaleString('en-IN') : '—'} loading={loading} />
                            <StatCard label="Countries" value="1 (India)" sub="expanding soon" loading={loading} />
                            <StatCard label="Our Own Uptime" value="99.9%" loading={loading} />
                        </div>
                    </div>
                </section>

                {/* Milestones */}
                <section className={styles.milestonesSection}>
                    <div className="container">
                        <div style={{ maxWidth: 560, margin: '0 auto' }}>
                            <SectionLabel text="Journey" color="purple" />
                            <h2 style={{ marginBottom: 36 }}>Milestones</h2>
                            <div className={styles.timeline}>
                                {milestones.map((m, i) => (
                                    <div key={i} className={styles.timelineItem}>
                                        <div className={styles.timelineDot} style={{
                                            background: m.done ? '#A3FF3F' : 'transparent',
                                            borderColor: m.done ? '#A3FF3F' : 'rgba(255,255,255,0.2)',
                                        }} />
                                        {i < milestones.length - 1 && (
                                            <div className={styles.timelineLine} style={{
                                                borderLeftStyle: m.done ? 'solid' : 'dashed',
                                                borderColor: m.done ? 'rgba(163,255,63,0.3)' : 'rgba(255,255,255,0.1)',
                                            }} />
                                        )}
                                        <div className={styles.timelineContent}>
                                            <div className={styles.timelineDate} style={{ color: m.done ? '#A3FF3F' : 'rgba(255,255,255,0.3)' }}>
                                                {m.date}
                                            </div>
                                            <div className={styles.timelineText} style={{ color: m.done ? '#ffffff' : 'rgba(255,255,255,0.4)' }}>
                                                {m.text}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Stack */}
                <section className={styles.stackSection}>
                    <div className="container">
                        <div style={{ textAlign: 'center', marginBottom: 28 }}>
                            <SectionLabel text="Tech stack" color="blue" />
                            <h2>Built with</h2>
                        </div>
                        <div className={styles.stackPills}>
                            {stack.map(s => (
                                <span key={s} className={styles.stackPill}>{s}</span>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Footer note */}
                <section className={styles.noteSection}>
                    <div className="container">
                        <div className={styles.noteCard}>
                            <p>Numbers updated manually each month. Last updated: <strong>{updatedDate}</strong>.</p>
                            <p>This page exists because we believe the indie SaaS community is better when we share openly.</p>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
