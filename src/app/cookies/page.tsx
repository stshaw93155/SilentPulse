import Link from 'next/link'
import { ArrowLeft, Cookie } from 'lucide-react'
import styles from '../privacy/privacy.module.css'

export const metadata = {
    title: 'Cookie Policy | SilentPulse',
    description: 'SilentPulse Cookie Policy - Learn about how we use cookies',
}

export default function CookiePolicy() {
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
                    <h1>Cookie <span>Policy</span></h1>
                    <p className={styles.updated}>🍪 Last Updated: January 30, 2026</p>
                </header>

                <div className={styles.content}>
                    <section className={styles.section}>
                        <h2>1. What Are Cookies?</h2>
                        <p>
                            Cookies are small text files that are placed on your computer or mobile device when you visit a
                            website. They are widely used to make websites work more efficiently and provide information to
                            the website owners.
                        </p>
                        <p>
                            SilentPulse uses cookies to enhance your experience, keep you logged in, and understand how you
                            use our service.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>2. Types of Cookies We Use</h2>

                        <h3>2.1 Essential Cookies (Required)</h3>
                        <p>
                            These cookies are necessary for the website to function and cannot be disabled in our systems.
                            They are usually only set in response to actions made by you, such as logging in or filling in forms.
                        </p>
                        <ul>
                            <li>
                                <strong>Authentication Token (JWT)</strong> - Keeps you logged in to your account.
                                Without this cookie, you would need to log in on every page.
                            </li>
                            <li>
                                <strong>Session Management</strong> - Maintains your session state and preferences while
                                using the dashboard.
                            </li>
                        </ul>

                        <h3>2.2 Functional Cookies (Optional)</h3>
                        <p>
                            These cookies enable enhanced functionality and personalization. They may be set by us or by
                            third-party providers whose services we have added to our pages.
                        </p>
                        <ul>
                            <li><strong>Theme Preference</strong> - Remembers if you prefer dark mode or light mode</li>
                            <li><strong>Dashboard Settings</strong> - Saves your dashboard layout preferences</li>
                        </ul>

                        <h3>2.3 Analytics Cookies (If Implemented)</h3>
                        <p>
                            We may use analytics cookies to help us understand how visitors use our website. This helps us
                            improve our service:
                        </p>
                        <ul>
                            <li>Which features are used most frequently</li>
                            <li>How long users spend on different pages</li>
                            <li>What paths users take through our website</li>
                            <li>General geographic location (country/region level)</li>
                        </ul>
                        <p>
                            <em>Note: If implemented, analytics data is anonymized and never tied to your personal identity.</em>
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>3. Third-Party Cookies</h2>

                        <h3>3.1 Payment Processors</h3>
                        <p>
                            When you make a payment, our payment processor may set cookies to facilitate secure transactions.
                            These are governed by the payment processor's own privacy and cookie policies.
                        </p>

                        <h3>3.2 Email Service</h3>
                        <p>
                            We use Resend for sending email notifications. No cookies are set by Resend in your browser.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>4. Cookie Duration</h2>
                        <p>We use both session and persistent cookies:</p>

                        <h3>4.1 Session Cookies</h3>
                        <p>
                            These are temporary cookies that expire when you close your browser. We use these for basic
                            session management.
                        </p>

                        <h3>4.2 Persistent Cookies</h3>
                        <p>
                            These remain on your device for a set period (usually 30 days) or until you manually delete them.
                            We use these to:
                        </p>
                        <ul>
                            <li>Keep you logged in (authentication token - 7 days)</li>
                            <li>Remember your preferences (theme, dashboard settings - 365 days)</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>5. Managing Cookies</h2>

                        <h3>5.1 Browser Settings</h3>
                        <p>
                            Most web browsers allow you to control cookies through their settings. You can:
                        </p>
                        <ul>
                            <li>View what cookies you have</li>
                            <li>Delete existing cookies</li>
                            <li>Block cookies from being set</li>
                            <li>Allow cookies only from specific websites</li>
                        </ul>

                        <p>Here's how to manage cookies in major browsers:</p>
                        <ul>
                            <li>
                                <strong>Chrome:</strong> Settings → Privacy and security → Cookies and other site data
                            </li>
                            <li>
                                <strong>Firefox:</strong> Settings → Privacy & Security → Cookies and Site Data
                            </li>
                            <li>
                                <strong>Safari:</strong> Preferences → Privacy → Manage Website Data
                            </li>
                            <li>
                                <strong>Edge:</strong> Settings → Cookies and site permissions → Cookies and site data
                            </li>
                        </ul>

                        <h3>5.2 Impact of Blocking Cookies</h3>
                        <p>
                            <strong>Important:</strong> If you block or delete essential cookies, you will not be able to use
                            SilentPulse. Specifically:
                        </p>
                        <ul>
                            <li>You will not be able to stay logged in</li>
                            <li>Your dashboard preferences will not be saved</li>
                            <li>Some features may not work correctly</li>
                        </ul>
                    </section>

                    <section className={styles.section}>
                        <h2>6. Do Not Track</h2>
                        <p>
                            Some browsers have a "Do Not Track" feature that signals to websites that you don't want to have
                            your online activity tracked. Currently, there is no industry standard for how to respond to Do
                            Not Track signals.
                        </p>
                        <p>
                            SilentPulse does not engage in tracking across third-party websites for advertising purposes, so
                            Do Not Track settings do not affect our service.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>7. Updates to This Policy</h2>
                        <p>
                            We may update this Cookie Policy from time to time. We will notify you of any significant changes
                            by updating the "Last Updated" date at the top of this policy.
                        </p>
                    </section>

                    <section className={styles.section}>
                        <h2>8. Questions About Cookies?</h2>
                        <p>
                            If you have questions about how we use cookies, please contact us:
                        </p>
                        <div className={styles.contact}>
                            <p><strong>Email:</strong> <a href="mailto:sumitshaw.design@gmail.com">sumitshaw.design@gmail.com</a></p>
                            <p><strong>Privacy Policy:</strong> <Link href="/privacy">View Privacy Policy</Link></p>
                            <p><strong>Support:</strong> <Link href="/support">Contact Support</Link></p>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
