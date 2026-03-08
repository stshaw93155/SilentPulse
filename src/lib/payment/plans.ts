export type PlanTier = 'FREE' | 'STARTER' | 'BETA' | 'SOLO' | 'FREELANCER' | 'AGENCY' | 'PRO_AGENCY' | 'ENTERPRISE'

export type AlertType = 'downtime' | 'recovery' | 'slow_response' | 'broken_links' | 'digest'
export type CrawlFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'never'

export interface PlanFeatures {
    maxWebsites: number
    checkInterval: number           // minutes (0.5 = 30 sec)
    checksPerHour: number           // hard cap for rate limiting in BullMQ
    maxPagesPerCrawl: number
    scansPerMonth: number           // -1 = unlimited, 0 = none
    crawlFrequency: CrawlFrequency
    manualScanLimit: number         // scans per window (-1 = unlimited, 0 = none)
    manualScanWindowHours: number
    puppeteerPoolSize: number       // max concurrent Puppeteer instances — 0 = never spawns
    pdfReportsPerMonth: number      // -1 = unlimited, 0 = none
    dataRetention: number           // days
    emailLimit: number              // max alert emails per day
    alertTypes: AlertType[]
    features: string[]
    price?: number                  // INR/month
    duration?: number               // days (BETA plan)
}

// ═══════════════════════════════════════════════════════════
//  PLAN LIMITS — source of truth for ALL enforcement
//  Every cron job, BullMQ worker, and API must check here.
// ═══════════════════════════════════════════════════════════
export const PLAN_LIMITS: Record<PlanTier, PlanFeatures> = {

    // ── Legacy / internal plans (not shown publicly) ──────
    SOLO: {
        maxWebsites: 3,
        checkInterval: 5,
        checksPerHour: 36,
        maxPagesPerCrawl: 25,
        scansPerMonth: 1,
        crawlFrequency: 'weekly',
        manualScanLimit: 1,
        manualScanWindowHours: 720,
        puppeteerPoolSize: 0,
        pdfReportsPerMonth: 0,
        dataRetention: 7,
        emailLimit: 1,
        alertTypes: ['digest'],
        features: ['email_alerts', 'broken_links'],
        price: 399,
    },
    BETA: {
        maxWebsites: 5,
        checkInterval: 5,
        checksPerHour: 60,
        maxPagesPerCrawl: 50,
        scansPerMonth: 1,
        crawlFrequency: 'weekly',
        manualScanLimit: 1,
        manualScanWindowHours: 720,
        puppeteerPoolSize: 1,
        pdfReportsPerMonth: 0,
        dataRetention: 30,
        emailLimit: 1,
        alertTypes: ['digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports'],
        price: 0,
        duration: 30,
    },

    // ── Active plans (VPS-safe new structure) ─────────────

    // FREE — almost useless on purpose
    // 2 sites × 10 min = 12 checks/hour. Zero Puppeteer ever.
    FREE: {
        maxWebsites: 2,
        checkInterval: 10,
        checksPerHour: 12,
        maxPagesPerCrawl: 0,
        scansPerMonth: 0,
        crawlFrequency: 'never',
        manualScanLimit: 0,
        manualScanWindowHours: 0,
        puppeteerPoolSize: 0,       // NEVER spawns Puppeteer
        pdfReportsPerMonth: 0,
        dataRetention: 3,
        emailLimit: 1,
        alertTypes: [],             // Only digest — no downtime alerts
        features: ['dashboard_only'],
        price: 0,
    },

    // STARTER — ₹799 / $14
    // 5 sites × 5 min = 60 checks/hour. 1 crawl/month, 25 pages max.
    STARTER: {
        maxWebsites: 5,
        checkInterval: 5,
        checksPerHour: 60,
        maxPagesPerCrawl: 25,
        scansPerMonth: 1,
        crawlFrequency: 'weekly',
        manualScanLimit: 1,
        manualScanWindowHours: 720, // 1 per month
        puppeteerPoolSize: 0,       // Crawler uses lightweight HTTP, NOT Puppeteer
        pdfReportsPerMonth: 2,
        dataRetention: 14,
        emailLimit: 3,
        alertTypes: ['downtime', 'digest'],
        features: ['email_alerts', 'broken_links', 'dns_monitoring', 'public_status_page'],
        price: 799,
    },

    // FREELANCER — ₹1,499 / $24
    // 15 sites × 1 min = 900 checks/hour. Up to 2 Puppeteer instances.
    FREELANCER: {
        maxWebsites: 15,
        checkInterval: 1,
        checksPerHour: 900,
        maxPagesPerCrawl: 75,
        scansPerMonth: 5,
        crawlFrequency: 'weekly',
        manualScanLimit: 5,
        manualScanWindowHours: 720, // 5 per month
        puppeteerPoolSize: 2,
        pdfReportsPerMonth: 10,
        dataRetention: 30,
        emailLimit: 5,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'dns_monitoring', 'public_status_page'],
        price: 1499,
    },

    // AGENCY — ₹3,499 / $59
    // 40 sites × 1 min = 2,400 checks/hour. Up to 4 Puppeteer instances.
    AGENCY: {
        maxWebsites: 40,
        checkInterval: 1,
        checksPerHour: 2400,
        maxPagesPerCrawl: 150,
        scansPerMonth: 20,
        crawlFrequency: 'weekly',
        manualScanLimit: 20,
        manualScanWindowHours: 720,
        puppeteerPoolSize: 4,
        pdfReportsPerMonth: -1,     // Unlimited
        dataRetention: 90,
        emailLimit: 8,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links', 'digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'white_label', 'analytics', 'dns_monitoring', 'public_status_page'],
        price: 3499,
    },

    // PRO AGENCY — ₹5,999 / $99
    // 80 sites × 30 sec = 9,600 checks/hour. Up to 6 Puppeteer instances.
    PRO_AGENCY: {
        maxWebsites: 80,
        checkInterval: 0.5,         // 30 seconds
        checksPerHour: 9600,
        maxPagesPerCrawl: 250,
        scansPerMonth: 50,
        crawlFrequency: 'biweekly',
        manualScanLimit: -1,        // Unlimited
        manualScanWindowHours: 24,
        puppeteerPoolSize: 6,
        pdfReportsPerMonth: -1,
        dataRetention: 180,
        emailLimit: 10,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links', 'digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'white_label', 'priority_support', 'analytics', 'cdn_detection', 'apdex', 'dns_monitoring', 'public_status_page'],
        price: 5999,
    },

    // ENTERPRISE — ₹11,999 / $199 (contact required)
    // Custom limits agreed per contract, scoped per user in DB.
    ENTERPRISE: {
        maxWebsites: 150,
        checkInterval: 0.5,
        checksPerHour: 18000,
        maxPagesPerCrawl: 250,
        scansPerMonth: -1,
        crawlFrequency: 'monthly',
        manualScanLimit: -1,
        manualScanWindowHours: 24,
        puppeteerPoolSize: 10,
        pdfReportsPerMonth: -1,
        dataRetention: 365,
        emailLimit: 10,
        alertTypes: ['downtime', 'recovery', 'slow_response', 'broken_links', 'digest'],
        features: ['email_alerts', 'broken_links', 'pdf_reports', 'scan_all', 'white_label', 'priority_support', 'sla', 'analytics', 'cdn_detection', 'apdex', 'dns_monitoring', 'public_status_page', 'custom_integrations'],
        price: 11999,
    },
}

