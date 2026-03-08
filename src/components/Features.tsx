'use client'

import {
    DollarSign, Link2, Bell, ShieldCheck, Zap, BarChart3,
    Globe, TrendingDown, Activity
} from 'lucide-react'
import { motion } from 'motion/react'
import { CardContainer, CardBody, CardItem } from '@/components/ui/3d-card'
import styles from './Features.module.css'

const features = [
    {
        icon: Zap,
        title: 'Uptime Protection',
        description: 'We check your site every 30 seconds from multiple locations. The average business loses ₹4,200 every hour they\'re down — we catch it in seconds, not hours.',
        highlight: true,
        impact: '₹4,200/hr saved',
    },
    {
        icon: Link2,
        title: 'Broken Link Shield',
        description: 'Every broken link on your site silently kills conversions and tanks your Google ranking. Our crawler finds every dead link before your customers do.',
        highlight: true,
        impact: 'SEO revenue protected',
    },
    {
        icon: Bell,
        title: 'Instant Revenue Alerts',
        description: 'The moment a threat is detected, you\'re alerted via email or Discord. Every minute without an alert is a minute of protected revenue.',
        highlight: false,
        impact: 'Sub-60s notification',
    },
    {
        icon: ShieldCheck,
        title: 'SSL & DNS Guard',
        description: 'An expired SSL certificate or broken DNS instantly makes your site untrusted. We monitor both and warn you 30 days before expiry — before customers see the warning.',
        highlight: false,
        impact: 'Zero trust-loss incidents',
    },
    {
        icon: Activity,
        title: 'Speed Revenue Monitor',
        description: 'Every extra second of load time cuts your conversion rate by 7%. We track response times continuously and alert you the moment your site slows down.',
        highlight: false,
        impact: '+7% conversion per 1s faster',
    },
    {
        icon: BarChart3,
        title: 'Revenue Impact Reports',
        description: 'Monthly PDF reports that show uptime %, incidents, downtime duration, and estimated revenue impact. Turn monitoring into ROI you can measure.',
        highlight: false,
        impact: 'Show real ₹ value',
    },
    {
        icon: Globe,
        title: 'Trust Status Pages',
        description: 'A public status page your clients can check. Transparent communication during incidents means 63% lower churn when something goes wrong.',
        highlight: false,
        impact: '63% lower churn',
    },
    {
        icon: TrendingDown,
        title: 'Incident Timeline',
        description: 'Every incident logged with start time, duration, cause, and resolution. Know exactly how much revenue each incident cost and how it was fixed.',
        highlight: false,
        impact: 'Full audit trail',
    },
    {
        icon: DollarSign,
        title: 'ROI Dashboard',
        description: 'See in real numbers how much revenue Veltra RPS has protected since you joined. Justify the subscription in your first week.',
        highlight: false,
        impact: 'Measurable ROI',
    },
]

export default function Features() {
    return (
        <section id="features" className={styles.features}>
            <div className={styles.container}>
                <motion.div
                    className={styles.header}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 0.5 }}
                >
                    <span className={styles.badge}>Revenue Protection Layer</span>
                    <h2 className={styles.title}>
                        9 shields protecting
                        <span className={styles.titleGradient}> your revenue 24/7</span>
                    </h2>
                    <p className={styles.subtitle}>
                        Each feature is designed with one goal: stop revenue from leaking out of your business through website failures.
                    </p>
                </motion.div>

                <div className={styles.grid}>
                    {features.map((feature, index) => {
                        const Icon = feature.icon
                        return (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 28 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-60px' }}
                                transition={{ duration: 0.45, delay: index * 0.06, ease: 'easeOut' }}
                            >
                                <CardContainer
                                    className={`${styles.card} ${feature.highlight ? styles.cardHighlight : ''}`}
                                >
                                    <CardBody>
                                        <CardItem translateZ={60}>
                                            <div className={`${styles.iconWrapper} ${feature.highlight ? styles.iconHighlight : ''}`}>
                                                <Icon size={24} />
                                            </div>
                                        </CardItem>
                                        <CardItem translateZ={40}>
                                            <h3 className={styles.cardTitle}>{feature.title}</h3>
                                        </CardItem>
                                        <CardItem translateZ={20}>
                                            <p className={styles.cardDescription}>{feature.description}</p>
                                        </CardItem>
                                        <CardItem translateZ={30}>
                                            <div style={{
                                                marginTop: '10px',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                background: 'rgba(34,197,94,0.1)',
                                                color: '#16a34a',
                                                fontSize: '11.5px',
                                                fontWeight: 700,
                                                padding: '3px 10px',
                                                borderRadius: '100px',
                                                border: '1px solid rgba(34,197,94,0.2)',
                                            }}>
                                                <ShieldCheck size={11} />
                                                {feature.impact}
                                            </div>
                                        </CardItem>
                                    </CardBody>
                                </CardContainer>
                            </motion.div>
                        )
                    })}
                </div>
            </div>
        </section>
    )
}
