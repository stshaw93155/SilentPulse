import { notFound } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import FeatureCard from '@/components/public/FeatureCard'
import styles from './page.module.css'

const audiences: Record<string, {
    badge: string
    headline: string
    headlineAccent: string
    subtitle: string
    pain: string
    features: { icon: string; title: string; desc: string; color: string }[]
    plan: string
    planPrice: string
    planSites: string
    cta: string
    slug: string
}> = {
    freelancers: {
        badge: 'FOR FREELANCERS',
        headline: 'Prove your maintenance value.',
        headlineAccent: 'Get paid more.',
        subtitle: 'Send clients branded PDF health reports every month. Show them exactly what you\'re monitoring, what you caught, and why your retainer is worth every rupee.',
        pain: 'Clients ask "what do I pay you for?" — now you have a 10-page PDF answer.',
        features: [
            { icon: '📄', title: 'Branded PDF Reports', desc: 'Monthly health reports with your agency name. Clients see your brand, not ours.', color: '#8B5CF6' },
            { icon: '🔔', title: 'Instant Downtime Alerts', desc: 'Know before your client calls you. React in minutes, look like a hero.', color: '#A3FF3F' },
            { icon: '🔗', title: 'Broken Link Scanner', desc: 'Every broken link is an SEO problem. Find and report them before Google does.', color: '#60a5fa' },
            { icon: '🛡️', title: 'SSL Monitoring', desc: 'Never let a client\'s SSL expire. 30-day warning gives you time to fix it silently.', color: '#4ade80' },
        ],
        plan: 'Freelancer',
        planPrice: '₹1,499/mo',
        planSites: '15 sites',
        cta: 'Start monitoring client sites',
        slug: 'freelancers',
    },
    agencies: {
        badge: 'FOR AGENCIES',
        headline: 'Manage every client site.',
        headlineAccent: 'From one dashboard.',
        subtitle: 'White-label reports, team seats, 40 sites, and 1-minute checks. Veltra RPS is built for agencies managing websites at scale.',
        pain: 'You\'re managing 20+ client sites across 4 different tools. Veltra RPS replaces all of them.',
        features: [
            { icon: '🏷️', title: 'White-Label Reports', desc: 'Remove Veltra branding. Your logo, your agency name, your professionalism.', color: '#8B5CF6' },
            { icon: '👥', title: 'Team Seats', desc: 'Add team members. Junior staff monitor, senior staff get alerted.', color: '#A3FF3F' },
            { icon: '🖥️', title: 'DNS Monitoring', desc: 'Catch domain hijacking and failed transfers before your client notices.', color: '#60a5fa' },
            { icon: '🌐', title: 'Regional Health Checks', desc: 'Know if a site is down globally or just in one region. No false alarms.', color: '#4ade80' },
        ],
        plan: 'Agency',
        planPrice: '₹3,499/mo',
        planSites: '40 sites',
        cta: 'Start managing client sites',
        slug: 'agencies',
    },
    ecommerce: {
        badge: 'FOR ECOMMERCE',
        headline: 'Every minute of downtime',
        headlineAccent: 'costs you money.',
        subtitle: 'A ₹10 lakh/month store loses ₹1,388 every hour it\'s down. Veltra RPS catches outages in 30 seconds and alerts you before customers start complaining.',
        pain: 'Your store goes down during a sale. You find out 2 hours later from a customer complaint.',
        features: [
            { icon: '⏱️', title: '30-Second Checks', desc: 'We check your store every 30 seconds. Fastest detection of any monitoring tool.', color: '#f87171' },
            { icon: '📣', title: 'Instant Multi-Channel Alerts', desc: 'Email + Discord + Telegram simultaneously. Someone always sees it immediately.', color: '#fb923c' },
            { icon: '💸', title: 'Revenue Loss Calculator', desc: 'See exactly how much money each outage cost you. Make the case for better hosting.', color: '#A3FF3F' },
            { icon: '🛡️', title: 'SSL + DNS Protection', desc: 'A broken SSL kills checkout conversions instantly. We warn you 30 days early.', color: '#4ade80' },
        ],
        plan: 'Pro Agency',
        planPrice: '₹5,999/mo',
        planSites: '80 sites',
        cta: 'Protect your store revenue',
        slug: 'ecommerce',
    },
    'saas-founders': {
        badge: 'FOR SAAS FOUNDERS',
        headline: 'Know before',
        headlineAccent: 'your users do.',
        subtitle: 'When your SaaS goes down, every minute costs you users, reviews, and MRR. Veltra RPS alerts you in 30 seconds so you\'re fixing it before the Twitter complaints start.',
        pain: 'Your app goes down at 2am. You wake up to 50 support tickets and a Product Hunt comment about reliability.',
        features: [
            { icon: '⚡', title: 'API Access', desc: 'Pull monitoring data into your own dashboards and internal tools.', color: '#8B5CF6' },
            { icon: '⏰', title: 'Performance Score', desc: 'Industry-standard performance metric. Know when slowdowns are affecting users.', color: '#A3FF3F' },
            { icon: '📊', title: 'Response Time Trends', desc: 'See exactly when a bad deploy slowed your API. Correlate deploys with incidents.', color: '#60a5fa' },
            { icon: '📄', title: 'Public Status Page', desc: 'Give users a page to check themselves. Cuts support tickets during incidents by 70%.', color: '#4ade80' },
        ],
        plan: 'Freelancer',
        planPrice: '₹1,499/mo',
        planSites: '15 sites',
        cta: 'Start monitoring your SaaS',
        slug: 'saas-founders',
    },
}

