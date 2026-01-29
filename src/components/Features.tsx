import {
    Zap, Link2, Bell, Shield, Clock, BarChart3,
    Globe, FileText, Smartphone, Users, Code, Gauge
} from 'lucide-react'
import styles from './Features.module.css'

const features = [
    {
        icon: Zap,
        title: 'Uptime Monitoring',
        description: 'We check your website every 1-5 minutes from multiple locations. Know instantly when your site goes down.',
        highlight: true,
    },
    {
        icon: Link2,
        title: 'Broken Link Detection',
        description: 'Automatically crawl your site and find broken links that hurt SEO and frustrate visitors.',
        highlight: true,
    },
    {
        icon: Bell,
        title: 'Instant Alerts',
        description: 'Get notified via Email, Slack, or SMS the moment something goes wrong. Never miss an outage.',
        highlight: false,
    },
    {
        icon: Shield,
        title: 'SSL Monitoring',
        description: 'Track certificate expiration and get warnings before your SSL certificate expires.',
        highlight: false,
    },
    {
        icon: Clock,
        title: 'Response Time Tracking',
        description: 'Monitor page load times and identify performance issues before they affect users.',
        highlight: false,
    },
    {
        icon: BarChart3,
        title: 'Beautiful Reports',
        description: 'Generate weekly and monthly reports with uptime stats, response times, and incident history.',
        highlight: false,
    },
    {
        icon: Globe,
        title: 'Public Status Pages',
        description: 'Share a beautiful status page with your customers. Build trust with transparency.',
        highlight: false,
    },
    {
        icon: FileText,
        title: 'Incident History',
        description: 'Complete timeline of all incidents with duration, cause, and resolution details.',
        highlight: false,
    },
    {
        icon: Code,
        title: 'API Access',
        description: 'Integrate monitoring data into your workflows with our developer-friendly REST API.',
        highlight: false,
    },
]

export default function Features() {
    return (
        <section id="features" className={styles.features}>
            <div className={styles.container}>
                <div className={styles.header}>
                    <span className={styles.badge}>Features</span>
                    <h2 className={styles.title}>
                        Everything you need to
                        <span className={styles.titleGradient}> monitor your site</span>
                    </h2>
                    <p className={styles.subtitle}>
                        Powerful features that are simple to use. Set up in under 5 minutes and get peace of mind.
                    </p>
                </div>

                <div className={styles.grid}>
                    {features.map((feature, index) => {
                        const Icon = feature.icon
                        return (
                            <div
                                key={index}
                                className={`${styles.card} ${feature.highlight ? styles.cardHighlight : ''}`}
                            >
                                <div className={`${styles.iconWrapper} ${feature.highlight ? styles.iconHighlight : ''}`}>
                                    <Icon size={24} />
                                </div>
                                <h3 className={styles.cardTitle}>{feature.title}</h3>
                                <p className={styles.cardDescription}>{feature.description}</p>
                            </div>
                        )
                    })}
                </div>
            </div>
        </section>
    )
}
