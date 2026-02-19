export type PlanTier = 'FREE' | 'STARTER' | 'BETA' | 'SOLO' | 'FREELANCER' | 'AGENCY' | 'PRO_AGENCY' | 'ENTERPRISE'

export type AlertType = 'downtime' | 'recovery' | 'slow_response' | 'broken_links' | 'digest'
export type CrawlFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly'

export interface PlanFeatures {
    maxWebsites: number
    checkInterval: number // in minutes (fractional allowed: 0.5 = 30 seconds)
    maxPagesPerCrawl: number
    crawlFrequency: CrawlFrequency
    dataRetention: number // in days
    emailLimit: number // max emails per day per user
    alertTypes: AlertType[] // which alert types are allowed
    features: string[]
    price?: number // in INR (0 for free)
    duration?: number // in days (for BETA plan)
}

export const PLAN_LIMITS: Record<PlanTier, PlanFeatures> = {
    FREE: {
        maxWebsites: 1,
        checkInterval: 5, // 5 minutes - safe for infrastructure
        maxPagesPerCrawl: 0, // no broken link scanning
        crawlFrequency: 'weekly',
        dataRetention: 1, // 24 hours
        emailLimit: 0, // no email alerts
        alertTypes: [], // dashboard only
        features: ['dashboard_only'],
        price: 0,
    },
    STARTER: {
        maxWebsites: 5,
        checkInterval: 2, // 2 minutes
        maxPagesPerCrawl: 30,
        crawlFrequency: 'weekly',
        dataRetention: 14, // days
        emailLimit: 2,
        alertTypes: ['digest', 'downtime'],
        features: ['email_alerts', 'broken_links'],
        price: 499,
    },
    BETA: {
        maxWebsites: 5,
        checkInterval: 5, // 5 minutes - safe beta tier (was 3)
        maxPagesPerCrawl: 50,
        crawlFrequency: 'weekly',
        dataRetention: 30, // days
        emailLimit: 1, // digest only to save quota
        alertTypes: ['digest'], // daily summary email  
        features: ['email_alerts', 'broken_links', 'pdf_reports'],
        price: 0,
        duration: 30, // 30-day trial
    },
    SOLO: {
        maxWebsites: 3,
        checkInterval: 3, // 3 minutes
        maxPagesPerCrawl: 25,
        crawlFrequency: 'weekly',
        dataRetention: 7, // days
        emailLimit: 1, // digest only
        alertTypes: ['digest'],
        features: ['email_alerts', 'broken_links'],
        price: 399,
    },
    FREELANCER: {
        maxWebsites: 10,
        checkInterval: 1, // 1 minute - first tier with real-time alerts
        maxPagesPerCrawl: 50,
        crawlFrequency: 'weekly',
        dataRetention: 30, // days
        emailLimit: 4,
        alertTypes: ['downtime', 'recovery', 'slow_response'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all'],
        price: 799,
    },
    AGENCY: {
        maxWebsites: 30,
        checkInterval: 1, // 1 minute
        maxPagesPerCrawl: 100,
        crawlFrequency: 'weekly',
        dataRetention: 90, // days
        emailLimit: 6,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'white_label', 'priority_support'],
        price: 1999,
    },
    PRO_AGENCY: {
        maxWebsites: 75,
        checkInterval: 0.5, // 30 seconds
        maxPagesPerCrawl: 150,
        crawlFrequency: 'biweekly',
        dataRetention: 180, // days
        emailLimit: 8,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links', 'digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'white_label', 'priority_support'],
        price: 3999,
    },
    ENTERPRISE: {
        maxWebsites: 150,
        checkInterval: 0.5, // 30 seconds - only for Enterprise (₹6,999)
        maxPagesPerCrawl: 200,
        crawlFrequency: 'monthly',
        dataRetention: 365, // 1 year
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
