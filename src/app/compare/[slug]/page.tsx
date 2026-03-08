import { notFound } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import SectionLabel from '@/components/public/SectionLabel'
import styles from './page.module.css'

const competitors: Record<string, {
    name: string
    tagline: string
    price: string
    sites: string
    verdict: string
    whySwitch: string[]
}> = {
    'veltra-vs-uptimerobot': {
        name: 'UptimeRobot',
        tagline: 'Basic uptime monitoring',
        price: '$7/mo',
        sites: '50',
        verdict: 'UptimeRobot only does uptime. No SSL deep checks, no broken link scanner, no PDF reports, no white-label, no DNS monitoring. Fine for personal projects — not for agencies or ecommerce.',
        whySwitch: [
            'UptimeRobot has no broken link scanner — broken links kill your SEO silently.',
            'No PDF reports means you can\'t prove your value to clients.',
            'No DNS monitoring — domain hijacking goes undetected.',
        ],
    },
    'veltra-vs-oh-dear': {
        name: 'Oh Dear',
        tagline: 'Uptime + SSL + broken links',
        price: '$17/mo',
        sites: '5',
        verdict: 'Oh Dear is solid but gives you only 5 sites at $17. Veltra RPS Agency gives 40 sites at ₹3,499 (~$42) with white-label reports, analytics, and deeper crawling.',
        whySwitch: [
            'Oh Dear limits you to 5 sites at $17 — Veltra gives 40 sites at Agency tier.',
            'No white-label PDF reports — you can\'t brand the output for clients.',
            'No India-optimised pricing — Oh Dear is expensive for Indian freelancers.',
        ],
    },
    'veltra-vs-better-stack': {
        name: 'Better Stack',
        tagline: 'Uptime + on-call management',
        price: '$24/mo',
        sites: '10',
        verdict: 'Better Stack focuses on on-call incident management for dev teams. Veltra RPS focuses on agencies and ecommerce — PDF reports, white-label, broken links, and revenue protection.',
        whySwitch: [
            'Better Stack is designed for DevOps teams, not agencies or ecommerce stores.',
            'No broken link scanner or PDF client reports.',
            'No INR pricing — complex for Indian businesses.',
        ],
    },
    'veltra-vs-pingdom': {
        name: 'Pingdom',
        tagline: 'Uptime + performance',
        price: '$15/mo',
        sites: '1',
        verdict: 'Pingdom charges $15 for 1 site. Veltra RPS Starter covers 5 sites at ₹799 with SSL, DNS, broken links, and alerts. No comparison on value.',
        whySwitch: [
            'Pingdom charges $15 per site — Veltra covers 5 sites for ₹799.',
            'No broken link scanner or DNS monitoring in Pingdom\'s basic plan.',
            'No PDF reports for clients — you\'re monitoring but can\'t show proof.',
        ],
    },
}

const features = [
    { label: 'Uptime monitoring', sp: true, getValue: () => true },
    { label: 'SSL certificate checks', sp: true, getValue: () => 'partial' },
    { label: 'DNS monitoring', sp: true, getValue: () => false },
    { label: 'Broken link scanner', sp: true, getValue: () => false },
    { label: 'PDF reports', sp: true, getValue: () => false },
    { label: 'White-label reports', sp: true, getValue: () => false },
    { label: 'Regional health checks', sp: true, getValue: () => false },
    { label: 'Public status page', sp: true, getValue: () => 'partial' },
    { label: 'Discord / Telegram alerts', sp: true, getValue: () => false },
    { label: 'India (INR) pricing', sp: true, getValue: () => false },
]

const slug_specific_features: Record<string, Record<string, boolean | string>> = {
    'veltra-vs-uptimerobot': { 'SSL certificate checks': false, 'Public status page': true, 'Discord / Telegram alerts': false },
    'veltra-vs-oh-dear': { 'SSL certificate checks': true, 'Broken link scanner': true, 'Public status page': true, 'India (INR) pricing': false, 'White-label reports': false },
    'veltra-vs-better-stack': { 'SSL certificate checks': true, 'Public status page': true, 'Discord / Telegram alerts': false },
    'veltra-vs-pingdom': { 'SSL certificate checks': 'partial', 'Public status page': true },
}

