'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Zap, Crown, Building2, X } from 'lucide-react'
import styles from './PricingPage.module.css'
import {
    PLAN_FEATURES,
    PLAN_PRICING,
    CURRENCIES,
    getCurrencyForCountry,
    detectCountryFromTimezone,
    formatPrice,
    type CurrencyCode,
    type PlanId,
    type BillingPeriod,
} from '@/lib/payment/pricing'

const planIcons = {
    FREE: Zap,
    STARTER: Zap,
    BETA: Zap,
    SOLO: Zap,
    FREELANCER: Zap,
    AGENCY: Building2,
    PRO_AGENCY: Crown,
    ENTERPRISE: Building2,
}

export default function PricingSection() {
    const router = useRouter()
    const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly')
    const [showPaymentModal, setShowPaymentModal] = useState(false)
    const [selectedPlan, setSelectedPlan] = useState<PlanId | null>(null)
    const [currency, setCurrency] = useState<CurrencyCode>('INR')
    const [isCheckingAuth, setIsCheckingAuth] = useState(false)

    useEffect(() => {
        // Detect currency from timezone on client side
        const countryCode = detectCountryFromTimezone()
        setCurrency(getCurrencyForCountry(countryCode))
    }, [])

    const handleSelectPlan = async (planId: PlanId) => {
        if (planId === 'FREE' || planId === 'BETA') {
            router.push('/signup?plan=' + planId)
            return
        }

        // Check if user is authenticated before showing payment modal
        setIsCheckingAuth(true)
        try {
            const res = await fetch('/api/user/me')
            if (res.ok) {
                // User is logged in, show payment modal
                setSelectedPlan(planId)
                setShowPaymentModal(true)
            } else {
                // User not logged in, redirect to login with return URL
                const returnUrl = encodeURIComponent(`/pricing?plan=${planId}`)
                router.push(`/login?returnUrl=${returnUrl}`)
            }
        } catch (error) {
            // On error, redirect to login to be safe
            router.push('/login')
        } finally {
            setIsCheckingAuth(false)
        }
    }

    return (
        <section className={styles.pricing}>
            <div className={styles.container}>
                <div className={styles.header}>
                    <span className={styles.badge}>Pricing</span>
                    <h1 className={styles.title}>Simple, Transparent Pricing</h1>
                    <p className={styles.subtitle}>
                        Choose the plan that fits your needs. All plans include a 14-day free trial.
                    </p>

                    <div className={styles.billingToggle}>
                        <button
                            className={`${styles.toggleBtn} ${billingPeriod === 'monthly' ? styles.active : ''}`}
                            onClick={() => setBillingPeriod('monthly')}
                        >
                            Monthly
                        </button>
                        <button
                            className={`${styles.toggleBtn} ${billingPeriod === 'yearly' ? styles.active : ''}`}
                            onClick={() => setBillingPeriod('yearly')}
                        >
                            Yearly
                            <span className={styles.saveBadge}>Save 17%</span>
                        </button>
                    </div>
                </div>

                <div className={styles.plansGrid}>
                    {(Object.keys(PLAN_FEATURES) as PlanId[])
                        .filter(id => id !== 'FREE')
                        .map(planId => {
                            const plan = PLAN_FEATURES[planId]
                            // Access via plan -> currency -> period (corrected)
                            const price = PLAN_PRICING[planId][currency][billingPeriod]
                            const Icon = planIcons[planId]
                            const isPopular = 'popular' in plan && plan.popular

                            return (
                                <div
                                    key={planId}
                                    className={`${styles.planCard} ${isPopular ? styles.popular : ''}`}
                                >
                                    {isPopular && <div className={styles.popularBadge}>Most Popular</div>}

                                    <div className={styles.planHeader}>
                                        <div className={styles.planIcon}>
                                            <Icon size={24} />
                                        </div>
                                        <h3 className={styles.planName}>{plan.name}</h3>
                                        <p className={styles.planDescription}>{plan.description}</p>
                                    </div>

                                    <div className={styles.planPrice}>
                                        {price === 0 ? (
                                            <span className={styles.priceAmount}>Free</span>
                                        ) : (
                                            <>
                                                <span className={styles.currency}>{CURRENCIES[currency].symbol}</span>
                                                <span className={styles.priceAmount}>{price.toLocaleString()}</span>
                                                <span className={styles.pricePeriod}>
                                                    /{billingPeriod === 'yearly' ? 'year' : 'month'}
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    <button
                                        className={`${styles.planBtn} ${isPopular ? styles.primaryBtn : ''}`}
                                        onClick={() => handleSelectPlan(planId)}
                                    >
                                        {(planId === 'BETA') ? 'Get Started' : 'Subscribe Now'}
                                    </button>

                                    <ul className={styles.featuresList}>
                                        {plan.features.map((feature, i) => (
                                            <li key={i} className={styles.featureItem}>
                                                <Check size={16} className={styles.checkIcon} />
                                                {feature}
                                            </li>
                                        ))}
                                        {plan.notIncluded?.map((feature, i) => (
                                            <li key={`not-${i}`} className={`${styles.featureItem} ${styles.notIncluded}`}>
                                                <X size={16} className={styles.xIcon} />
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )
                        })}
                </div>

                {/* FAQ Section */}
                <div className={styles.faqSection}>
                    <h2 className={styles.faqTitle}>Frequently Asked Questions</h2>
                    <div className={styles.faqGrid}>
                        <div className={styles.faqItem}>
                            <h4>Can I upgrade or downgrade anytime?</h4>
                            <p>Yes! You can change your plan at any time. Changes take effect immediately.</p>
                        </div>
                        <div className={styles.faqItem}>
                            <h4>What payment methods do you accept?</h4>
                            <p>We accept UPI, bank transfers, and all major payment methods.</p>
                        </div>
                        <div className={styles.faqItem}>
                            <h4>Is there a refund policy?</h4>
                            <p>Yes, we offer a 14-day money-back guarantee. No questions asked.</p>
                        </div>
                        <div className={styles.faqItem}>
                            <h4>Do you offer discounts for startups?</h4>
                            <p>Yes! Contact us for special startup pricing if you're an early-stage company.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Payment Modal */}
            {showPaymentModal && selectedPlan && (
                <PaymentModal
                    planId={selectedPlan}
                    billingPeriod={billingPeriod}
                    currency={currency}
                    onClose={() => setShowPaymentModal(false)}
                />
            )}
        </section>
    )
}

function PaymentModal({
    planId,
    billingPeriod,
    currency,
    onClose,
}: {
    planId: PlanId
    billingPeriod: BillingPeriod
    currency: CurrencyCode
    onClose: () => void
}) {
    const [step, setStep] = useState<'info' | 'payment' | 'success'>('info')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        transactionId: '',
    })

    // Access via plan -> currency -> period (corrected)
    const price = PLAN_PRICING[planId][currency][billingPeriod]
    const priceINR = PLAN_PRICING[planId]['INR'][billingPeriod] // Always use INR for UPI
    const upiId = '9315580036@jupiteraxis'
    const planName = PLAN_FEATURES[planId].name

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)

        try {
            const res = await fetch('/api/payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: formData.name,
                    email: formData.email,
                    transactionId: formData.transactionId,
                    planId,
                    billingPeriod,
                    amount: priceINR, // Store in INR
                }),
            })

            if (res.ok) {
                setStep('success')
            } else {
                try {
                    const contentType = res.headers.get('content-type')
                    if (contentType?.includes('application/json')) {
                        const data = await res.json()
                        alert(data.error || 'Failed to submit payment')
                    } else {
                        alert('Failed to submit payment')
                    }
                } catch {
                    alert('Failed to submit payment')
                }
            }
        } catch (error) {
            alert('Error submitting payment')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <button className={styles.closeBtn} onClick={onClose}>
                    <X size={20} />
                </button>

                <div className={styles.modalHeader}>
                    <h2>Subscribe to {planName}</h2>
                    <p className={styles.modalPrice}>
                        {formatPrice(price, currency)}/{billingPeriod === 'yearly' ? 'year' : 'month'}
                    </p>
                    {currency !== 'INR' && (
                        <p className={styles.modalPriceNote}>
                            Payment in INR: ₹{priceINR.toLocaleString()}
                        </p>
                    )}
                </div>

                {step === 'info' && (
                    <form onSubmit={(e) => { e.preventDefault(); setStep('payment') }} className={styles.modalForm}>
                        <div className={styles.inputGroup}>
                            <label>Full Name</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                required
                                placeholder="Enter your name"
                            />
                        </div>
                        <div className={styles.inputGroup}>
                            <label>Email Address</label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                required
                                placeholder="Enter your email"
                            />
                        </div>
                        <button type="submit" className={styles.submitBtn}>
                            Continue to Payment
                        </button>
                    </form>
                )}

                {step === 'payment' && (
                    <div className={styles.paymentStep}>
                        <div className={styles.paymentInstructions}>
                            <h3>Pay via UPI</h3>
                            <p>Scan the QR code or use the UPI ID below to make payment</p>
                        </div>

                        <div className={styles.qrContainer}>
                            <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=${upiId}%26pn=SilentPulse%26am=${priceINR}%26cu=INR`}
                                alt="UPI QR Code"
                                className={styles.qrCode}
                            />
                        </div>

                        <div className={styles.upiDetails}>
                            <p className={styles.upiLabel}>UPI ID</p>
                            <div className={styles.upiId}>
                                <span>{upiId}</span>
                                <button
                                    type="button"
                                    onClick={() => navigator.clipboard.writeText(upiId)}
                                    className={styles.copyBtn}
                                >
                                    Copy
                                </button>
                            </div>
                            <p className={styles.amountLabel}>Amount: <strong>₹{priceINR.toLocaleString()}</strong></p>
                        </div>

                        <form onSubmit={handleSubmit} className={styles.modalForm}>
                            <div className={styles.inputGroup}>
                                <label>Transaction ID / UTR Number</label>
                                <input
                                    type="text"
                                    value={formData.transactionId}
                                    onChange={e => setFormData({ ...formData, transactionId: e.target.value })}
                                    required
                                    placeholder="Enter 12-digit transaction ID"
                                />
                                <span className={styles.hint}>Enter the UTR/Transaction ID from your payment app</span>
                            </div>
                            <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
                                {isSubmitting ? 'Submitting...' : 'Confirm Payment'}
                            </button>
                        </form>

                        <button onClick={() => setStep('info')} className={styles.backBtn}>
                            ← Back
                        </button>
                    </div>
                )}

                {step === 'success' && (
                    <div className={styles.successStep}>
                        <div className={styles.successIcon}>
                            <Check size={48} />
                        </div>
                        <h3>Payment Submitted!</h3>
                        <p>
                            Thank you for subscribing to SilentPulse {planName}!
                            We'll verify your payment and activate your account within 2-4 hours.
                        </p>
                        <p className={styles.successEmail}>
                            A confirmation email will be sent to <strong>{formData.email}</strong>
                        </p>
                        <button onClick={onClose} className={styles.submitBtn}>
                            Done
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}
