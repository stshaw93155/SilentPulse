// Pricing configuration with multi-currency support
export const CURRENCIES = {
    INR: { symbol: '₹', code: 'INR', locale: 'en-IN' },
    USD: { symbol: '$', code: 'USD', locale: 'en-US' },
    EUR: { symbol: '€', code: 'EUR', locale: 'en-EU' },
    GBP: { symbol: '£', code: 'GBP', locale: 'en-GB' },
} as const

export type CurrencyCode = keyof typeof CURRENCIES

// ── Active plan pricing (new Veltra RPS structure) ──
export const PLAN_PRICING = {
    FREE: {
        INR: { monthly: 0, yearly: 0 },
        USD: { monthly: 0, yearly: 0 },
        EUR: { monthly: 0, yearly: 0 },
        GBP: { monthly: 0, yearly: 0 },
    },
    STARTER: {
        INR: { monthly: 799, yearly: 7990 },
        USD: { monthly: 14, yearly: 140 },
        EUR: { monthly: 13, yearly: 130 },
        GBP: { monthly: 11, yearly: 110 },
    },
    FREELANCER: {
        INR: { monthly: 1499, yearly: 14990 },
        USD: { monthly: 24, yearly: 240 },
        EUR: { monthly: 22, yearly: 220 },
        GBP: { monthly: 19, yearly: 190 },
    },
    AGENCY: {
        INR: { monthly: 3499, yearly: 34990 },
        USD: { monthly: 59, yearly: 590 },
        EUR: { monthly: 54, yearly: 540 },
        GBP: { monthly: 47, yearly: 470 },
    },
    PRO_AGENCY: {
        INR: { monthly: 5999, yearly: 59990 },
        USD: { monthly: 99, yearly: 990 },
        EUR: { monthly: 91, yearly: 910 },
        GBP: { monthly: 79, yearly: 790 },
    },
    ENTERPRISE: {
        INR: { monthly: 11999, yearly: 119990 },
        USD: { monthly: 199, yearly: 1990 },
        EUR: { monthly: 183, yearly: 1830 },
        GBP: { monthly: 159, yearly: 1590 },
    },
} as const

export type PlanId = keyof typeof PLAN_PRICING
export type BillingPeriod = 'monthly' | 'yearly'

// Get currency based on country code
export function getCurrencyForCountry(countryCode: string): CurrencyCode {
    const currencyMap: Record<string, CurrencyCode> = {
        IN: 'INR',
        US: 'USD',
        DE: 'EUR', FR: 'EUR', IT: 'EUR', ES: 'EUR', NL: 'EUR',
        BE: 'EUR', AT: 'EUR', PT: 'EUR', IE: 'EUR', FI: 'EUR',
        GR: 'EUR', SK: 'EUR', SI: 'EUR', LT: 'EUR', LV: 'EUR',
        EE: 'EUR', CY: 'EUR', MT: 'EUR', LU: 'EUR',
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
        const res = await fetch('https://ipapi.co/json/', {
            cache: 'force-cache',
            next: { revalidate: 86400 }
        })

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
        console.warn('Country detection failed:', error)
        return 'US'
    }
}

// Client-side hook-friendly function
export function detectCountryFromTimezone(): string {
    if (typeof window === 'undefined') return 'US'

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone

    if (timezone.includes('Kolkata') || timezone.includes('Asia/Calcutta')) {
        return 'IN'
    }

    if (timezone.includes('London') || timezone.includes('Europe/London')) {
        return 'GB'
    }

    if (timezone.includes('Europe/')) {
        const euroCountries = [
            'Berlin', 'Paris', 'Rome', 'Madrid', 'Amsterdam',
            'Brussels', 'Vienna', 'Lisbon', 'Dublin', 'Helsinki'
        ]
        if (euroCountries.some(city => timezone.includes(city))) {
            return 'DE'
        }
    }

    return 'US'
}

// ── Plan features for display on pricing page ──
export const PLAN_FEATURES = {
    FREE: {
        name: 'Free',
        description: 'Taste the product — zero cost, zero risk',
        features: [
            '2 websites monitored',
            'Check every 10 minutes',
            'SSL check — weekly only',
            'Email alert — 1/day max',
            '3 days data history',
            'Dashboard access',
        ],
        notIncluded: ['Broken link scans', 'DNS monitoring', 'PDF reports', 'Public status page'],
    },
    STARTER: {
        name: 'Starter',
        description: 'For freelancers starting out',
        features: [
            '5 websites monitored',
            'Check every 5 minutes',
            'Broken link scan — 1/month, 25 pages',
            'PDF reports — 2/month included',
            'SSL checks — weekly',
            'DNS monitoring',
            'Email + Discord alerts — 3/day',
            '14 days data history',
            'Public status page',
        ],
        notIncluded: ['Deep site crawl', 'White-label reports'],
        overage: 'Extra scan ₹99 · Extra PDF ₹49',
    },
    FREELANCER: {
        name: 'Freelancer',
        description: 'For active freelancers managing client sites',
        features: [
            '15 websites monitored',
            'Check every 1 minute',
            'Broken link scans — 5/month, 75 pages each',
            'PDF reports — 10/month included',
            'SSL + DNS checks — daily',
            'All alert channels — 5/day',
            '30 days data history',
            'Public status page',
        ],
        notIncluded: ['Deep site crawl', 'White-label reports'],
        overage: 'Extra scan ₹149 · Extra PDF ₹49',
    },
    AGENCY: {
        name: 'Agency',
        description: 'For agencies managing client portfolios',
        features: [
            '40 websites monitored',
            'Check every 1 minute',
            'Broken link scans — 20/month, 150 pages each',
            'PDF reports — unlimited',
            'SSL + DNS — daily',
            'All alert channels — 8/day',
            '90 days data history',
            'Deep site crawl — up to 150 pages',
            'White-label reports',
            'Analytics dashboard',
        ],
        overage: 'Extra site ₹79/mo · Extra scan ₹199',
    },
    PRO_AGENCY: {
        name: 'Pro Agency',
        description: 'For high-frequency, high-stakes monitoring',
        features: [
            '80 websites monitored',
            'Check every 30 seconds',
            'Broken link scans — 50/month, 250 pages each',
            'PDF reports — unlimited',
            'SSL + DNS — daily',
            'All alerts — 10/day',
            '6 months data history',
            'Deep site crawl — 250 pages',
            'White-label + branded reports',
            'Analytics + CDN detection',
            'Apdex performance score',
            'Priority support',
        ],
        overage: 'Extra site ₹69/mo · Extra scan ₹249',
    },
    ENTERPRISE: {
        name: 'Enterprise',
        description: 'Custom volume — contact to activate',
        features: [
            '150+ websites (custom)',
            'Check every 30 seconds',
            'Custom broken link scan volume',
            'PDF reports — unlimited',
            '1 year data history',
            'Deep site crawl — 250 pages',
            'White-label everything',
            'All analytics + Apdex + CDN',
            'Priority support + dedicated Slack',
            'SLA guarantee (contractual)',
            'Custom integrations',
            'Annual invoice available',
        ],
        notIncluded: [],
    },
} as const
