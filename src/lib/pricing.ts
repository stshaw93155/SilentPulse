// Pricing configuration with multi-currency support
export const CURRENCIES = {
    INR: { symbol: '₹', code: 'INR', locale: 'en-IN' },
    USD: { symbol: '$', code: 'USD', locale: 'en-US' },
    EUR: { symbol: '€', code: 'EUR', locale: 'en-EU' },
    GBP: { symbol: '£', code: 'GBP', locale: 'en-GB' },
} as const

export type CurrencyCode = keyof typeof CURRENCIES

// Pricing in different currencies
export const PLAN_PRICING = {
    FREE: {
        monthly: { INR: 0, USD: 0, EUR: 0, GBP: 0 },
        yearly: { INR: 0, USD: 0, EUR: 0, GBP: 0 },
    },
    STARTER: {
        monthly: { INR: 499, USD: 9, EUR: 8, GBP: 7 },
        yearly: { INR: 4990, USD: 90, EUR: 80, GBP: 70 },
    },
    PRO: {
        monthly: { INR: 999, USD: 19, EUR: 17, GBP: 15 },
        yearly: { INR: 9990, USD: 190, EUR: 170, GBP: 150 },
    },
    AGENCY: {
        monthly: { INR: 2499, USD: 49, EUR: 45, GBP: 40 },
        yearly: { INR: 24990, USD: 490, EUR: 450, GBP: 400 },
    },
    ENTERPRISE: {
        monthly: { INR: 5999, USD: 99, EUR: 90, GBP: 85 },
        yearly: { INR: 59990, USD: 990, EUR: 900, GBP: 850 },
    },
} as const

export type PlanId = keyof typeof PLAN_PRICING
export type BillingPeriod = 'monthly' | 'yearly'

// Get currency based on country code
export function getCurrencyForCountry(countryCode: string): CurrencyCode {
    const currencyMap: Record<string, CurrencyCode> = {
        // India
        IN: 'INR',
        // USA and territories
        US: 'USD',
        // Europe
        DE: 'EUR', FR: 'EUR', IT: 'EUR', ES: 'EUR', NL: 'EUR',
        BE: 'EUR', AT: 'EUR', PT: 'EUR', IE: 'EUR', FI: 'EUR',
        GR: 'EUR', SK: 'EUR', SI: 'EUR', LT: 'EUR', LV: 'EUR',
        EE: 'EUR', CY: 'EUR', MT: 'EUR', LU: 'EUR',
        // UK
        GB: 'GBP',
    }
    return currencyMap[countryCode] || 'USD'
}

// Get price for a plan in a specific currency
export function getPrice(
    planId: PlanId,
    billingPeriod: BillingPeriod,
    currency: CurrencyCode = 'USD'
): number {
    return PLAN_PRICING[planId][billingPeriod][currency]
}

// Format price with currency symbol
export function formatPrice(
    amount: number,
    currency: CurrencyCode = 'USD'
): string {
    const { symbol } = CURRENCIES[currency]
    return `${symbol}${amount.toLocaleString()}`
}

// Detect user's country from browser/IP (client-side)
export async function detectCountry(): Promise<string> {
    try {
        // Using a free IP geolocation API
        const res = await fetch('https://ipapi.co/json/', {
            cache: 'force-cache',
            next: { revalidate: 86400 } // Cache for 24 hours
        })
        const data = await res.json()
        return data.country_code || 'US'
    } catch {
        // Default to US if detection fails
        return 'US'
    }
}

// Client-side hook-friendly function
export function detectCountryFromTimezone(): string {
    if (typeof window === 'undefined') return 'US'

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone

    // India timezone
    if (timezone.includes('Kolkata') || timezone.includes('Asia/Calcutta')) {
        return 'IN'
    }

    // UK timezones
    if (timezone.includes('London') || timezone.includes('Europe/London')) {
        return 'GB'
    }

    // European timezones
    if (timezone.includes('Europe/')) {
        const euroCountries = [
            'Berlin', 'Paris', 'Rome', 'Madrid', 'Amsterdam',
            'Brussels', 'Vienna', 'Lisbon', 'Dublin', 'Helsinki'
        ]
        if (euroCountries.some(city => timezone.includes(city))) {
            return 'DE' // Default to Germany for EUR
        }
    }

    // Default to US
    return 'US'
}

// Plan features for display
export const PLAN_FEATURES = {
    FREE: {
        name: 'Free',
        description: 'Perfect for getting started',
        features: [
            '1 website',
            'Uptime checks every 30 min',
            '50 pages per crawl',
            'Email alerts',
            '7 days data retention',
        ],
        notIncluded: ['Status pages', 'Slack/Discord alerts', 'SMS alerts'],
    },
    STARTER: {
        name: 'Starter',
        description: 'For small businesses',
        popular: true,
        features: [
            '5 websites',
            'Uptime checks every 5 min',
            '100 pages per crawl',
            'Email + Slack alerts',
            'Public status pages',
            '30 days data retention',
        ],
        notIncluded: ['SMS alerts', 'Multi-region'],
    },
    PRO: {
        name: 'Pro',
        description: 'For growing teams',
        features: [
            '20 websites',
            'Uptime checks every 1 min',
            '500 pages per crawl',
            'All alert channels + SMS',
            'SSL monitoring',
            'Multi-region checks',
            '90 days data retention',
        ],
        notIncluded: [],
    },
    AGENCY: {
        name: 'Agency',
        description: 'For agencies & enterprises',
        features: [
            '100 websites',
            'Uptime checks every 1 min',
            '1000 pages per crawl',
            'All features included',
            'White-label reports',
            'API access',
            'Team members',
            '1 year data retention',
            'Priority support',
        ],
        notIncluded: [],
    },
    ENTERPRISE: {
        name: 'Enterprise',
        description: 'For large scale monitoring',
        features: [
            '1000 websites',
            'Uptime checks every 30 sec',
            '5000 pages per crawl',
            'Dedicated infrastructure',
            'SLA Guarantee',
            'Custom integrations',
            'Account manager',
            'Unlimited data retention',
            '24/7 Phone support',
        ],
        notIncluded: [],
    },
} as const
