import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import SectionLabel from '@/components/public/SectionLabel'
import FeatureCard from '@/components/public/FeatureCard'
import styles from './page.module.css'

export const metadata = {
    title: 'Security & Privacy — Veltra RPS',
    description: 'How Veltra RPS protects your data and your clients\' data. TLS 1.3, encrypted databases, GDPR compliance, and zero data selling.',
    openGraph: {
        title: 'Security & Privacy — Veltra RPS',
        description: 'How Veltra RPS protects your data. TLS 1.3, encrypted DBs, GDPR compliant, no data selling.',
        siteName: 'Veltra RPS',
    },
}

export default function SecurityPage() {
    const securityFacts = [
        { icon: '🔒', title: 'Data Encrypted in Transit', description: 'All data between your browser and our servers is encrypted with TLS 1.3. All API calls use HTTPS. No exceptions.', color: '#60a5fa' },
        { icon: '🗄️', title: 'Encrypted at Rest', description: 'Your data is stored in encrypted PostgreSQL databases. Database credentials are never exposed in code or logs.', color: '#8B5CF6' },
        { icon: '🌍', title: 'GDPR Compliant', description: 'We collect only what we need to run the service. You can export or delete your data at any time from your account settings.', color: '#4ade80' },
        { icon: '🔑', title: 'No Password Storage', description: 'We never store plain-text passwords. All passwords are hashed with bcrypt before storage. Even we cannot see your password.', color: '#fb923c' },
        { icon: '👁️', title: 'Zero Data Selling', description: 'We do not sell, share, or rent your data to any third party. Your site URLs, uptime data, and account details are yours only.', color: '#f87171' },
        { icon: '🏢', title: 'Enterprise Infrastructure', description: 'Hosted on enterprise-grade infrastructure. Database on Neon (SOC 2 compliant). Payments via Stripe (PCI-DSS compliant). Emails via Resend.', color: '#22d3ee' },
    ]

    const collected = [
        { what: 'Email address', why: 'Account login and alert notifications' },
        { what: 'Website URLs you add', why: 'To perform monitoring checks on your behalf' },
        { what: 'Uptime check results', why: 'To power your dashboard and incident history' },
        { what: 'Payment info', why: 'Processed by Stripe — we never see your card numbers' },
        { what: 'IP address (login only)', why: 'Fraud prevention only — not stored long-term' },
    ]

    const neverCollected = [
        "Your website's user data, analytics, or visitor information",
        "Passwords or authentication tokens from your monitored sites",
        "Personal information of your clients or their visitors",
    ]

    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge="SECURITY & PRIVACY"
                    title="Your data is"
                    titleAccent="safe with us."
                    subtitle="We take security seriously. Here's exactly how we protect your data and your clients' data."
                />

                {/* Security facts grid */}
                <section className={styles.factsSection}>
                    <div className="container">
                        <div style={{ textAlign: 'center', marginBottom: 48 }}>
                            <SectionLabel text="Security foundations" color="blue" />
                            <h2>How we protect your data</h2>
                        </div>
                        <div className={styles.factsGrid}>
                            {securityFacts.map(f => (
                                <FeatureCard
                                    key={f.title}
                                    icon={<span style={{ fontSize: '1.2rem' }}>{f.icon}</span>}
                                    title={f.title}
                                    description={f.description}
                                    accentColor={f.color}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* Data we collect table */}
                <section className={styles.tableSection}>
                    <div className="container">
                        <div style={{ maxWidth: 720, margin: '0 auto' }}>
                            <SectionLabel text="Full disclosure" />
                            <h2 style={{ marginBottom: 24 }}>What data we collect</h2>
                            <div className={styles.dataTable}>
                                <div className={styles.tableHeader}>
                                    <span>What we collect</span>
                                    <span>Why</span>
                                </div>
                                {collected.map(row => (
                                    <div key={row.what} className={styles.tableRow}>
                                        <span className={styles.tableWhat}>{row.what}</span>
                                        <span className={styles.tableWhy}>{row.why}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* What we never collect */}
                <section className={styles.neverSection}>
                    <div className="container">
                        <div style={{ maxWidth: 720, margin: '0 auto' }}>
                            <SectionLabel text="Our promise" color="red" />
                            <h2 style={{ marginBottom: 24 }}>What we NEVER collect</h2>
                            <div className={styles.neverList}>
                                {neverCollected.map(item => (
                                    <div key={item} className={styles.neverItem}>
                                        <span className={styles.neverX}>✕</span>
                                        <span>{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Contact */}
                <section className={styles.contactSection}>
                    <div className="container">
                        <div className={styles.contactCard}>
                            <div className={styles.contactIcon}>🛡️</div>
                            <h3>Have a security concern?</h3>
                            <p>We take all security reports seriously and respond within 24 hours.</p>
                            <a href="mailto:security@veltraps.com" className="btn btn-primary">
                                Email security@veltraps.com
                            </a>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
