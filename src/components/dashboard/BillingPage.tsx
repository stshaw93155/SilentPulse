'use client'

import { useState, useEffect } from 'react'
import { Check, Zap, Crown, Building2, CreditCard } from 'lucide-react'
import styles from './BillingPage.module.css'
import {
    PLAN_FEATURES,
    PLAN_PRICING,
    CURRENCIES,
    getCurrencyForCountry,
    detectCountryFromTimezone,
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
    STARTER: Zap,
    PRO: Crown,
    AGENCY: Building2,
    ENTERPRISE: Building2,
}

export default function BillingPage({ user }: { user: UserData | null }) {
    const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly')
    const [currency, setCurrency] = useState<CurrencyCode>('INR')
    const [isUpgrading, setIsUpgrading] = useState(false)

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
        // Redirect to pricing page for payment
        window.location.href = '/pricing'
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
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Billing Cycle</span>
                        <span className={styles.statValue}>
                            {user.planTier === 'FREE' ? 'Free Forever' : 'Monthly'}
                        </span>
                    </div>
                </div>

                {user.planTier !== 'FREE' && (
                    <div className={styles.paymentMethod}>
                        <CreditCard size={20} />
                        <span>UPI Payment</span>
                    </div>
                )}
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
                            <span className={styles.saveBadge}>Save 17%</span>
                        </button>
                    </div>
                </div>

                <div className={styles.plansGrid}>
                    {(Object.keys(PLAN_FEATURES) as PlanId[]).map(planId => {
                        const isCurrent = planId === currentPlanId
                        const plan = PLAN_FEATURES[planId]
                        const price = PLAN_PRICING[planId][billingPeriod][currency]
                        const Icon = planIcons[planId]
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
                                    {plan.features.map((feature, i) => (
                                        <li key={i} className={styles.featureItem}>
                                            <Check size={16} className={styles.checkIcon} />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>

                                <button
                                    className={`${styles.planBtn} ${isCurrent ? styles.currentBtn : ''}`}
                                    disabled={isCurrent || isUpgrading}
                                    onClick={() => handleUpgrade(planId)}
                                >
                                    {isCurrent ? 'Current Plan' : planId === 'FREE' ? 'Downgrade' : 'Upgrade'}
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
                        <p>We accept UPI and bank transfers for Indian customers, and international payments via card.</p>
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
        </div>
    )
}
