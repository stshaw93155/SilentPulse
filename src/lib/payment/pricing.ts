// Pricing configuration with multi-currency support
export const CURRENCIES = {
    INR: { symbol: '₹', code: 'INR', locale: 'en-IN' },
    USD: { symbol: '$', code: 'USD', locale: 'en-US' },
    EUR: { symbol: '€', code: 'EUR', locale: 'en-EU' },
    GBP: { symbol: '£', code: 'GBP', locale: 'en-GB' },
} as const

export type CurrencyCode = keyof typeof CURRENCIES

export const PLAN_PRICING = {
    FREE: {
        INR: { monthly: 0, yearly: 0 },
        USD: { monthly: 0, yearly: 0 },
        EUR: { monthly: 0, yearly: 0 },
        GBP: { monthly: 0, yearly: 0 },
    },
    STARTER: {
        INR: { monthly: 499, yearly: 4990 },
        USD: { monthly: 9, yearly: 90 },
        EUR: { monthly: 8, yearly: 80 },
        GBP: { monthly: 7, yearly: 70 },
    },
    BETA: {
        INR: { monthly: 0, yearly: 0 },
        USD: { monthly: 0, yearly: 0 },
        EUR: { monthly: 0, yearly: 0 },
        GBP: { monthly: 0, yearly: 0 },
    },
    SOLO: {
        INR: { monthly: 399, yearly: 3990 }, // ~10 months for yearly
        USD: { monthly: 5, yearly: 50 },
        EUR: { monthly: 5, yearly: 50 },
        GBP: { monthly: 4, yearly: 40 },
    },
    FREELANCER: {
        INR: { monthly: 799, yearly: 7990 },
        USD: { monthly: 10, yearly: 100 },
        EUR: { monthly: 9, yearly: 90 },
        GBP: { monthly: 8, yearly: 80 },
    },
    AGENCY: {
        INR: { monthly: 1999, yearly: 19990 },
        USD: { monthly: 25, yearly: 250 },
        EUR: { monthly: 23, yearly: 230 },
        GBP: { monthly: 20, yearly: 200 },
    },
    PRO_AGENCY: {
        INR: { monthly: 3999, yearly: 39990 },
        USD: { monthly: 50, yearly: 500 },
        EUR: { monthly: 45, yearly: 450 },
        GBP: { monthly: 40, yearly: 400 },
    },
    ENTERPRISE: {
        INR: { monthly: 6999, yearly: 69990 },
        USD: { monthly: 90, yearly: 900 },
        EUR: { monthly: 80, yearly: 800 },
        GBP: { monthly: 70, yearly: 700 },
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
    const plan = PLAN_PRICING[planId as keyof typeof PLAN_PRICING]
    // @ts-ignore - Indexing complexity
    return plan[billingPeriod][currency]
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

        // Check if response is OK and is JSON
        if (!res.ok) {
            console.warn('IP detection API returned error:', res.status)
            return 'US'
        }

        const contentType = res.headers.get('content-type')
        if (!contentType || !contentType.includes('application/json')) {
            console.warn('IP detection API returned non-JSON response')
            return 'US'
        }

        const data = await res.json()
        return data.country_code || 'US'
    } catch (error) {
        // Default to US if detection fails
        console.warn('Country detection failed:', error)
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
        description: 'For hobby projects',
        features: [
            '1 website',
            'Uptime checks every 5 min',
            'Weekly broken link scans',
            'Dashboard alerts only',
            '24h data retention',
        ],
        notIncluded: ['Email alerts', 'PDF Reports', 'Status pages'],
    },
    STARTER: {
        name: 'Starter',
        description: 'For small projects',
        features: [
            '5 websites',
            'Uptime checks every 2 min',
            '30 pages per crawl',
            'Weekly broken link scans',
            'Email alerts',
            '14 days data retention',
        ],
        notIncluded: ['PDF Reports', 'Priority support'],
    },
    BETA: {
        name: 'Beta Tester',
        description: 'Exclusive launch access',
        popular: false,
        features: [
            '5 websites',
            'Uptime checks every 3 min',
            '50 pages per crawl',
            'Weekly broken link scans',
            'Daily digest email',
            '30 days data retention',
        ],
        notIncluded: ['Real-time alerts', 'Priority support'],
    },
    SOLO: {
        name: 'Solo',
        description: 'For personal portfolios',
        features: [
            '3 websites',
            'Uptime checks every 3 min',
            '25 pages per crawl',
            'Weekly broken link scans',
            'Daily digest email',
            '7 days data retention',
        ],
        notIncluded: ['Real-time alerts', 'PDF Reports'],
    },
    FREELANCER: {
        name: 'Freelancer',
        description: 'For freelancers & devs',
        popular: true,
        features: [
            '10 websites',
            'Uptime checks every 1 min',
            '50 pages per crawl',
            'Weekly broken link scans',
            'Real-time email alerts',
            'PDF Reports',
            '30 days data retention',
        ],
        notIncluded: ['White-label reports', 'Priority support'],
    },
    AGENCY: {
        name: 'Agency',
        description: 'For small agencies',
        features: [
            '30 websites',
            'Uptime checks every 1 min',
            '100 pages per crawl',
            'Weekly broken link scans',
            'Advanced alerts',
            'White-label reports',
            '90 days data retention',
        ],
        notIncluded: ['SLA Guarantee', 'Dedicated manager'],
    },
    PRO_AGENCY: {
        name: 'Pro Agency',
        description: 'For growing agencies',
        features: [
            '75 websites',
            'Uptime checks every 30 sec',
            '150 pages per crawl',
            'Bi-weekly broken link scans',
            'Priority support',
            'White-label reports',
            '180 days data retention',
        ],
        notIncluded: ['SLA Guarantee'],
    },
    ENTERPRISE: {
        name: 'Enterprise',
        description: 'For large organizations',
        features: [
            '150 websites',
            'Uptime checks every 30 sec',
            '200 pages per crawl',
            'Monthly broken link scans',
            'All features included',
            'SLA Guarantee',
            '1 year data retention',
        ],
        notIncluded: [],
    },
} as const
