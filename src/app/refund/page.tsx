import Link from 'next/link'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import styles from '../privacy/privacy.module.css'

export const metadata = {
    title: 'Refund Policy | SilentPulse',
    description: 'SilentPulse Refund and Cancellation Policy',
}

export default function RefundPolicy() {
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
                    <h1>Refund & <span>Cancellation Policy</span></h1>
                    <p className={styles.updated}>💰 Last Updated: January 30, 2026</p>
                </header>

                <div className={styles.content}>
                    <section className={styles.section}>
                        <h2>1. Cancellation Process</h2>

                        <h3>1.1 How to Cancel</h3>
                        <p>
                            You can cancel your SilentPulse subscription at any time from your account dashboard:
                        </p>
                        <ol>
                            <li>Log in to your account</li>
                            <li>Go to <strong>Settings → Billing</strong></li>
                            <li>Click <strong>"Cancel Subscription"</strong></li>
                            <li>Confirm your cancellation</li>
                        </ol>

                        <h3>1.2 When Cancellation Takes Effect</h3>
                        <p>
                            When you cancel your subscription:
                        </p>
                        <ul>
                            <li>Your subscription will <strong>remain active until the end of your current billing period</strong></li>
                            <li>You will continue to have access to all paid features until the billing period ends</li>
                            <li>You will not be charged again</li>
                            <li>No further automatic renewals will occur</li>
                        </ul>

                        <h3>1.3 After Cancellation</h3>
                        <p>
                            Once your paid subscription expires:
                        </p>
                        <ul>
                            <li>Your account will automatically downgrade to the Free tier</li>
                            <li>You can continue using SilentPulse with Free tier limitations (1 website, basic features)</li>
                            <li>Your monitoring data will be retained according to the Free tier limits (30 days of history)</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>2. Refund Policy</h2>

                        <h3>2.1 Monthly Subscriptions</h3>
                        <p>
                            <strong>Monthly subscriptions are generally non-refundable.</strong>
                        </p>
                        <p>
                            We charge for monthly subscriptions at the beginning of each billing cycle for the upcoming month.
                            If you cancel mid-month, you will not receive a refund for the current month, but you will retain
                            access to paid features until the end of the billing period.
                        </p>

                        <h3>2.2 Annual Subscriptions</h3>
                        <p>
                            For annual subscriptions, we offer a <strong>14-day money-back guarantee</strong>:
                        </p>
                        <ul>
                            <li>If you cancel within 14 days of your initial purchase, you can request a full refund</li>
                            <li>After 14 days, refunds are generally not provided</li>
                            <li>If you cancel mid-year (after 14 days), you will retain access until the end of your annual term</li>
                        </ul>

                        <h3>2.3 Exceptional Circumstances</h3>
                        <p>
                            We understand that exceptional situations arise. If you believe you deserve a refund due to:
                        </p>
                        <ul>
                            <li>Extended service outages on our end</li>
                            <li>Billing errors</li>
                            <li>Other extraordinary circumstances</li>
                        </ul>
                        <p>
                            Please contact us at <a href="mailto:sumitshaw.design@gmail.com">sumitshaw.design@gmail.com</a> and
                            we'll review your case individually.
                        </p>

                        <h3>2.4 How to Request a Refund</h3>
                        <p>
                            To request a refund (within eligibility period):
                        </p>
                        <ol>
                            <li>Email <a href="mailto:sumitshaw.design@gmail.com">sumitshaw.design@gmail.com</a></li>
                            <li>Include your account email address</li>
                            <li>Explain your reason for requesting a refund</li>
                            <li>We'll review and respond within 3-5 business days</li>
                        </ol>

                        <h3>2.5 Refund Processing Time</h3>
                        <p>
                            If your refund is approved:
                        </p>
                        <ul>
                            <li>Refunds will be issued to your original payment method</li>
                            <li>Processing typically takes 5-10 business days</li>
                            <li>You'll receive a confirmation email once processed</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>3. Plan Downgrades</h2>

                        <h3>3.1 Downgrading to a Lower Tier</h3>
                        <p>
                            You can downgrade from a higher-tier plan to a lower-tier plan at any time:
                        </p>
                        <ul>
                            <li>The downgrade will take effect at the end of your current billing period</li>
                            <li>You will be charged the lower price on your next renewal</li>
                            <li>No pro-rated credits or refunds are provided for unused time on higher-tier plans</li>
                        </ul>

                        <h3>3.2 Downgrading to Free</h3>
                        <p>
                            You can downgrade to the Free tier by canceling your subscription (see section 1 above).
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>4. Plan Upgrades</h2>

                        <h3>4.1 Upgrading to a Higher Tier</h3>
                        <p>
                            You can upgrade to a higher-tier plan at any time:
                        </p>
                        <ul>
                            <li>The upgrade takes effect immediately</li>
                            <li>You'll be charged a pro-rated amount for the remainder of your current billing period</li>
                            <li>On your next renewal, you'll be charged the full price of the new tier</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>5. Account Deletion</h2>

                        <h3>5.1 Deleting Your Account</h3>
                        <p>
                            If you want to completely remove your SilentPulse account:
                        </p>
                        <ol>
                            <li>Cancel your subscription (if you have a paid plan)</li>
                            <li>Go to <strong>Settings → Account</strong></li>
                            <li>Click <strong>"Delete Account"</strong></li>
                            <li>Confirm deletion</li>
                        </ol>

                        <h3>5.2 Data Retention After Deletion</h3>
                        <p>
                            When you delete your account:
                        </p>
                        <ul>
                            <li>Your account and all data will be permanently deleted within 30 days</li>
                            <li>This action cannot be undone</li>
                            <li>No refunds are provided for remaining subscription time</li>
                            <li>See our <Link href="/privacy">Privacy Policy</Link> for more details on data deletion</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>6. Billing Disputes</h2>

                        <h3>6.1 Incorrect Charges</h3>
                        <p>
                            If you believe you were charged incorrectly:
                        </p>
                        <ul>
                            <li>Contact us immediately at <a href="mailto:sumitshaw.design@gmail.com">sumitshaw.design@gmail.com</a></li>
                            <li>Include your account email and invoice number</li>
                            <li>We'll investigate and resolve billing errors within 5 business days</li>
                        </ul>

                        <h3>6.2 Unauthorized Charges</h3>
                        <p>
                            If you see charges you didn't authorize:
                        </p>
                        <ul>
                            <li>Contact us immediately</li>
                            <li>Change your password</li>
                            <li>We'll investigate potential account compromises</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>7. Service Disruptions</h2>

                        <p>
                            If SilentPulse experiences significant downtime or service disruptions:
                        </p>
                        <ul>
                            <li>We may provide pro-rated credits or refunds at our discretion</li>
                            <li>Credits will be applied to your account automatically</li>
                            <li>We are not liable for refunds due to minor, brief service interruptions</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>8. Contact Us</h2>

                        <p>
                            For questions about refunds, cancellations, or billing:
                        </p>

                        <div className={styles.contact}>
                            <p><strong>Email:</strong> <a href="mailto:sumitshaw.design@gmail.com">sumitshaw.design@gmail.com</a></p>
                            <p><strong>Support:</strong> <Link href="/support">Contact Support</Link></p>
                            <p><strong>Response Time:</strong> Within 24-48 hours</p>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
