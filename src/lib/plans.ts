// Plan limits configuration
export const PLAN_LIMITS = {
    FREE: {
        maxWebsites: 1,
        checkInterval: 30, // minutes
        maxPagesPerCrawl: 50,
        crawlFrequency: 'weekly', // once per week
        dataRetention: 7, // days
        features: ['email_alerts'],
    },
    STARTER: {
        maxWebsites: 5,
        checkInterval: 5, // minutes
        maxPagesPerCrawl: 100,
        crawlFrequency: 'daily', // once per day
        dataRetention: 30, // days
        features: ['email_alerts', 'slack_alerts', 'status_page'],
    },
    PRO: {
        maxWebsites: 20,
        checkInterval: 1, // minutes
        maxPagesPerCrawl: 500,
        crawlFrequency: 'continuous', // every 12 hours
        dataRetention: 90, // days
        features: ['email_alerts', 'slack_alerts', 'sms_alerts', 'status_page', 'ssl_monitoring', 'multi_region', 'reports'],
    },
    AGENCY: {
        maxWebsites: 100,
        checkInterval: 1, // minutes
        maxPagesPerCrawl: 1000,
        crawlFrequency: 'continuous', // every 6 hours
        dataRetention: 365, // days
        features: ['email_alerts', 'slack_alerts', 'sms_alerts', 'status_page', 'ssl_monitoring', 'multi_region', 'reports', 'white_label', 'api_access', 'team_users'],
    },
    ENTERPRISE: {
        maxWebsites: 1000,
        checkInterval: 1, // minutes (technically 30s but cron is 1m)
        maxPagesPerCrawl: 5000,
        crawlFrequency: 'continuous', // every 6 hours
        dataRetention: 9999, // unlimited
        features: ['all_features', 'dedicated_infrastructure'],
    },
} as const

export type PlanTier = keyof typeof PLAN_LIMITS

// Pricing configuration
export const PRICING = {
    FREE: { monthly: 0, yearly: 0 },
    STARTER: { monthly: 9, yearly: 90 },
    PRO: { monthly: 19, yearly: 190 },
    AGENCY: { monthly: 49, yearly: 490 },
    ENTERPRISE: { monthly: 99, yearly: 990 }, // Legacy object, using lib/pricing.ts for display
} as const

// Crawl frequency in hours
export const CRAWL_FREQUENCY_HOURS = {
    weekly: 168, // 7 days
    daily: 24,
    continuous: 12, // for PRO
    continuous_agency: 6, // for AGENCY/ENTERPRISE
} as const

// Get crawl hours based on plan
export function getCrawlFrequencyHours(plan: PlanTier): number {
    const frequency = PLAN_LIMITS[plan].crawlFrequency
    if (frequency === 'continuous' && (plan === 'AGENCY' || plan === 'ENTERPRISE')) {
        return CRAWL_FREQUENCY_HOURS.continuous_agency
    }
    return CRAWL_FREQUENCY_HOURS[frequency as keyof typeof CRAWL_FREQUENCY_HOURS] || CRAWL_FREQUENCY_HOURS.weekly
}
