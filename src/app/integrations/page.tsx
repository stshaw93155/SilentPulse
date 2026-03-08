import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PageHero from '@/components/public/PageHero'
import SectionLabel from '@/components/public/SectionLabel'
import styles from './page.module.css'

const integrations = [
    { name: 'Email', desc: 'Instant alerts to any email address. Customise per site.', status: 'live' as const, color: '#60a5fa' },
    { name: 'Discord', desc: 'Push alerts to any Discord channel via webhook.', status: 'live' as const, color: '#8B5CF6' },
    { name: 'Slack', desc: 'Send downtime alerts directly to your Slack workspace.', status: 'live' as const, color: '#4ade80' },
    { name: 'Telegram', desc: 'Get alerts on Telegram — great for solo founders.', status: 'live' as const, color: '#22d3ee' },
    { name: 'Webhooks', desc: 'POST to any URL. Build completely custom integrations.', status: 'live' as const, color: '#fb923c' },
    { name: 'Browser Push', desc: 'Desktop notifications in Chrome, Firefox, Edge.', status: 'live' as const, color: '#4ade80' },
    { name: 'PagerDuty', desc: 'On-call escalation for enterprise engineering teams.', status: 'coming-soon' as const, color: '#f87171' },
    { name: 'Zapier', desc: 'Connect to 5,000+ apps via Zapier automation.', status: 'coming-soon' as const, color: '#fb923c' },
    { name: 'WhatsApp', desc: 'Alerts via WhatsApp Business API.', status: 'coming-soon' as const, color: '#4ade80' },
]

const webhookPayload = `{
  "event": "site.down",
  "site": "https://yourclient.com",
  "status": 503,
  "downSince": "2026-03-08T14:23:00Z",
  "responseTime": null,
  "region": "ap-south-1",
  "alertId": "alert_xyz123"
}`

export const metadata = {
    title: 'Integrations — Veltra RPS',
    description: 'Connect Veltra RPS to Email, Discord, Slack, Telegram, Webhooks, and more. Works with the tools you already use.',
    openGraph: { title: 'Integrations — Veltra RPS', siteName: 'Veltra RPS' },
}

export default function IntegrationsPage() {
    return (
        <>
            <Header />
            <main>
                <PageHero
                    badge="INTEGRATIONS"
                    title="Works with the tools"
                    titleAccent="you already use."
                    subtitle="Connect Veltra RPS to your existing workflow. Alerts go where your team already is."
                />

                {/* Integration cards */}
                <section className={styles.cardsSection}>
                    <div className="container">
                        <div style={{ textAlign: 'center', marginBottom: 48 }}>
                            <SectionLabel text="All integrations" />
                            <h2>Every alert channel, covered</h2>
                        </div>
                        <div className={styles.cardsGrid}>
                            {integrations.map(int => (
                                <div key={int.name} className={`${styles.intCard} ${int.status === 'coming-soon' ? styles.intCardDim : ''}`}>
                                    <div className={styles.intHeader}>
                                        <div className={styles.intDot} style={{ background: `${int.color}25`, color: int.color }}>
                                            {int.name[0]}
                                        </div>
                                        <div className={int.status === 'live' ? styles.liveBadge : styles.soonBadge}>
                                            {int.status === 'live' ? '● Live' : 'Coming Soon'}
                                        </div>
                                    </div>
                                    <h3 className={styles.intName}>{int.name}</h3>
                                    <p className={styles.intDesc}>{int.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Webhook docs */}
                <section className={styles.webhookSection}>
                    <div className="container">
                        <div style={{ maxWidth: 680, margin: '0 auto' }}>
                            <SectionLabel text="Webhooks" color="orange" />
                            <h2 style={{ marginBottom: 20 }}>Example webhook payload</h2>
                            <pre className={styles.codeBlock}>{webhookPayload}</pre>
                        </div>
                    </div>
                </section>

                {/* Request CTA */}
                <section className={styles.requestSection}>
                    <div className="container">
                        <div className={styles.requestCard}>
                            <h3>Need an integration we don&apos;t have yet?</h3>
                            <p>We build what our users ask for. Suggest an integration and we&apos;ll add it to our roadmap.</p>
                            <a
                                href="mailto:hello@veltraps.com?subject=Integration Request"
                                className="btn btn-primary"
                            >
                                Request an Integration
                            </a>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
