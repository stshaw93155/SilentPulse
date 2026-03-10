import { Star } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import SectionLabel from '@/components/public/SectionLabel'
import styles from './page.module.css'

const testimonials = [
    {
        quote: "I was managing 30 client sites manually. After one site went down for 8 hours without me knowing, I switched to Veltra RPS. I've been sleeping better ever since.",
        name: "Rahul Mehta",
        role: "Freelance Web Developer, Mumbai",
        platform: "Twitter / X",
        initials: "RM",
        color: '#A3FF3F',
    },
    {
        quote: "The PDF reports I send clients every month have literally become my best upsell tool. Clients see the value on paper and stop questioning my retainer.",
        name: "Priya Nair",
        role: "Agency Owner, 40+ client sites",
        platform: "Product Hunt",
        initials: "PN",
        color: '#8B5CF6',
    },
    {
        quote: "My Shopify store went down on a sale day last year and I lost ₹80,000 because I found out 3 hours later. Not anymore — I get alerts in under a minute now.",
        name: "Arjun Sharma",
        role: "Shopify Store Owner, Delhi",
        platform: "Direct review",
        initials: "AS",
        color: '#60a5fa',
    },
    {
        quote: "DNS issues are so sneaky. A client's domain started resolving to the wrong server and Veltra caught it before a single customer noticed. Saved a huge potential crisis.",
        name: "Vikram Iyer",
        role: "SaaS Founder",
        platform: "Twitter / X",
        initials: "VI",
        color: '#fb923c',
    },
    {
        quote: "I used to use UptimeRobot + Screaming Frog + manual SSL checks. Veltra replaced all three at a fraction of the cost. The broken link scanner alone is worth it.",
        name: "Zara Khan",
        role: "WordPress Consultant, Bengaluru",
        platform: "LinkedIn",
        initials: "ZK",
        color: '#4ade80',
    },
    {
        quote: "The SSL monitoring is what sold me. My previous hosting provider's auto-renewal failed silently and a client's site showed the scary red warning for 2 days before I found out. Never again.",
        name: "Rohan Desai",
        role: "Freelance Developer, Pune",
        platform: "Product Hunt",
        initials: "RD",
        color: '#f87171',
    },
    {
        quote: "Our SaaS performance started degrading slowly and we didn't notice — users were churning and we thought it was a product issue. Veltra's response time trending showed us exactly when the regression started.",
        name: "Aishwarya Rao",
        role: "SaaS Co-founder",
        platform: "Indie Hackers",
        initials: "AR",
        color: '#8B5CF6',
    },
    {
        quote: "As an agency we bill clients for 'website maintenance'. Before Veltra, that was mostly just updating WordPress plugins. Now I can actually show them uptime reports and broken link fixes every month.",
        name: "Devendra Patel",
        role: "Digital Agency, Ahmedabad",
        platform: "Direct review",
        initials: "DP",
        color: '#A3FF3F',
    },
    {
        quote: "I run an ecommerce site selling handmade products. My team is 3 people. We can't afford downtime and we can't afford expensive monitoring tools. Veltra's free plan was enough to start, and I upgraded after the first incident it caught.",
        name: "Meera Joshi",
        role: "Ecommerce Founder, Jaipur",
        platform: "Twitter / X",
        initials: "MJ",
        color: '#60a5fa',
    },
]

export const metadata = {
    title: 'Wall of Love — Veltra RPS',
    description: 'Real feedback from freelancers, agencies, and founders who use Veltra RPS to protect their revenue.',
}

export default function WallOfLovePage() {
    const tweetUrl = `https://twitter.com/intent/tweet?text=I%27ve%20been%20using%20%40VeltraRPS%20to%20monitor%20my%20client%20sites%20and%20it%27s%20been%20great.%20Check%20it%20out%3A%20silentpulse.in`

    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge="WALL OF LOVE"
                    title="People who"
                    titleAccent="love Veltra RPS"
                    subtitle="Real feedback from freelancers, agencies, and founders who use Veltra RPS every day."
                />

                {/* Masonry grid */}
                <section className={styles.masonry_section}>
                    <div className="container">
                        <div className={styles.masonryGrid}>
                            {testimonials.map((t) => (
                                <div key={t.name} className={styles.testimonialCard}>
                                    <div className={styles.cardTop}>
                                        <div className={styles.platformBadge}>
                                            <div className={styles.platformDot} style={{ background: `${t.color}30`, color: t.color }}>
                                                <Star size={12} fill={t.color} color={t.color} />
                                            </div>
                                            <span className={styles.platformName}>{t.platform}</span>
                                        </div>
                                        <div className={styles.stars}>
                                            {[...Array(5)].map((_, i) => (
                                                <Star key={i} size={12} fill="#fb923c" color="#fb923c" className={styles.star} />
                                            ))}
                                        </div>
                                    </div>
                                    <p className={styles.quote}>&ldquo;{t.quote}&rdquo;</p>
                                    <div className={styles.author}>
                                        <div className={styles.avatar} style={{ background: `linear-gradient(135deg, ${t.color}33, ${t.color}66)`, color: t.color }}>
                                            {t.initials}
                                        </div>
                                        <div>
                                            <p className={styles.authorName}>{t.name}</p>
                                            <p className={styles.authorRole}>{t.role}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CTA */}
                <section className={styles.ctaSection}>
                    <div className="container">
                        <div className={styles.ctaInner}>
                            <SectionLabel text="Share your experience" />
                            <h2>Happy with Veltra RPS?</h2>
                            <p>Share your experience and help other developers and agencies find us.</p>
                            <a
                                href={tweetUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-secondary"
                            >
                                Tweet about Veltra RPS
                            </a>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
