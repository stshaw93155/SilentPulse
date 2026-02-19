'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import styles from './FAQ.module.css'

const faqs = [
    {
        question: 'How often do you check my website?',
        answer: 'Check frequency depends on your plan. Free users get checks every 30 minutes, Starter every 5 minutes, and Pro/Agency every 1 minute. All checks are performed from multiple global locations for accuracy.',
    },
    {
        question: 'How do broken link checks work?',
        answer: 'Our crawler visits your website and follows all links (internal and external) up to 3 levels deep. We check each link for errors like 404, timeouts, and SSL issues. Free users get weekly scans, Starter gets daily, and Pro/Agency get continuous monitoring.',
    },
    {
        question: 'What notification channels do you support?',
        answer: 'We support Email (all plans), Slack (Starter+), and SMS (Pro+). We also offer Discord and custom webhook integrations for Pro and Agency plans. You can set up multiple notification channels per website.',
    },
    {
        question: 'Can I monitor sites that require authentication?',
        answer: 'Currently we monitor publicly accessible pages. Support for authenticated monitoring (login-required pages) is on our roadmap for Q2 2026.',
    },
    {
        question: 'What\'s included in the free plan?',
        answer: 'The free plan includes 1 website, 30-minute check intervals, email alerts, 7-day data retention, and weekly broken link checks. It\'s perfect for personal sites or testing the service.',
    },
    {
        question: 'Do you offer refunds?',
        answer: 'Yes! We offer a 14-day money-back guarantee on all paid plans. If you\'re not satisfied, contact us within 14 days for a full refund, no questions asked.',
    },
    {
        question: 'Can I upgrade or downgrade my plan?',
        answer: 'Absolutely! You can change your plan at any time. When upgrading, you\'ll be charged the prorated difference. When downgrading, the change takes effect at your next billing cycle.',
    },
    {
        question: 'What happens when my site goes down?',
        answer: 'When we detect your site is down, we immediately perform 3 retry checks to confirm. If all checks fail, we mark it as an incident and send alerts via your configured channels. We\'ll also notify you when your site recovers.',
    },
]

export default function FAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(0)

    return (
        <section id="faq" className={styles.faq}>
            <div className={styles.container}>
                <motion.div
                    className={styles.header}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 0.5 }}
                >
                    <span className={styles.badge}>FAQ</span>
                    <h2 className={styles.title}>
                        Frequently asked
                        <span className={styles.titleGradient}> questions</span>
                    </h2>
                    <p className={styles.subtitle}>
                        Everything you need to know about SilentPulse. Can&apos;t find what you&apos;re looking for?
                        <a href="mailto:support@SilentPulse.com" className={styles.contactLink}> Contact us</a>
                    </p>
                </motion.div>

                <div className={styles.list}>
                    {faqs.map((faq, index) => (
                        <motion.div
                            key={index}
                            className={`${styles.item} ${openIndex === index ? styles.itemOpen : ''}`}
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: '-40px' }}
                            transition={{ duration: 0.35, delay: index * 0.04 }}
                        >
                            <button
                                className={styles.question}
                                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                                aria-expanded={openIndex === index}
                            >
                                <span>{faq.question}</span>
                                <motion.span
                                    animate={{ rotate: openIndex === index ? 180 : 0 }}
                                    transition={{ duration: 0.25 }}
                                    style={{ display: 'inline-flex' }}
                                >
                                    <ChevronDown size={20} className={styles.icon} />
                                </motion.span>
                            </button>
                            <AnimatePresence initial={false}>
                                {openIndex === index && (
                                    <motion.div
                                        className={styles.answer}
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                                        style={{ overflow: 'hidden' }}
                                    >
                                        <p>{faq.answer}</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    )
}