// ── Puppeteer pool sizes by plan (import this in worker init) ──
export const PUPPETEER_POOL_SIZE: Record<PlanTier, number> = {
    FREE: 0,
    SOLO: 0,
    BETA: 1,
    STARTER: 0,
    FREELANCER: 2,
    AGENCY: 4,
    PRO_AGENCY: 6,
    ENTERPRISE: 10,
}

// ── Overage fee structure (INR) ──
export const OVERAGE_FEES = {
    extraSite: {           // per site/month
        STARTER: 79, FREELANCER: 79, AGENCY: 79, PRO_AGENCY: 69
    },
    extraLinkScan: {       // per scan beyond monthly quota
        STARTER: 99, FREELANCER: 149, AGENCY: 199, PRO_AGENCY: 249
    },
    extraPdfReport: {      // per PDF report beyond monthly quota
        STARTER: 49, FREELANCER: 49
    },
    extraDataHistory: {    // per 30-day extension
        ALL: 199
    },
}

// ── Annual savings (2 months free) ──
export const ANNUAL_SAVINGS: Partial<Record<PlanTier, number>> = {
    STARTER: 1598,
    FREELANCER: 2998,
    AGENCY: 6998,
    PRO_AGENCY: 11998,
    ENTERPRISE: 23998,
}

// Crawl frequency hours lookup
export const CRAWL_FREQUENCY_HOURS: Record<CrawlFrequency, number> = {
    daily: 24,
    weekly: 168,
    biweekly: 336,
    monthly: 720,
    never: Infinity,
}

export function getCrawlFrequencyHours(plan: PlanTier): number {
    const frequency = PLAN_LIMITS[plan].crawlFrequency
    return CRAWL_FREQUENCY_HOURS[frequency] || CRAWL_FREQUENCY_HOURS.weekly
}

export function canSendAlertType(planTier: PlanTier, alertType: AlertType): boolean {
    return PLAN_LIMITS[planTier].alertTypes.includes(alertType)
}

export function canRunCrawl(planTier: PlanTier): boolean {
    return PLAN_LIMITS[planTier].puppeteerPoolSize > 0 || PLAN_LIMITS[planTier].scansPerMonth > 0
}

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
