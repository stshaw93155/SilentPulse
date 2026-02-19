import Link from 'next/link'
import { ArrowLeft, Mail, MessageSquare, Book, ExternalLink } from 'lucide-react'
import styles from './support.module.css'

export const metadata = {
    title: 'Support | SilentPulse',
    description: 'Get help with SilentPulse - Contact support, view documentation, and find answers',
}

export default function SupportPage() {
    return (
        <div className={styles.page}>
            <div className={styles.bgOrb1}></div>
            <div className={styles.bgOrb2}></div>
            <div className={styles.container}>
                <Link href="/" className={styles.backLink}>
                    <ArrowLeft size={16} />
                    Back to Home
                </Link>

                <header className={styles.header}>
                    <h1>Support & <span>Help Center</span></h1>
                    <p className={styles.subtitle}>
                        Get assistance with SilentPulse. We're here to help!
                    </p>
                </header>

                <div className={styles.grid}>
                    <div className={styles.card}>
                        <div className={styles.cardIcon}>
                            <Mail size={24} />
                        </div>
                        <h2>Email Support</h2>
                        <p>
                            Send us an email and we'll get back to you within 24 hours (usually much faster).
                        </p>
                        <a href="mailto:sumitshaw.design@gmail.com" className={styles.button}>
                            <Mail size={16} />
                            Email Us
                        </a>
                        <p className={styles.email}>sumitshaw.design@gmail.com</p>
                    </div>

                    <div className={styles.card}>
                        <div className={styles.cardIcon}>
                            <Book size={24} />
                        </div>
                        <h2>Documentation</h2>
                        <p>
                            Browse our comprehensive guides and tutorials to get the most out of SilentPulse.
                        </p>
                        <Link href="/docs" className={styles.button}>
                            <Book size={16} />
                            View Docs
                        </Link>
                    </div>

                    <div className={styles.card}>
                        <div className={styles.cardIcon}>
                            <MessageSquare size={24} />
                        </div>
                        <h2>Community</h2>
                        <p>
                            Join our community to discuss features, share tips, and connect with other users.
                        </p>
                        <a href="https://github.com/SilentPulse/discussions" target="_blank" rel="noopener noreferrer" className={styles.button}>
                            <ExternalLink size={16} />
                            Join Community
                        </a>
                    </div>
                </div>

                <section className={styles.faq}>
                    <h2>Frequently Asked Questions</h2>

                    <div className={styles.faqItem}>
                        <h3>How often does SilentPulse check my websites?</h3>
                        <p>
                            Check frequency depends on your plan:
                        </p>
                        <ul>
                            <li><strong>Free:</strong> Every 30 minutes</li>
                            <li><strong>Starter:</strong> Every 10 minutes</li>
                            <li><strong>Pro:</strong> Every 5 minutes</li>
                            <li><strong>Agency:</strong> Every 1 minute</li>
                        </ul>
                    </div>

                    <div className={styles.faqItem}>
                        <h3>How do I change my email address?</h3>
                        <p>
                            Go to your dashboard → Settings → Account Settings. You can update your email address there.
                        </p>
                    </div>

                    <div className={styles.faqItem}>
                        <h3>Can I monitor websites I don't own?</h3>
                        <p>
                            Yes, you can monitor any publicly accessible website. However, please ensure you comply with
                            the website's terms of service and robots.txt file.
                        </p>
                    </div>

                    <div className={styles.faqItem}>
                        <h3>How do I cancel my subscription?</h3>
                        <p>
                            Go to Dashboard → Settings → Billing. Click "Cancel Subscription" and follow the prompts.
                            Your subscription will remain active until the end of the current billing period.
                        </p>
                    </div>

                    <div className={styles.faqItem}>
                        <h3>What happens to my data if I cancel?</h3>
                        <p>
                            Your data is retained for 30 days after cancellation in case you wish to reactivate.
                            After 30 days, all data is permanently deleted. See our <Link href="/privacy">Privacy Policy</Link> for details.
                        </p>
                    </div>

                    <div className={styles.faqItem}>
                        <h3>Do you offer refunds?</h3>
                        <p>
                            Please see our <Link href="/refund">Refund Policy</Link> for detailed information about
                            refunds and cancellations.
                        </p>
                    </div>

                    <div className={styles.faqItem}>
                        <h3>How can I export my monitoring data?</h3>
                        <p>
                            Go to your website's dashboard page and click the "Export Data" button. You can download
                            your monitoring history in JSON or CSV format.
                        </p>
                    </div>

                    <div className={styles.faqItem}>
                        <h3>I'm not receiving email alerts. What should I do?</h3>
                        <p>
                            Check these common issues:
                        </p>
                        <ul>
                            <li>Check your spam/junk folder</li>
                            <li>Verify your email address in Settings</li>
                            <li>Ensure notifications are enabled for your website</li>
                            <li>Add alerts@SilentPulse.com to your contacts</li>
                        </ul>
                        <p>
                            Still not working? <a href="mailto:sumitshaw.design@gmail.com">Contact us</a> and we'll investigate.
                        </p>
                    </div>
                </section>

                <section className={styles.contact}>
                    <h2>Still Need Help?</h2>
                    <p>
                        Can't find the answer you're looking for? Drop us an email and we'll get back to you as soon as possible.
                    </p>
                    <a href="mailto:sumitshaw.design@gmail.com" className={styles.primaryButton}>
                        <Mail size={18} />
                        Contact Support
                    </a>
                </section>
            </div>
        </div>
    )
}
