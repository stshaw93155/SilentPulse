export type PlanTier = 'FREE' | 'STARTER' | 'BETA' | 'SOLO' | 'FREELANCER' | 'AGENCY' | 'PRO_AGENCY' | 'ENTERPRISE'

export type AlertType = 'downtime' | 'recovery' | 'slow_response' | 'broken_links' | 'digest'
export type CrawlFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly'

export interface PlanFeatures {
    maxWebsites: number
    checkInterval: number // in minutes (fractional allowed: 0.5 = 30 seconds)
    maxPagesPerCrawl: number
    crawlFrequency: CrawlFrequency
    manualScanLimit: number // max manual scans per window (-1 = unlimited)
    manualScanWindowHours: number // time window in hours for manual scan limit
    dataRetention: number // in days
    emailLimit: number // max emails per day per user
    alertTypes: AlertType[] // which alert types are allowed
    features: string[]
    price?: number // in INR (0 for free)
    duration?: number // in days (for BETA plan)
}

export const PLAN_LIMITS: Record<PlanTier, PlanFeatures> = {
    // ── Legacy plans (kept for backward-compat, not shown publicly) ──
    FREE: {
        maxWebsites: 1,
        checkInterval: 5,
        maxPagesPerCrawl: 10,
        crawlFrequency: 'weekly',
        manualScanLimit: 1,
        manualScanWindowHours: 720, // 1 per month
        dataRetention: 1,
        emailLimit: 0,
        alertTypes: [],
        features: ['dashboard_only'],
        price: 0,
    },
    BETA: {
        maxWebsites: 5,
        checkInterval: 5,
        maxPagesPerCrawl: 50,
        crawlFrequency: 'weekly',
        manualScanLimit: 1,
        manualScanWindowHours: 720, // 30 days
        dataRetention: 30,
        emailLimit: 1,
        alertTypes: ['digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports'],
        price: 0,
        duration: 30,
    },
    SOLO: {
        maxWebsites: 3,
        checkInterval: 5,
        maxPagesPerCrawl: 25,
        crawlFrequency: 'weekly',
        manualScanLimit: 1,
        manualScanWindowHours: 720, // 30 days
        dataRetention: 7,
        emailLimit: 1,
        alertTypes: ['digest'],
        features: ['email_alerts', 'broken_links'],
        price: 399,
    },

    // ── Active plans (shown on pricing page) ──
    STARTER: {
        maxWebsites: 3,
        checkInterval: 5, // Every 5 min
        maxPagesPerCrawl: 25,
        crawlFrequency: 'weekly',
        manualScanLimit: 1,
        manualScanWindowHours: 720, // 1 per month
        dataRetention: 14,
        emailLimit: 2,
        alertTypes: ['downtime', 'digest'],
        features: ['email_alerts', 'broken_links'],
        price: 399,
    },
    FREELANCER: {
        maxWebsites: 10,
        checkInterval: 1, // Every 1 min
        maxPagesPerCrawl: 50,
        crawlFrequency: 'weekly',
        manualScanLimit: 2,
        manualScanWindowHours: 24, // 2 per day
        dataRetention: 30,
        emailLimit: 4,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all'],
        price: 799,
    },
    AGENCY: {
        maxWebsites: 30,
        checkInterval: 1, // Every 1 min
        maxPagesPerCrawl: 100,
        crawlFrequency: 'weekly',
        manualScanLimit: 2,
        manualScanWindowHours: 1, // 2 per hour
        dataRetention: 90,
        emailLimit: 6,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links', 'digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'white_label'],
        price: 1999,
    },
    PRO_AGENCY: {
        maxWebsites: 75,
        checkInterval: 0.5, // Every 30 sec
        maxPagesPerCrawl: 150,
        crawlFrequency: 'biweekly',
        manualScanLimit: -1, // Unlimited
        manualScanWindowHours: 24,
        dataRetention: 180,
        emailLimit: 8,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links', 'digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'white_label', 'priority_support'],
        price: 3999,
    },
    ENTERPRISE: {
        maxWebsites: 150,
        checkInterval: 0.5, // Every 30 sec
        maxPagesPerCrawl: 250,
        crawlFrequency: 'monthly',
        manualScanLimit: -1, // Unlimited
        manualScanWindowHours: 24,
        dataRetention: 365,
        emailLimit: 10,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links', 'digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'white_label', 'priority_support', 'sla'],
        price: 6999,
    },
}

// Crawl frequency in hours
export const CRAWL_FREQUENCY_HOURS: Record<CrawlFrequency, number> = {
    daily: 24,
    weekly: 168, // 7 days
    biweekly: 336, // 14 days (twice per month)
    monthly: 720, // 30 days
}

// Get crawl frequency hours for a plan
export function getCrawlFrequencyHours(plan: PlanTier): number {
    const frequency = PLAN_LIMITS[plan].crawlFrequency
    return CRAWL_FREQUENCY_HOURS[frequency] || CRAWL_FREQUENCY_HOURS.weekly
}

// Check if user can send email based on plan limits
export function canSendAlertType(planTier: PlanTier, alertType: AlertType): boolean {
    const allowedTypes = PLAN_LIMITS[planTier].alertTypes
    return allowedTypes.includes(alertType)
}

// Get plan display name
export function getPlanDisplayName(plan: PlanTier): string {
    const names: Record<PlanTier, string> = {
        FREE: 'Free',
        STARTER: 'Starter',
        BETA: 'Beta Tester',
        SOLO: 'Solo',
        FREELANCER: 'Freelancer',
        AGENCY: 'Agency',
        PRO_AGENCY: 'Pro Agency',
        ENTERPRISE: 'Enterprise',
    }
    return names[plan] || plan
}