function FeatureValue({ val }: { val: boolean | string }) {
    if (val === true) return <span className={styles.check}>✓</span>
    if (val === false) return <span className={styles.cross}>—</span>
    if (val === 'partial') return <span className={styles.partial}>~</span>
    return <span className={styles.textVal}>{val}</span>
}

export async function generateStaticParams() {
    return [
        { slug: 'veltra-vs-uptimerobot' },
        { slug: 'veltra-vs-oh-dear' },
        { slug: 'veltra-vs-better-stack' },
        { slug: 'veltra-vs-pingdom' },
    ]
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const c = competitors[slug]
    if (!c) return {}
    return {
        title: `Veltra RPS vs ${c.name} — Full Comparison 2026`,
        description: `Detailed comparison of Veltra RPS and ${c.name}. Features, pricing, and which is better for agencies and ecommerce.`,
        openGraph: {
            title: `Veltra RPS vs ${c.name} — Full Comparison 2026`,
            description: `Detailed comparison of Veltra RPS and ${c.name}. Features, pricing, and which is better for agencies and ecommerce.`,
            siteName: 'Veltra RPS',
        },
    }
}

export default async function CompareSlugPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const competitor = competitors[slug]
    if (!competitor) notFound()

    const slugFeatures = slug_specific_features[slug] ?? {}

    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge="COMPARISON"
                    title={`Veltra RPS vs`}
                    titleAccent={competitor.name}
                    subtitle={competitor.verdict}
                />

                {/* Comparison table */}
                <section className={styles.tableSection}>
                    <div className="container">
                        <div style={{ textAlign: 'center', marginBottom: 40 }}>
                            <SectionLabel text="Feature comparison" />
                            <h2>Side-by-side comparison</h2>
                        </div>

                        {/* Price row */}
                        <div className={styles.compTable}>
                            <div className={styles.compHeader}>
                                <div className={styles.headerFeature}>Feature</div>
                                <div className={styles.headerSP}>Veltra RPS</div>
                                <div className={styles.headerThem}>{competitor.name}</div>
                            </div>
                            <div className={styles.compRow}>
                                <span className={styles.featureLabel}>Monthly price</span>
                                <span className={styles.spVal}>₹799 ($14)</span>
                                <span className={styles.themVal}>{competitor.price}</span>
                            </div>
                            <div className={styles.compRow}>
                                <span className={styles.featureLabel}>Sites monitored</span>
                                <span className={styles.spVal}>5–150</span>
                                <span className={styles.themVal}>{competitor.sites}</span>
                            </div>
                            <div className={styles.compRow}>
                                <span className={styles.featureLabel}>Check frequency</span>
                                <span className={styles.spVal}>Every 30s–5min</span>
                                <span className={styles.themVal}>Varies</span>
                            </div>
                            {features.map(f => {
                                const themVal = slugFeatures[f.label] !== undefined ? slugFeatures[f.label] : f.getValue()
                                return (
                                    <div key={f.label} className={styles.compRow}>
                                        <span className={styles.featureLabel}>{f.label}</span>
                                        <span className={styles.spVal}><FeatureValue val={f.sp} /></span>
                                        <span className={styles.themVal}><FeatureValue val={themVal} /></span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </section>

                {/* Why switch */}
                <section className={styles.whySection}>
                    <div className="container">
                        <div style={{ maxWidth: 680, margin: '0 auto' }}>
                            <SectionLabel text="Why people switch" color="orange" />
                            <h2 style={{ marginBottom: 28 }}>Why people switch from {competitor.name}</h2>
                            <div className={styles.whyList}>
                                {competitor.whySwitch.map(w => (
                                    <div key={w} className={styles.whyItem}>
                                        <span className={styles.whyArrow}>→</span>
                                        <span>{w}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* CTA */}
                <section className={styles.ctaSection}>
                    <div className="container">
                        <div className={styles.ctaCard}>
                            <h2>Ready to switch?</h2>
                            <p>Start free — no credit card required. 2 sites included forever.</p>
                            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 24 }}>
                                <Link href="/signup" className="btn btn-primary btn-lg">Start Free Trial</Link>
                                <Link href="/pricing" className="btn btn-ghost btn-lg">View Pricing</Link>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
