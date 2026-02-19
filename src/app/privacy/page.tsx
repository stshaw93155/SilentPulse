import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import styles from './privacy.module.css'

export const metadata = {
    title: 'Privacy Policy | SilentPulse',
    description: 'SilentPulse Privacy Policy - Learn how we collect, use, and protect your data',
}

export default function PrivacyPolicy() {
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
                    <h1>Privacy <span>Policy</span></h1>
                    <p className={styles.updated}>📅 Last Updated: January 30, 2026</p>
                </header>

                <div className={styles.content}>
                    <section className={styles.section}>
                        <h2>1. Introduction</h2>
                        <p>
                            Welcome to SilentPulse. We respect your privacy and are committed to protecting your personal data.
                            This privacy policy explains how we collect, use, disclose, and safeguard your information when you
                            use our website monitoring service.
                        </p>
                        <p>
                            SilentPulse is a website uptime monitoring and broken link detection service that helps you keep your
                            websites healthy and operational.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>2. Information We Collect</h2>

                        <h3>2.1 Account Information</h3>
                        <p>When you create an account, we collect:</p>
                        <ul>
                            <li><strong>Email address</strong> - For account creation, login, and notifications</li>
                            <li><strong>Name</strong> - To personalize your experience</li>
                            <li><strong>Password</strong> - Encrypted and stored securely using bcrypt hashing</li>
                        </ul>

                        <h3>2.2 Website Monitoring Data</h3>
                        <p>When you add websites to monitor, we collect:</p>
                        <ul>
                            <li><strong>Website URLs</strong> - The websites you want to monitor</li>
                            <li><strong>Monitoring results</strong> - Uptime status, response times, broken links detected</li>
                            <li><strong>Check history</strong> - Historical data about your website's performance</li>
                        </ul>

                        <h3>2.3 Usage Data</h3>
                        <p>We automatically collect:</p>
                        <ul>
                            <li>Login times and activity logs</li>
                            <li>Feature usage patterns</li>
                            <li>Browser type and operating system</li>
                        </ul>

                        <h3>2.4 Payment Information</h3>
                        <p>
                            If you subscribe to a paid plan, payment processing is handled by third-party payment processors.
                            We do not store your full credit card details on our servers. We only retain:
                        </p>
                        <ul>
                            <li>Last 4 digits of card number (for reference)</li>
                            <li>Subscription status and billing history</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>3. How We Use Your Information</h2>
                        <p>We use your information for the following purposes:</p>

                        <h3>3.1 Service Delivery</h3>
                        <ul>
                            <li>Monitor your websites for uptime and broken links</li>
                            <li>Send you email alerts when issues are detected</li>
                            <li>Display monitoring results in your dashboard</li>
                            <li>Manage your account and subscription</li>
                        </ul>

                        <h3>3.2 Communication</h3>
                        <ul>
                            <li><strong>Alert emails</strong> - When your website goes down or has issues</li>
                            <li><strong>Account emails</strong> - For password resets, account changes</li>
                            <li><strong>Service updates</strong> - Important product announcements</li>
                            <li><strong>Marketing emails</strong> - Only with your explicit consent (you can opt out)</li>
                        </ul>

                        <h3>3.3 Service Improvement</h3>
                        <ul>
                            <li>Analyze usage patterns to improve our service</li>
                            <li>Debug issues and improve reliability</li>
                            <li>Develop new features</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>4. Data Storage & Security</h2>

                        <h3>4.1 Where We Store Your Data</h3>
                        <p>
                            Your data is stored in secure databases hosted by Neon (PostgreSQL). Our infrastructure is located
                            in [datacenter region - UPDATE THIS].
                        </p>

                        <h3>4.2 Security Measures</h3>
                        <ul>
                            <li><strong>Encryption in transit</strong> - All data transmitted over HTTPS/TLS</li>
                            <li><strong>Encryption at rest</strong> - Database encryption enabled</li>
                            <li><strong>Password hashing</strong> - Passwords encrypted using bcrypt</li>
                            <li><strong>Access controls</strong> - Strict authentication and authorization</li>
                            <li><strong>Regular backups</strong> - Automated daily backups</li>
                        </ul>

                        <h3>4.3 Data Retention</h3>
                        <ul>
                            <li><strong>Active accounts</strong> - Data retained while your account is active</li>
                            <li><strong>Monitoring data</strong> - Kept according to your plan limits (e.g., 90 days of history)</li>
                            <li><strong>Deleted accounts</strong> - Data permanently deleted within 30 days</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>5. Third-Party Services</h2>
                        <p>We use the following third-party services that may access your data:</p>

                        <h3>5.1 Resend (Email Delivery)</h3>
                        <p>
                            We use Resend to send email notifications. Your email address and alert information is transmitted
                            to Resend for delivery. See <a href="https://resend.com/privacy" target="_blank" rel="noopener noreferrer">Resend's Privacy Policy</a>.
                        </p>

                        <h3>5.2 Payment Processors</h3>
                        <p>
                            Payment processing is handled by [Stripe/PayPal/etc - UPDATE THIS]. We do not store full payment
                            card details. See their respective privacy policies for details.
                        </p>

                        <h3>5.3 Database Hosting</h3>
                        <p>
                            We use Neon for PostgreSQL database hosting. See <a href="https://neon.tech/privacy" target="_blank" rel="noopener noreferrer">Neon's Privacy Policy</a>.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>6. Your Rights (GDPR & CCPA)</h2>
                        <p>You have the following rights regarding your personal data:</p>

                        <h3>6.1 Right to Access</h3>
                        <p>You can view all your data in your dashboard. For a complete data export, contact us at <a href="mailto:privacy@SilentPulse.com">privacy@SilentPulse.com</a>.</p>

                        <h3>6.2 Right to Rectification</h3>
                        <p>You can update your account information in your dashboard settings at any time.</p>

                        <h3>6.3 Right to Erasure ("Right to be Forgotten")</h3>
                        <p>You can delete your account from the dashboard settings. All your data will be permanently deleted within 30 days.</p>

                        <h3>6.4 Right to Data Portability</h3>
                        <p>You can export your monitoring data in JSON format from your dashboard.</p>

                        <h3>6.5 Right to Object</h3>
                        <p>You can opt out of marketing emails by clicking "unsubscribe" in any marketing email, or by contacting us.</p>

                        <h3>6.6 Right to Withdraw Consent</h3>
                        <p>You can withdraw consent for data processing by deleting your account.</p>
                    </section>

                    <section className={styles.section}>
                        <h2>7. Cookies & Tracking</h2>
                        <p>We use the following cookies:</p>

                        <h3>7.1 Essential Cookies</h3>
                        <ul>
                            <li><strong>Authentication token</strong> - JWT token to keep you logged in</li>
                            <li><strong>Session management</strong> - To maintain your session state</li>
                        </ul>

                        <h3>7.2 Analytics Cookies (If Implemented)</h3>
                        <p>We may use analytics to understand how you use our service. You can opt out in your browser settings.</p>

                        <p>For more details, see our <Link href="/cookies">Cookie Policy</Link>.</p>
                    </section>

                    <section className={styles.section}>
                        <h2>8. International Data Transfers</h2>
                        <p>
                            If you are accessing our service from outside [your country - UPDATE THIS], please be aware that
                            your data may be transferred to and processed in [your country].
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>9. Children's Privacy</h2>
                        <p>
                            SilentPulse is not intended for children under 13 years of age. We do not knowingly collect personal
                            information from children under 13. If you believe we have inadvertently collected such information,
                            please contact us immediately.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>10. Changes to This Policy</h2>
                        <p>
                            We may update this privacy policy from time to time. We will notify you of any significant changes
                            by email or through a prominent notice on our website. The "Last Updated" date at the top of this
                            policy indicates when it was last revised.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>11. Contact Us</h2>
                        <p>If you have questions about this privacy policy or our data practices, please contact us:</p>
                        <div className={styles.contact}>
                            <p><strong>Email:</strong> <a href="mailto:privacy@SilentPulse.com">privacy@SilentPulse.com</a></p>
                            <p><strong>Support:</strong> <Link href="/support">Contact Support</Link></p>
                            <p><strong>Address:</strong> [Your Company Address - UPDATE THIS]</p>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
