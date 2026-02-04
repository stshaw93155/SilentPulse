'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Zap, Crown, Building2, Loader2 } from 'lucide-react'
import { loadStripe } from '@stripe/stripe-js'
import styles from './BillingPage.module.css'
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
} from '@/lib/pricing'
import { PLAN_LIMITS } from '@/lib/plans'

interface UserData {
    id: string
    name: string | null
    email: string
    planTier: string
    createdAt: Date
    _count: {
        websites: number
    }
}

const planIcons = {
    FREE: Zap,
    BETA: Zap,
    SOLO: Zap,
    FREELANCER: Zap,
    AGENCY: Building2,
    PRO_AGENCY: Crown,
    ENTERPRISE: Building2,
}

// Initialize Stripe
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

export default function BillingPage({ user }: { user: UserData | null }) {
    const router = useRouter()
    const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly')
    const [currency, setCurrency] = useState<CurrencyCode>('INR')
    const [isUpgrading, setIsUpgrading] = useState(false)
    const [upgradeError, setUpgradeError] = useState<string | null>(null)

    useEffect(() => {
        const countryCode = detectCountryFromTimezone()
        setCurrency(getCurrencyForCountry(countryCode))
    }, [])

    if (!user) return null

    const currentPlanId = user.planTier as PlanId
    const currentPlan = PLAN_FEATURES[currentPlanId] || PLAN_FEATURES.FREE
    const CurrentIcon = planIcons[currentPlanId] || Zap
    const memberSince = new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
    })

    const handleUpgrade = async (planId: PlanId) => {
        if (planId === currentPlanId) return

        setIsUpgrading(true)
        setUpgradeError(null)

        try {
            // Create Stripe checkout session
            const res = await fetch('/api/stripe/create-checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ planId, billingPeriod }),
            })

            if (!res.ok) {
                throw new Error('Failed to create checkout session')
            }

            const { sessionId } = await res.json()

            // Redirect to Stripe checkout
            const stripe = await stripePromise
            if (!stripe) throw new Error('Stripe failed to load')

            const result = await stripe.redirectToCheckout({ sessionId })

            if (result.error) {
                throw new Error(result.error.message)
            }
        } catch (error) {
            console.error('Upgrade error:', error)
            setUpgradeError(error instanceof Error ? error.message : 'Failed to start checkout')
            setIsUpgrading(false)
        }
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>Billing & Plans</h1>
                <p className={styles.subtitle}>Manage your subscription and billing information</p>
            </div>

            {/* Current Plan Card */}
            <div className={styles.currentPlanCard}>
                <div className={styles.currentPlanHeader}>
                    <div className={styles.planIcon}>
                        <CurrentIcon size={24} />
                    </div>
                    <div>
                        <h2 className={styles.currentPlanName}>{currentPlan.name} Plan</h2>
                        <p className={styles.currentPlanDesc}>Your current subscription</p>
                    </div>
                </div>

                <div className={styles.currentPlanStats}>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Websites Used</span>
                        <span className={styles.statValue}>
                            {user._count.websites} / {PLAN_LIMITS[currentPlanId]?.maxWebsites || 1}
                        </span>
                    </div>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Member Since</span>
                        <span className={styles.statValue}>{memberSince}</span>
                    </div>
                </div>
            </div>

            {/* Plan Selection */}
            <div className={styles.plansSection}>
                <div className={styles.plansSectionHeader}>
                    <h2 className={styles.sectionTitle}>Choose Your Plan</h2>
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
                            <span className={styles.saveBadge}>Save 15%</span>
                        </button>
                    </div>
                </div>

                {/* Currency Switcher */}
                <div className={styles.currencySwitcher}>
                    {Object.entries(CURRENCIES).map(([code, { symbol, name }]) => (
                        <button
                            key={code}
                            className={`${styles.currencyBtn} ${currency === code ? styles.active : ''}`}
                            onClick={() => setCurrency(code as CurrencyCode)}
                        >
                            {symbol} {code}
                        </button>
                    ))}
                </div>

                <div className={styles.plansGrid}>
                    {(Object.keys(PLAN_FEATURES) as PlanId[])
                        .filter(id => id !== 'FREE')
                        .map((planId) => {
                            const plan = PLAN_FEATURES[planId]
                            const price = PLAN_PRICING[planId][currency][billingPeriod]
                            const Icon = planIcons[planId]
                            const isCurrent = planId === currentPlanId
                            const isPopular = 'popular' in plan && plan.popular

                            return (
                                <div
                                    key={planId}
                                    className={`${styles.planCard} ${isCurrent ? styles.current : ''} ${isPopular ? styles.popular : ''}`}
                                >
                                    {isPopular && <div className={styles.popularBadge}>Most Popular</div>}

                                    <div className={styles.planHeader}>
                                        <div className={styles.planIconSmall}>
                                            <Icon size={20} />
                                        </div>
                                        <h3 className={styles.planName}>{plan.name}</h3>
                                        <p className={styles.planDescription}>{plan.description}</p>
                                    </div>

                                    <div className={styles.planPrice}>
                                        {price === 0 ? (
                                            <span className={styles.priceAmount}>Free</span>
                                        ) : (
                                            <>
                                                <span className={styles.priceAmount}>
                                                    {CURRENCIES[currency].symbol}{price.toLocaleString()}
                                                </span>
                                                <span className={styles.pricePeriod}>
                                                    /{billingPeriod === 'yearly' ? 'year' : 'month'}
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    <ul className={styles.featuresList}>
                                        {plan.features.map((feature: string, i: number) => (
                                            <li key={i} className={styles.featureItem}>
                                                <Check size={16} className={styles.checkIcon} />
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>

                                    <button
                                        onClick={() => handleUpgrade(planId)}
                                        disabled={isCurrent || isUpgrading}
                                        className={`${styles.planBtn} ${isCurrent ? styles.currentBtn : ''}`}
                                    >
                                        {isUpgrading ? (
                                            <>
                                                <Loader2 size={16} className={styles.spinner} />
                                                Processing...
                                            </>
                                        ) : isCurrent ? (
                                            'Current Plan'
                                        ) : (
                                            'Switch Plan'
                                        )}
                                    </button>
                                </div>
                            )
                        })}
                </div>
            </div>

            {/* FAQ */}
            <div className={styles.faqSection}>
                <h2 className={styles.sectionTitle}>Frequently Asked Questions</h2>
                <div className={styles.faqGrid}>
                    <div className={styles.faqItem}>
                        <h4>Can I change plans anytime?</h4>
                        <p>Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately.</p>
                    </div>
                    <div className={styles.faqItem}>
                        <h4>What payment methods do you accept?</h4>
                        <p>We accept all major credit and debit cards via Stripe's secure payment gateway.</p>
                    </div>
                    <div className={styles.faqItem}>
                        <h4>Is there a refund policy?</h4>
                        <p>Yes, we offer a 14-day money-back guarantee on all paid plans. No questions asked.</p>
                    </div>
                    <div className={styles.faqItem}>
                        <h4>What happens if I exceed my limits?</h4>
                        <p>We'll notify you when you're approaching your limits. You can upgrade anytime to add more capacity.</p>
                    </div>
                </div>
            </div>

            {/* Error Display */}
            {upgradeError && (
                <div className={styles.error} style={{ marginTop: '20px', padding: '16px', background: '#fee2e2', color: '#991b1b', borderRadius: '8px' }}>
                    {upgradeError}
                </div>
            )}
        </div>
    )
}