const otherAudiences: { slug: string; label: string }[] = [
    { slug: 'freelancers', label: 'Freelancers' },
    { slug: 'agencies', label: 'Agencies' },
    { slug: 'ecommerce', label: 'Ecommerce' },
    { slug: 'saas-founders', label: 'SaaS Founders' },
]

export async function generateStaticParams() {
    return [
        { audience: 'freelancers' },
        { audience: 'agencies' },
        { audience: 'ecommerce' },
        { audience: 'saas-founders' },
    ]
}

export async function generateMetadata({ params }: { params: Promise<{ audience: string }> }) {
    const { audience } = await params
    const a = audiences[audience]
    if (!a) return {}
    return {
        title: `Veltra RPS ${a.badge} — Revenue Protection & Monitoring`,
        description: `${a.subtitle.slice(0, 150)}`,
        openGraph: {
            title: `Veltra RPS for ${a.plan} — Revenue Protection`,
            siteName: 'Veltra RPS',
        },
    }
}

export default async function UseCaseAudiencePage({ params }: { params: Promise<{ audience: string }> }) {
    const { audience } = await params
    const a = audiences[audience]
    if (!a) notFound()

    const others = otherAudiences.filter(o => o.slug !== audience)

    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge={a.badge}
                    title={a.headline}
                    titleAccent={a.headlineAccent}
                    subtitle={a.subtitle}
                    cta={a.cta}
                    ctaHref="/signup"
                />

                {/* Pain banner */}
                <section className={styles.painSection}>
                    <div className="container">
                        <div className={styles.painBanner}>
                            <span className={styles.painWarn}>⚠</span>
                            <p>{a.pain}</p>
                        </div>
                    </div>
                </section>

                {/* Features grid */}
                <section className={styles.featuresSection}>
                    <div className="container">
                        <div className={styles.featureGrid}>
                            {a.features.map(f => (
                                <FeatureCard
                                    key={f.title}
                                    icon={<span style={{ fontSize: '1.2rem' }}>{f.icon}</span>}
                                    title={f.title}
                                    description={f.desc}
                                    accentColor={f.color}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* Recommended plan */}
                <section className={styles.planSection}>
                    <div className="container">
                        <div className={styles.planCard}>
                            <div className={styles.planLabel}>Recommended Plan</div>
                            <div className={styles.planName}>{a.plan}</div>
                            <div className={styles.planPrice}>{a.planPrice}</div>
                            <div className={styles.planSites}>{a.planSites} included</div>
                            <Link href="/signup" className={`btn btn-primary ${styles.planCta}`}>{a.cta}</Link>
                            <Link href="/pricing" className={styles.planCompare}>See all plans →</Link>
                        </div>
                    </div>
                </section>

                {/* Other audiences */}
                <section className={styles.othersSection}>
                    <div className="container">
                        <p className={styles.othersLabel}>Also relevant for:</p>
                        <div className={styles.otherPills}>
                            {others.map(o => (
                                <Link key={o.slug} href={`/use-cases/${o.slug}`} className={styles.otherPill}>
                                    {o.label}
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
