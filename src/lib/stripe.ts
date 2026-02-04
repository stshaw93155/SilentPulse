import Stripe from 'stripe'

if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not defined in environment variables')
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2026-01-28.clover',
    typescript: true,
})

// Price IDs for each plan (will be set from Stripe dashboard)
export const STRIPE_PRICES = {
    SOLO: {
        monthly: process.env.STRIPE_PRICE_SOLO_MONTHLY || '',
        yearly: process.env.STRIPE_PRICE_SOLO_YEARLY || '',
    },
    FREELANCER: {
        monthly: process.env.STRIPE_PRICE_FREELANCER_MONTHLY || '',
        yearly: process.env.STRIPE_PRICE_FREELANCER_YEARLY || '',
    },
    AGENCY: {
        monthly: process.env.STRIPE_PRICE_AGENCY_MONTHLY || '',
        yearly: process.env.STRIPE_PRICE_AGENCY_YEARLY || '',
    },
    PRO_AGENCY: {
        monthly: process.env.STRIPE_PRICE_PRO_AGENCY_MONTHLY || '',
        yearly: process.env.STRIPE_PRICE_PRO_AGENCY_YEARLY || '',
    },
    ENTERPRISE: {
        monthly: process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY || '',
        yearly: process.env.STRIPE_PRICE_ENTERPRISE_YEARLY || '',
    },
}

export function getPriceId(planId: string, billingPeriod: 'monthly' | 'yearly'): string | null {
    const prices = STRIPE_PRICES[planId as keyof typeof STRIPE_PRICES]
    if (!prices) return null
    return prices[billingPeriod] || null
}
