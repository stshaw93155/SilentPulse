'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Check, ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import styles from './Pricing.module.css'
import {
    PLAN_PRICING,
    PLAN_FEATURES,
    CURRENCIES,
    getCurrencyForCountry,
    detectCountryFromTimezone,
    type CurrencyCode,
    type PlanId,
    type BillingPeriod,
} from '@/lib/payment/pricing'

// Plan display configuration (features are from centralized pricing.ts)
const planDisplayConfig: Record<PlanId, { cta: string; popular: boolean }> = {
    FREE: { cta: 'Start Free', popular: false },
    STARTER: { cta: 'Get Started', popular: false },
    BETA: { cta: 'Join Beta', popular: false },
    SOLO: { cta: 'Get Started', popular: false },
    FREELANCER: { cta: 'Start Trial', popular: true },
    AGENCY: { cta: 'Start Trial', popular: false },
    PRO_AGENCY: { cta: 'Contact Sales', popular: false },
    ENTERPRISE: { cta: 'Contact Sales', popular: false },
}

// Show all plans on the landing page
const displayedPlans: PlanId[] = ['BETA', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE']

export default function Pricing() {
    const [isYearly, setIsYearly] = useState(false)
    const [currency, setCurrency] = useState<CurrencyCode | null>(null)
    const billingPeriod: BillingPeriod = isYearly ? 'yearly' : 'monthly'

    useEffect(() => {
        // Detect currency from timezone on client side
        const countryCode = detectCountryFromTimezone()
        setCurrency(getCurrencyForCountry(countryCode))
    }, [])

    // Use detected currency or fallback to INR (prevents flash)
    const displayCurrency = currency || 'INR'

    return (
        <section id="pricing" className={styles.pricing}>
            <div className={styles.container}>
                <motion.div
                    className={styles.header}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 0.5 }}
                >
                    <span className={styles.badge}>Pricing</span>
                    <h2 className={styles.title}>
                        Simple, transparent
                        <span className={styles.titleGradient}> pricing</span>
                    </h2>
                    <p className={styles.subtitle}>
                        70-80% cheaper than competitors. No hidden fees. Cancel anytime.
                    </p>

                    <div className={styles.toggle}>
                        <button
                            className={`${styles.toggleBtn} ${!isYearly ? styles.toggleActive : ''}`}
                            onClick={() => setIsYearly(false)}
                        >
                            Monthly
                        </button>
                        <button
                            className={`${styles.toggleBtn} ${isYearly ? styles.toggleActive : ''}`}
                            onClick={() => setIsYearly(true)}
                        >
                            Yearly
                            <span className={styles.toggleSave}>Save 17%</span>
                        </button>
                    </div>
                </motion.div>

                <div className={styles.grid}>
                    {displayedPlans.map((planId, index) => {
                        const plan = PLAN_FEATURES[planId]
                        const config = planDisplayConfig[planId]
                        // Access via plan -> currency -> period
                        const price = PLAN_PRICING[planId][displayCurrency][billingPeriod]
                        const yearlyPrice = PLAN_PRICING[planId][displayCurrency]['yearly']
                        const monthlyEquivalent = isYearly ? Math.floor(yearlyPrice / 12) : price

                        return (
                            <motion.div
                                key={planId}
                                className={`${styles.plan} ${config.popular ? styles.planPopular : ''}`}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-50px' }}
                                transition={{
                                    duration: 0.45,
                                    delay: index * 0.07,
                                    ease: 'easeOut',
                                }}
                                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                            >
                                {config.popular && (
                                    <div className={styles.popularBadge}>Most Popular</div>
                                )}

                                <div className={styles.planHeader}>
                                    <h3 className={styles.planName}>{plan.name}</h3>
                                    <p className={styles.planDescription}>{plan.description}</p>
                                </div>

                                <div className={styles.priceWrapper}>
                                    {price === 0 ? (
                                        <span className={styles.priceAmount}>Free</span>
                                    ) : (
                                        <>
                                            <span className={styles.priceCurrency}>{CURRENCIES[displayCurrency].symbol}</span>
                                            <span className={styles.priceAmount}>
                                                {monthlyEquivalent.toLocaleString()}
                                            </span>
                                            <span className={styles.pricePeriod}>/month</span>
                                        </>
                                    )}
                                </div>

                                {isYearly && yearlyPrice > 0 && (
                                    <p className={styles.yearlyNote}>
                                        Billed {CURRENCIES[displayCurrency].symbol}{yearlyPrice.toLocaleString()}/year
                                    </p>
                                )}

                                <ul className={styles.features}>
                                    {plan.features.map((feature: string, i: number) => (
                                        <li key={i} className={styles.feature}>
                                            <Check size={16} className={styles.featureIcon} />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>

                                <motion.div whileTap={{ scale: 0.97 }}>
                                    <Link
                                        href={price === 0 ? '/signup' : '/signup?plan=' + plan.name.toLowerCase()}
                                        className={`${styles.planCta} ${config.popular ? styles.planCtaPopular : ''}`}
                                    >
                                        {config.cta}
                                        <ArrowRight size={16} />
                                    </Link>
                                </motion.div>
                            </motion.div>
                        )
                    })}
                </div>

                <motion.p
                    className={styles.guarantee}
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                >
                    ✨ 14-day money-back guarantee • No credit card required for beta access
                </motion.p>
            </div>
        </section>
    )
}
