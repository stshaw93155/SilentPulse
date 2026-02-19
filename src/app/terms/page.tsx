import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import styles from '../privacy/privacy.module.css'

export const metadata = {
    title: 'Terms of Service | SilentPulse',
    description: 'SilentPulse Terms of Service - Legal agreement for using our website monitoring service',
}

export default function TermsOfService() {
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
                    <h1>Terms of <span>Service</span></h1>
                    <p className={styles.updated}>📋 Last Updated: January 30, 2026</p>
                </header>

                <div className={styles.content}>
                    <section className={styles.section}>
                        <h2>1. Acceptance of Terms</h2>
                        <p>
                            By accessing or using SilentPulse ("Service"), you agree to be bound by these Terms of Service
                            ("Terms"). If you disagree with any part of these terms, you may not access the Service.
                        </p>
                        <p>
                            These Terms apply to all visitors, users, and others who access or use the Service.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>2. Description of Service</h2>
                        <p>
                            SilentPulse is a website monitoring service that provides:
                        </p>
                        <ul>
                            <li>Uptime monitoring and downtime detection</li>
                            <li>Response time tracking</li>
                            <li>Broken link detection and crawling</li>
                            <li>Email alerts for detected issues</li>
                            <li>Performance analytics and reporting</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>3. Account Registration</h2>

                        <h3>3.1 Account Creation</h3>
                        <p>
                            To use the Service, you must create an account by providing accurate and complete information.
                            You are responsible for:
                        </p>
                        <ul>
                            <li>Maintaining the security of your account credentials</li>
                            <li>All activities that occur under your account</li>
                            <li>Notifying us immediately of any unauthorized access</li>
                        </ul>

                        <h3>3.2 Account Eligibility</h3>
                        <p>
                            You must be at least 13 years old to use this Service. By creating an account, you represent and
                            warrant that you meet this age requirement.
                        </p>

                        <h3>3.3 One Account Per User</h3>
                        <p>
                            You may only create one account. Creating multiple accounts to circumvent plan limitations is
                            prohibited and may result in account termination.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>4. Subscription & Billing</h2>

                        <h3>4.1 Free Tier</h3>
                        <p>We offer a free tier with limited features:</p>
                        <ul>
                            <li>Monitor 1 website</li>
                            <li>Checks every 30 minutes</li>
                            <li>30 days of history</li>
                            <li>Email alerts</li>
                        </ul>

                        <h3>4.2 Paid Plans</h3>
                        <p>
                            Paid subscriptions provide enhanced features including more websites, frequent checks, extended
                            history, and broken link monitoring.
                        </p>

                        <h3>4.3 Billing Cycle</h3>
                        <ul>
                            <li><strong>Monthly subscriptions</strong> - Billed on the same day each month</li>
                            <li><strong>Annual subscriptions</strong> - Billed once per year with discount</li>
                            <li><strong>Auto-renewal</strong> - Subscriptions renew automatically unless canceled</li>
                        </ul>

                        <h3>4.4 Payment Methods</h3>
                        <p>
                            We accept major credit cards and other payment methods as displayed during checkout.
                            Payment processing is handled securely by our third-party payment processors.
                        </p>

                        <h3>4.5 Price Changes</h3>
                        <p>
                            We reserve the right to modify subscription prices. Existing subscribers will be notified
                            at least 30 days before any price change takes effect.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>5. Cancellation & Refunds</h2>

                        <h3>5.1 Cancellation</h3>
                        <p>
                            You may cancel your subscription at any time from your account dashboard. Cancellation takes
                            effect at the end of the current billing period.
                        </p>

                        <h3>5.2 Refund Policy</h3>
                        <p>
                            See our <Link href="/refund">Refund Policy</Link> for details on refunds and pro-rated credits.
                        </p>

                        <h3>5.3 Account Deletion</h3>
                        <p>
                            You may delete your account at any time. Upon deletion, all your data will be permanently
                            removed within 30 days, as detailed in our <Link href="/privacy">Privacy Policy</Link>.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>6. Acceptable Use Policy</h2>

                        <h3>6.1 Permitted Use</h3>
                        <p>You may use the Service only for lawful purposes and in accordance with these Terms.</p>

                        <h3>6.2 Prohibited Activities</h3>
                        <p>You agree NOT to:</p>
                        <ul>
                            <li>Monitor websites you don't own or have permission to monitor</li>
                            <li>Use the Service to conduct DDoS attacks or malicious monitoring</li>
                            <li>Attempt to overload or disrupt our infrastructure</li>
                            <li>Reverse engineer or attempt to extract source code</li>
                            <li>Resell or redistribute the Service without authorization</li>
                            <li>Use the Service in violation of any laws or regulations</li>
                            <li>Circumvent rate limits or plan restrictions</li>
                        </ul>

                        <h3>6.3 Rate Limits</h3>
                        <p>
                            We enforce fair use limits based on your subscription plan. Excessive usage may result in
                            throttling or account suspension.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>7. Service Level & Availability</h2>

                        <h3>7.1 Uptime Commitment</h3>
                        <p>
                            We strive to maintain 99.9% uptime for our monitoring service. However, we do not guarantee
                            uninterrupted service and are not liable for any downtime.
                        </p>

                        <h3>7.2 Monitoring Frequency</h3>
                        <p>Websites are checked according to your plan:</p>
                        <ul>
                            <li>Free tier: Every 30 minutes</li>
                            <li>Starter: Every 10 minutes</li>
                            <li>Pro: Every 5 minutes</li>
                            <li>Agency: Every 1 minute</li>
                        </ul>

                        <h3>7.3 Maintenance Windows</h3>
                        <p>
                            We may perform scheduled maintenance with advance notice. We will minimize disruption during
                            maintenance periods.
                        </p>

                        <h3>7.4 No Guarantee of Detection</h3>
                        <p>
                            While we make best efforts to detect website issues, we cannot guarantee detection of all
                            issues or 100% accuracy. This Service is a monitoring tool, not a guarantee.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>8. Intellectual Property</h2>

                        <h3>8.1 Our Rights</h3>
                        <p>
                            The Service, including its original content, features, and functionality, is owned by SilentPulse
                            and is protected by international copyright, trademark, and other intellectual property laws.
                        </p>

                        <h3>8.2 Your Content</h3>
                        <p>
                            You retain ownership of any data you provide to the Service. By using the Service, you grant us
                            a license to use your data solely for providing and improving the Service.
                        </p>

                        <h3>8.3 Prohibited Use</h3>
                        <p>
                            You may not copy, modify, distribute, sell, or lease any part of our Service without explicit
                            written permission.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>9. Limitation of Liability</h2>

                        <p><strong>IMPORTANT - PLEASE READ CAREFULLY:</strong></p>

                        <p>
                            TO THE MAXIMUM EXTENT PERMITTED BY LAW, SilentPulse SHALL NOT BE LIABLE FOR ANY INDIRECT,
                            INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES,
                            WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER
                            INTANGIBLE LOSSES RESULTING FROM:
                        </p>
                        <ul>
                            <li>Your use or inability to use the Service</li>
                            <li>Any unauthorized access to or use of your data</li>
                            <li>Any failure to detect website downtime or issues</li>
                            <li>Any bugs, viruses, or other harmful code</li>
                            <li>Any errors, inaccuracies, or omissions in content or monitoring data</li>
                        </ul>

                        <p>
                            IN NO EVENT SHALL OUR TOTAL LIABILITY EXCEED THE AMOUNT YOU PAID TO US IN THE PAST 12 MONTHS,
                            OR $100, WHICHEVER IS GREATER.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>10. Disclaimer of Warranties</h2>

                        <p>
                            THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR
                            IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
                            PURPOSE, OR NON-INFRINGEMENT.
                        </p>

                        <p>
                            We do not warrant that the Service will be uninterrupted, secure, or error-free, or that defects
                            will be corrected.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>11. Indemnification</h2>

                        <p>
                            You agree to indemnify and hold harmless SilentPulse and its affiliates from any claims, losses,
                            damages, liabilities, and expenses (including legal fees) arising from:
                        </p>
                        <ul>
                            <li>Your use of the Service</li>
                            <li>Your violation of these Terms</li>
                            <li>Your violation of any third-party rights</li>
                            <li>Any content or data you submit through the Service</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>12. Termination</h2>

                        <h3>12.1 Termination by You</h3>
                        <p>You may terminate your account at any time from your dashboard settings.</p>

                        <h3>12.2 Termination by Us</h3>
                        <p>
                            We reserve the right to suspend or terminate your account immediately, without notice, for:
                        </p>
                        <ul>
                            <li>Violation of these Terms</li>
                            <li>Fraudulent or illegal activity</li>
                            <li>Non-payment of fees</li>
                            <li>Abuse of the Service</li>
                        </ul>

                        <h3>12.3 Effect of Termination</h3>
                        <p>
                            Upon termination, your right to use the Service will immediately cease. All provisions of these
                            Terms which by their nature should survive termination shall survive.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>13. Governing Law</h2>

                        <p>
                            These Terms shall be governed by and construed in accordance with the laws of [Your
                            Jurisdiction - UPDATE THIS], without regard to its conflict of law provisions.
                        </p>

                        <p>
                            Any disputes arising from these Terms or the Service shall be resolved in the courts of
                            [Your Jurisdiction - UPDATE THIS].
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>14. Changes to Terms</h2>

                        <p>
                            We reserve the right to modify these Terms at any time. We will notify users of material changes
                            via email or through a prominent notice on our website.
                        </p>

                        <p>
                            Your continued use of the Service after changes become effective constitutes acceptance of the
                            revised Terms.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>15. Contact Information</h2>

                        <p>If you have questions about these Terms, please contact us:</p>

                        <div className={styles.contact}>
                            <p><strong>Email:</strong> <a href="mailto:sumitshaw.design@gmail.com">sumitshaw.design@gmail.com</a></p>
                            <p><strong>Support:</strong> <Link href="/support">Contact Support</Link></p>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
