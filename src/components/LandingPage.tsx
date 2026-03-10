'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion, useInView, AnimatePresence } from 'motion/react'
import {
    ShieldCheck, Zap, Link2, Bell, Globe, BarChart3,
    ArrowRight, Check, ChevronDown, Activity, Lock,
    TrendingDown, Star, Menu, X
} from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import styles from './landing.module.css'

// ─── Animated counter ─────────────────────────────────────────────
function Counter({ to, prefix = '', suffix = '' }: { to: number; prefix?: string; suffix?: string }) {
    const [val, setVal] = useState(0)
    const ref = useRef<HTMLSpanElement>(null)
    const inView = useInView(ref, { once: true })
    useEffect(() => {
        if (!inView) return
        let start = 0
        const step = to / 50
        const t = setInterval(() => {
            start += step
            if (start >= to) { setVal(to); clearInterval(t) }
            else setVal(Math.floor(start))
        }, 24)
        return () => clearInterval(t)
    }, [inView, to])
    return <span ref={ref}>{prefix}{val.toLocaleString('en-IN')}{suffix}</span>
}

// ─── Dashboard mockup widget ──────────────────────────────────────
function DashboardMockup() {
    const [tick, setTick] = useState(0)
    useEffect(() => {
        const t = setInterval(() => setTick(v => v + 1), 3000)
        return () => clearInterval(t)
    }, [])

    const sites = [
        { name: 'mystore.com', status: 'up', uptime: '99.99%', rt: '182ms', color: '#A3FF3F' },
        { name: 'clientsite.in', status: 'up', uptime: '99.97%', rt: '241ms', color: '#A3FF3F' },
        { name: 'agency.io', status: tick % 6 === 3 ? 'down' : 'up', uptime: '98.2%', rt: tick % 6 === 3 ? '—' : '317ms', color: tick % 6 === 3 ? '#f87171' : '#A3FF3F' },
        { name: 'ecomm.shop', status: 'up', uptime: '100%', rt: '156ms', color: '#A3FF3F' },
        { name: 'saas-app.co', status: 'degraded', uptime: '99.4%', rt: '892ms', color: '#fb923c' },
    ]

    return (
        <div className={styles.mockup}>
            {/* Header bar */}
            <div className={styles.mockupBar}>
                <div className={styles.mockupDots}>
                    <span style={{ background: '#f87171' }} />
                    <span style={{ background: '#fb923c' }} />
                    <span style={{ background: '#A3FF3F' }} />
                </div>
                <div className={styles.mockupUrl}>veltraps.com/dashboard</div>
                <div className={styles.mockupLive}><span className={styles.liveDot} /> Live</div>
            </div>

            {/* Dashboard body */}
            <div className={styles.mockupBody}>
                {/* Left sidebar */}
                <div className={styles.mockupSidebar}>
                    <div className={styles.sidebarLogo}><ShieldCheck size={14} /> Veltra</div>
                    {['Overview', 'Uptime', 'Broken Links', 'SSL', 'DNS', 'Reports'].map((item, i) => (
                        <div key={item} className={`${styles.sidebarItem} ${i === 0 ? styles.sidebarActive : ''}`}>{item}</div>
                    ))}
                </div>

                {/* Main content */}
                <div className={styles.mockupMain}>
                    {/* Stats row */}
                    <div className={styles.mockupStats}>
                        {[
                            { label: 'Sites Protected', val: '5', color: '#A3FF3F' },
                            { label: 'Avg Uptime', val: '99.7%', color: '#A3FF3F' },
                            { label: 'Alerts Today', val: tick % 6 === 3 ? '1' : '0', color: tick % 6 === 3 ? '#f87171' : '#A3FF3F' },
                            { label: 'Revenue Saved', val: '₹2.4L', color: '#A3FF3F' },
                        ].map(s => (
                            <div key={s.label} className={styles.mockupStat}>
                                <div className={styles.mockupStatVal} style={{ color: s.color }}>{s.val}</div>
                                <div className={styles.mockupStatLabel}>{s.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Site list */}
                    <div className={styles.mockupCard}>
                        <div className={styles.mockupCardTitle}>Monitored Sites</div>
                        {sites.map(site => (
                            <div key={site.name} className={styles.mockupSiteRow}>
                                <div className={styles.mockupSiteDot} style={{ background: site.color }} />
                                <span className={styles.mockupSiteName}>{site.name}</span>
                                <span className={styles.mockupSiteUptime}>{site.uptime}</span>
                                <span className={styles.mockupSiteRt}>{site.rt}</span>
                                <span className={styles.mockupSiteStatus} style={{ color: site.color }}>
                                    {site.status === 'up' ? '↑ UP' : site.status === 'down' ? '↓ DOWN' : '~ SLOW'}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Alert toast */}
                    <AnimatePresence>
                        {tick % 6 === 3 && (
                            <motion.div
                                className={styles.alertToast}
                                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                            >
                                <Bell size={12} color="#f87171" />
                                <span><strong>agency.io is down</strong> — Alert sent via Email + Discord</span>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    )
}

// ─── FAQ Item ─────────────────────────────────────────────────────
function FaqItem({ q, a }: { q: string; a: string }) {
    const [open, setOpen] = useState(false)
    return (
        <div className={styles.faqItem}>
            <button className={styles.faqQ} onClick={() => setOpen(!open)}>
                <span>{q}</span>
                <ChevronDown size={18} className={`${styles.faqIcon} ${open ? styles.faqIconOpen : ''}`} />
            </button>
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        style={{ overflow: 'hidden' }}
                    >
                        <p className={styles.faqA}>{a}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

// ─── Main Page ────────────────────────────────────────────────────
export default function LandingPage() {
    const [billingAnnual, setBillingAnnual] = useState(true)

    const features = [
        { icon: Zap, title: 'Uptime in 30 seconds', desc: 'We ping your site every 30 seconds from 4 global regions. Know before your customers do.', color: '#A3FF3F', wide: true },
        { icon: Link2, title: 'Broken Link Scanner', desc: 'Every broken link kills your SEO silently. Our crawler finds every dead link before Google does.', color: '#8B5CF6', wide: false },
        { icon: Lock, title: 'SSL & DNS Guard', desc: '30-day SSL expiry warning. DNS hijacking detection. Zero trust-loss incidents.', color: '#60a5fa', wide: false },
        { icon: BarChart3, title: 'PDF Revenue Reports', desc: 'Monthly client reports with your agency brand. Uptime %, incidents, revenue impact. Justify your retainer.', color: '#fb923c', wide: false },
        { icon: Bell, title: 'Multi-channel Alerts', desc: 'Email · Discord · Slack · Telegram · Webhooks. Alerts go where your team already is.', color: '#4ade80', wide: false },
        { icon: Globe, title: 'Public Status Page', desc: 'Cuts support tickets by 70% during incidents. Clients check it before calling you.', color: '#22d3ee', wide: false },
    ]

    const plans = [
        {
            name: 'Starter', price: billingAnnual ? 666 : 799, period: 'mo',
            sites: 5, checks: '5 min', highlight: false,
            perks: ['5 websites', '5-min checks', 'Email alerts', 'SSL monitoring', 'DNS monitoring', 'Uptime history (7 days)'],
        },
        {
            name: 'Freelancer', price: billingAnnual ? 1249 : 1499, period: 'mo',
            sites: 15, checks: '2 min', highlight: true,
            perks: ['15 websites', '2-min checks', 'Broken link scanner', 'PDF reports', 'Discord + Slack alerts', 'Public status page', '30-day history'],
        },
        {
            name: 'Agency', price: billingAnnual ? 2916 : 3499, period: 'mo',
            sites: 40, checks: '1 min', highlight: false,
            perks: ['40 websites', '1-min checks', 'White-label PDF reports', 'Team seats', 'Priority support', 'Regional health checks', '90-day history'],
        },
    ]

    const testimonials = [
        { text: 'The PDF reports I send clients every month have literally become my best upsell tool. Clients see the value on paper.', name: 'Priya N.', role: 'Agency Owner, 40+ client sites', init: 'PN', color: '#8B5CF6' },
        { text: 'My Shopify store went down on a sale day and I lost ₹80,000. Never again — I now get alerts in under a minute.', name: 'Arjun S.', role: 'Shopify Store Owner, Delhi', init: 'AS', color: '#60a5fa' },
        { text: 'DNS issues are so sneaky. Veltra caught a domain resolving to the wrong server before a single customer noticed.', name: 'Vikram I.', role: 'SaaS Founder', init: 'VI', color: '#fb923c' },
    ]

    const faqs = [
        { q: 'How quickly does Veltra detect downtime?', a: 'We check every 30 seconds on the Pro plans and every 5 minutes on Starter. The moment your site fails a check, we send alerts via all configured channels simultaneously.' },
        { q: 'Can I white-label the PDF reports with my agency name?', a: 'Yes — on the Agency plan and above, PDF reports show your agency logo and name. Clients see your brand, not ours.' },
        { q: 'Do you have a free plan?', a: 'Yes — the Free plan covers 2 websites with 10-minute checks and email alerts. No credit card required.' },
        { q: 'What alert channels do you support?', a: 'Email, Discord, Slack, Telegram, Webhooks, and Browser Push are available. PagerDuty and WhatsApp are coming soon.' },
        { q: 'Can I cancel anytime?', a: 'Yes. No contracts, no lock-in. Cancel from your account settings and your plan drops to Free at the end of the billing period.' },
    ]

    return (
        <>
            <Header />
            <main className={styles.page}>

                {/* ── HERO ─────────────────────────────────────── */}
                <section className={styles.hero}>
                    <div className={styles.heroBg} />
                    <div className={styles.heroOrb1} />
                    <div className={styles.heroOrb2} />

                    <div className={styles.heroInner}>
                        <motion.div
                            className={styles.heroBadge}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            <span className={styles.heroBadgeDot} />
                            Active on 2,000+ websites right now
                        </motion.div>

                        <motion.h1
                            className={styles.heroH1}
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.1 }}
                        >
                            Stop losing revenue to<br />
                            <span className={styles.heroAccent}>silent website threats</span>
                        </motion.h1>

                        <motion.p
                            className={styles.heroSub}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                        >
                            Veltra RPS monitors uptime, SSL, DNS, broken links, and performance 24/7 —
                            alerting you in 30 seconds so downtime never becomes revenue loss.
                        </motion.p>

                        <motion.div
                            className={styles.heroCtas}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.3 }}
                        >
                            <Link href="/signup" className={`btn btn-primary btn-lg ${styles.heroCtaPrimary}`}>
                                Start Protecting Free <ArrowRight size={18} />
                            </Link>
                            <Link href="/report-sample" className={`btn btn-ghost btn-lg ${styles.heroCtaSecondary}`}>
                                See sample report
                            </Link>
                        </motion.div>

                        <motion.div
                            className={styles.heroProof}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                        >
                            <div className={styles.heroAvatars}>
                                {['RM', 'PN', 'AS', 'VK', 'ZK'].map((init, i) => (
                                    <div key={i} className={styles.heroAvatar} style={{
                                        background: ['#A3FF3F22', '#8B5CF622', '#60a5fa22', '#fb923c22', '#4ade8022'][i],
                                        color: ['#A3FF3F', '#8B5CF6', '#60a5fa', '#fb923c', '#4ade80'][i],
                                        marginLeft: i > 0 ? -10 : 0,
                                    }}>
                                        {init}
                                    </div>
                                ))}
                            </div>
                            <div className={styles.heroProofText}>
                                <div className={styles.heroStars}>{[...Array(5)].map((_, i) => <Star key={i} size={12} fill="#fb923c" color="#fb923c" />)}</div>
                                <span>Trusted by <strong>2,000+</strong> freelancers & agencies</span>
                            </div>
                        </motion.div>
                    </div>

                    {/* Dashboard mockup */}
                    <motion.div
                        className={styles.heroMockupWrap}
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.4, type: 'spring', stiffness: 100 }}
                    >
                        <DashboardMockup />
                    </motion.div>
                </section>

                {/* ── SOCIAL PROOF STRIP ───────────────────────── */}
                <section className={styles.proofStrip}>
                    <div className="container">
                        <p className={styles.proofLabel}>Trusted by teams at</p>
                        <div className={styles.proofLogos}>
                            {['Freelancers', 'Digital Agencies', 'Shopify Stores', 'SaaS Founders', 'WordPress Consultants', 'Ecommerce Brands'].map(l => (
                                <div key={l} className={styles.proofLogo}>{l}</div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── STATS ────────────────────────────────────── */}
                <section className={styles.stats}>
                    <div className="container">
                        <div className={styles.statsGrid}>
                            {[
                                { label: 'Websites Protected', to: 2000, suffix: '+' },
                                { label: 'Revenue Protected', prefix: '₹', to: 5, suffix: 'Cr+' },
                                { label: 'Uptime Checks Daily', to: 500000, suffix: '+' },
                                { label: 'Broken Links Found', to: 12000, suffix: '+' },
                            ].map(s => (
                                <div key={s.label} className={styles.statItem}>
                                    <div className={styles.statNum}>
                                        <Counter to={s.to} prefix={s.prefix} suffix={s.suffix} />
                                    </div>
                                    <div className={styles.statLabel}>{s.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── HOW IT WORKS ─────────────────────────────── */}
                <section className={styles.howSection}>
                    <div className="container">
                        <div className={styles.sectionHead}>
                            <p className={styles.sectionLabel}>HOW IT WORKS</p>
                            <h2 className={styles.sectionTitle}>Up and running<br /><span className={styles.accent}>in 2 minutes</span></h2>
                            <p className={styles.sectionSub}>No agents to install. No complex setup. Just add your URL and we start watching immediately.</p>
                        </div>
                        <div className={styles.howSteps}>
                            {[
                                { num: '01', title: 'Add your websites', desc: 'Paste any URL. We start monitoring immediately — no DNS changes, no code, no installs.', icon: Globe },
                                { num: '02', title: 'Configure alerts', desc: 'Connect Email, Discord, Slack, or Telegram. Alerts reach you wherever your team already is.', icon: Bell },
                                { num: '03', title: 'Protect your revenue', desc: 'Get instant alerts when threats hit. Fix issues before customers notice. Sleep better.', icon: ShieldCheck },
                            ].map((step, i) => (
                                <motion.div
                                    key={step.num}
                                    className={styles.howStep}
                                    initial={{ opacity: 0, y: 30 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: i * 0.12, duration: 0.5 }}
                                >
                                    <div className={styles.howStepNum}>{step.num}</div>
                                    <div className={styles.howStepIcon}>
                                        <step.icon size={22} />
                                    </div>
                                    <h3 className={styles.howStepTitle}>{step.title}</h3>
                                    <p className={styles.howStepDesc}>{step.desc}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── FEATURES BENTO ───────────────────────────── */}
                <section className={styles.featuresSection}>
                    <div className="container">
                        <div className={styles.sectionHead}>
                            <p className={styles.sectionLabel}>FEATURES</p>
                            <h2 className={styles.sectionTitle}>Every threat. <span className={styles.accent}>Blocked.</span></h2>
                            <p className={styles.sectionSub}>Six tools in one dashboard. Everything your websites need to stay healthy and generating revenue.</p>
                        </div>
                        <div className={styles.bento}>
                            {features.map((f, i) => (
                                <motion.div
                                    key={f.title}
                                    className={`${styles.bentoCard} ${f.wide ? styles.bentoWide : ''}`}
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: i * 0.08, duration: 0.5 }}
                                    whileHover={{ y: -4, transition: { duration: 0.2 } }}
                                >
                                    <div className={styles.bentoTop} style={{ background: f.color }} />
                                    <div className={styles.bentoIcon} style={{ background: `${f.color}18`, color: f.color }}>
                                        <f.icon size={20} />
                                    </div>
                                    <h3 className={styles.bentoTitle}>{f.title}</h3>
                                    <p className={styles.bentoDesc}>{f.desc}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── REVENUE IMPACT ───────────────────────────── */}
                <section className={styles.impactSection}>
                    <div className="container">
                        <div className={styles.impactGrid}>
                            <div className={styles.impactLeft}>
                                <p className={styles.sectionLabel}>THE COST OF DOING NOTHING</p>
                                <h2 className={styles.impactTitle}>Every minute offline<br /><span className={styles.accent}>costs you money</span></h2>
                                <p className={styles.impactSub}>A ₹10 lakh/month ecommerce store loses ₹1,388 every hour it&apos;s down. A slow page costs you 7% of conversions per extra second. Broken links tank your SEO — silently.</p>
                                <div className={styles.impactStats}>
                                    {[
                                        { val: '₹4,200/hr', label: 'average revenue lost per hour of downtime' },
                                        { val: '7%', label: 'conversion drop per extra second of slowness' },
                                        { val: '88%', label: 'of visitors never return after a bad experience' },
                                    ].map(s => (
                                        <div key={s.label} className={styles.impactStat}>
                                            <div className={styles.impactStatVal}>{s.val}</div>
                                            <div className={styles.impactStatLabel}>{s.label}</div>
                                        </div>
                                    ))}
                                </div>
                                <Link href="/downtime-cost-calculator" className="btn btn-primary">
                                    Calculate your downtime cost →
                                </Link>
                            </div>
                            <div className={styles.impactRight}>
                                {/* Alert feed */}
                                <div className={styles.alertFeed}>
                                    <div className={styles.alertFeedTitle}><span className={styles.liveDot} /> Live Revenue Protection</div>
                                    {[
                                        { Icon: TrendingDown, label: 'store.example.com', issue: 'Site Down', loss: '₹4,200/hr', color: '#f87171', time: '0m ago' },
                                        { Icon: Zap, label: 'shop.agency.io', issue: 'SSL expires in 3 days', loss: 'Trust at risk', color: '#fb923c', time: '4m ago' },
                                        { Icon: Link2, label: 'blog.mybiz.com', issue: '23 Broken Links', loss: 'SEO impact', color: '#fb923c', time: '12m ago' },
                                        { Icon: Check, label: 'landing.brand.in', issue: 'Back online', loss: '₹840 saved', color: '#A3FF3F', time: '18m ago' },
                                        { Icon: Activity, label: 'checkout.client.co', issue: 'Slow: 4.2s', loss: '−7% conversions', color: '#fb923c', time: '31m ago' },
                                    ].map((a, i) => (
                                        <motion.div
                                            key={i}
                                            className={styles.alertItem}
                                            initial={{ opacity: 0, x: 20 }}
                                            whileInView={{ opacity: 1, x: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ delay: i * 0.1 }}
                                        >
                                            <div className={styles.alertDot} style={{ background: a.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <a.Icon size={10} color="#000" />
                                            </div>
                                            <div className={styles.alertContent}>
                                                <div className={styles.alertSite}>{a.label}</div>
                                                <div className={styles.alertIssue}>{a.issue}</div>
                                            </div>
                                            <div className={styles.alertRight}>
                                                <div className={styles.alertLoss} style={{ color: a.color }}>{a.loss}</div>
                                                <div className={styles.alertTime}>{a.time}</div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── TESTIMONIALS ─────────────────────────────── */}
                <section className={styles.testimonialsSection}>
                    <div className="container">
                        <div className={styles.sectionHead}>
                            <p className={styles.sectionLabel}>WALL OF LOVE</p>
                            <h2 className={styles.sectionTitle}>People who <span className={styles.accent}>trust Veltra</span></h2>
                        </div>
                        <div className={styles.testimonialsGrid}>
                            {testimonials.map((t, i) => (
                                <motion.div
                                    key={t.name}
                                    className={styles.testimonialCard}
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: i * 0.1 }}
                                >
                                    <div className={styles.testimonialStars}>
                                        {[...Array(5)].map((_, j) => <Star key={j} size={13} fill="#fb923c" color="#fb923c" />)}
                                    </div>
                                    <p className={styles.testimonialText}>&ldquo;{t.text}&rdquo;</p>
                                    <div className={styles.testimonialAuthor}>
                                        <div className={styles.testimonialAvatar} style={{ background: `${t.color}22`, color: t.color }}>{t.init}</div>
                                        <div>
                                            <div className={styles.testimonialName}>{t.name}</div>
                                            <div className={styles.testimonialRole}>{t.role}</div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                        <div style={{ textAlign: 'center', marginTop: 32 }}>
                            <Link href="/wall-of-love" className="btn btn-ghost">
                                Read all reviews →
                            </Link>
                        </div>
                    </div>
                </section>

                {/* ── PRICING ──────────────────────────────────── */}
                <section className={styles.pricingSection} id="pricing">
                    <div className="container">
                        <div className={styles.sectionHead}>
                            <p className={styles.sectionLabel}>PRICING</p>
                            <h2 className={styles.sectionTitle}>Pick your <span className={styles.accent}>protection level</span></h2>
                            <p className={styles.sectionSub}>Start free. Upgrade when you need more sites or faster checks.</p>
                        </div>

                        <div className={styles.billingToggle}>
                            <button
                                className={`${styles.billingBtn} ${!billingAnnual ? styles.billingActive : ''}`}
                                onClick={() => setBillingAnnual(false)}
                            >Monthly</button>
                            <button
                                className={`${styles.billingBtn} ${billingAnnual ? styles.billingActive : ''}`}
                                onClick={() => setBillingAnnual(true)}
                            >Annual <span className={styles.saveBadge}>Save 17%</span></button>
                        </div>

                        <div className={styles.pricingGrid}>
                            {plans.map((plan, i) => (
                                <motion.div
                                    key={plan.name}
                                    className={`${styles.planCard} ${plan.highlight ? styles.planHighlight : ''}`}
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: i * 0.1 }}
                                >
                                    {plan.highlight && <div className={styles.popularBadge}>Most Popular</div>}
                                    <div className={styles.planName}>{plan.name}</div>
                                    <div className={styles.planPrice}>
                                        ₹<span className={styles.planPriceNum}>{plan.price.toLocaleString('en-IN')}</span>
                                        <span className={styles.planPricePer}>/mo</span>
                                    </div>
                                    {billingAnnual && <div className={styles.planBilled}>billed annually</div>}
                                    <div className={styles.planMeta}>{plan.sites} websites · {plan.checks} checks</div>
                                    <Link href="/signup" className={`btn ${plan.highlight ? 'btn-primary' : 'btn-secondary'} ${styles.planCta}`}>
                                        Get started
                                    </Link>
                                    <div className={styles.planPerks}>
                                        {plan.perks.map(p => (
                                            <div key={p} className={styles.planPerk}>
                                                <Check size={14} className={styles.planCheck} /> {p}
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        <p className={styles.pricingNote}>
                            Free plan available — 2 sites, 10-min checks, forever free.
                            <Link href="/pricing" className={styles.pricingMore}> See all plans →</Link>
                        </p>
                    </div>
                </section>

                {/* ── FAQ ──────────────────────────────────────── */}
                <section className={styles.faqSection} id="faq">
                    <div className="container">
                        <div className={styles.sectionHead}>
                            <p className={styles.sectionLabel}>FAQ</p>
                            <h2 className={styles.sectionTitle}>Common <span className={styles.accent}>questions</span></h2>
                        </div>
                        <div className={styles.faqList}>
                            {faqs.map(f => <FaqItem key={f.q} q={f.q} a={f.a} />)}
                        </div>
                    </div>
                </section>

                {/* ── FINAL CTA ────────────────────────────────── */}
                <section className={styles.finalCta}>
                    <div className={styles.finalCtaGlow} />
                    <div className="container">
                        <motion.div
                            className={styles.finalCtaInner}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                        >
                            <div className={styles.finalCtaIcon}><ShieldCheck size={32} /></div>
                            <h2 className={styles.finalCtaTitle}>Your revenue is unprotected right now.</h2>
                            <p className={styles.finalCtaSub}>Every minute you wait is a minute a site could go down unnoticed. Start monitoring free in 2 minutes.</p>
                            <div className={styles.finalCtaBtns}>
                                <Link href="/signup" className="btn btn-primary btn-lg">
                                    Start Protecting Free <ArrowRight size={18} />
                                </Link>
                                <Link href="/downtime-cost-calculator" className="btn btn-ghost btn-lg">
                                    Calculate my risk
                                </Link>
                            </div>
                            <p className={styles.finalCtaNote}>No credit card · Free plan forever · Setup in 2 minutes</p>
                        </motion.div>
                    </div>
                </section>

            </main>
            <Footer />
        </>
    )
}
