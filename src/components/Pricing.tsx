'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Check, X, ArrowRight, ShieldCheck, Zap } from 'lucide-react'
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

// Annual savings (2 months free = ~16.7%)
const ANNUAL_SAVINGS: Partial<Record<PlanId, { inr: number; label: string }>> = {
    STARTER: { inr: 1598, label: 'Save ₹1,598' },
    FREELANCER: { inr: 2998, label: 'Save ₹2,998' },
    AGENCY: { inr: 6998, label: 'Save ₹6,998' },
    PRO_AGENCY: { inr: 11998, label: 'Save ₹11,998' },
    ENTERPRISE: { inr: 23998, label: 'Save ₹23,998' },
}

// Per-plan display config
const planDisplayConfig: Record<PlanId, {
    cta: string
    popular: boolean
    ctaHref: string
    highlight?: string   // short one-liner above the price
}> = {
    FREE: { cta: 'Start Free', popular: false, ctaHref: '/signup', highlight: 'No card needed' },
    STARTER: { cta: 'Get Started', popular: false, ctaHref: '/signup?plan=starter', highlight: 'Best for freelancers starting out' },
    FREELANCER: { cta: 'Get Started', popular: false, ctaHref: '/signup?plan=freelancer', highlight: 'Manage up to 15 client sites' },
    AGENCY: { cta: 'Start Protecting', popular: true, ctaHref: '/signup?plan=agency', highlight: 'Most popular for agencies' },
    PRO_AGENCY: { cta: 'Get Pro Access', popular: false, ctaHref: '/signup?plan=pro', highlight: '30-sec checks · 80 sites' },
    ENTERPRISE: { cta: 'Contact to Activate', popular: false, ctaHref: '/support', highlight: 'Must contact us to activate' },
}

const displayedPlans: PlanId[] = ['FREE', 'STARTER', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE']

export default function Pricing() {
    const [isYearly, setIsYearly] = useState(false)
    const [currency, setCurrency] = useState<CurrencyCode | null>(null)
    const billingPeriod: BillingPeriod = isYearly ? 'yearly' : 'monthly'

    useEffect(() => {
        const countryCode = detectCountryFromTimezone()
        setCurrency(getCurrencyForCountry(countryCode))
    }, [])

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
                    <span className={styles.badge}>
                        <ShieldCheck size={13} style={{ display: 'inline', marginRight: 5 }} />
                        Revenue Protection Plans
                    </span>
                    <h2 className={styles.title}>
                        Pay for protection,
                        <span className={styles.titleGradient}> not for monitoring</span>
                    </h2>
                    <p className={styles.subtitle}>
                        Plans structured so heavy VPS features (crawls, PDFs, 30-sec checks) are gated behind tiers that justify the infrastructure cost.
                    </p>

                    {/* Annual/Monthly toggle */}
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
                            <span className={styles.toggleSave}>Save 2 months</span>
                        </button>
                    </div>
                </motion.div>

                <div className={styles.grid}>
                    {displayedPlans.map((planId, index) => {
                        const plan = PLAN_FEATURES[planId]
                        const config = planDisplayConfig[planId]
                        const price = PLAN_PRICING[planId][displayCurrency][billingPeriod]
                        const yearlyPrice = PLAN_PRICING[planId][displayCurrency]['yearly']
                        const monthlyEquivalent = isYearly ? Math.floor(yearlyPrice / 12) : price
                        const savingsInfo = ANNUAL_SAVINGS[planId]
                        const isEnterprise = planId === 'ENTERPRISE'

                        return (
                            <motion.div
                                key={planId}
                                className={`${styles.plan} ${config.popular ? styles.planPopular : ''}`}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-50px' }}
                                transition={{ duration: 0.45, delay: index * 0.07, ease: 'easeOut' }}
                                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                            >
                                {config.popular && (
                                    <div className={styles.popularBadge}>
                                        <Zap size={12} style={{ display: 'inline', marginRight: 4 }} />
                                        Most Popular
                                    </div>
                                )}

                                <div className={styles.planHeader}>
                                    <h3 className={styles.planName}>{plan.name}</h3>
                                    {config.highlight && (
                                        <p className={styles.planHighlight}>{config.highlight}</p>
                                    )}
                                    <p className={styles.planDescription}>{plan.description}</p>
                                </div>

                                {/* Price */}
                                <div className={styles.priceWrapper}>
                                    {isEnterprise ? (
                                        <span className={styles.priceCustom}>Custom</span>
                                    ) : monthlyEquivalent === 0 ? (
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

                                {/* Annual billing note */}
                                {isYearly && yearlyPrice > 0 && !isEnterprise && (
                                    <p className={styles.yearlyNote}>
                                        Billed {CURRENCIES[displayCurrency].symbol}{yearlyPrice.toLocaleString()}/year
                                        {savingsInfo && displayCurrency === 'INR' && (
                                            <span className={styles.savingsBadge}>{savingsInfo.label}</span>
                                        )}
                                    </p>
                                )}

                                {/* Features */}
                                <ul className={styles.features}>
                                    {plan.features.map((feature: string, i: number) => (
                                        <li key={i} className={styles.feature}>
                                            <Check size={15} className={styles.featureIcon} />
                                            {feature}
                                        </li>
                                    ))}
                                    {/* Show NOT included items (greyed out) */}
                                    {'notIncluded' in plan && ((plan as unknown as { notIncluded: string[] }).notIncluded).map((feature: string, i: number) => (
                                        <li key={`no-${i}`} className={`${styles.feature} ${styles.featureNo}`}>
                                            <X size={14} className={styles.featureIconNo} />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>

                                {/* Overage note */}
                                {'overage' in plan && (plan as { overage?: string }).overage && (
                                    <p className={styles.overageNote}>
                                        Extra usage: {(plan as { overage?: string }).overage}
                                    </p>
                                )}

                                <motion.div whileTap={{ scale: 0.97 }}>
                                    <Link
                                        href={config.ctaHref}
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

                {/* Rate limit transparency note */}
                <motion.div
                    className={styles.rateNote}
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                >
                    <ShieldCheck size={14} />
                    <span>
                        <strong>Fair use enforced:</strong> Crawl scans, PDF generation, and check frequency are hard-capped per plan — so no single user can spike the infrastructure. Enterprise limits are agreed per contract.
                    </span>
                </motion.div>

                <motion.p
                    className={styles.guarantee}
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                >
                    <ShieldCheck size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }} />
                    14-day money-back guarantee &nbsp;·&nbsp; Cancel anytime &nbsp;·&nbsp; Setup in 2 minutes
                </motion.p>
            </div>
        </section>
    )
}
