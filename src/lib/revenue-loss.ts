/**
 * Revenue Loss Estimation Engine
 *
 * Estimates business revenue impact from broken links using
 * industry benchmark conversion rates. All figures are estimates
 * and are clearly labeled as such in the UI.
 *
 * Sources: Nielsen Norman Group, Baymard Institute, Google UX research
 */

export type SiteProfile = 'ecommerce' | 'business' | 'blog' | 'portfolio'

// ── Industry Benchmarks ───────────────────────────────────────────────────────

const BOUNCE_RATE_FROM_BROKEN_LINK = 0.65 // 65% of users who hit a broken link leave immediately
const HIGH_PRIORITY_WEIGHT = 2.5           // high-priority links on key pages have 2.5× more impact

interface Benchmark {
    monthlyVisitors: number   // conservative small-site estimate
    conversionRate: number    // as a decimal (e.g. 0.025 = 2.5%)
    avgOrderValue: number     // $ per conversion
    profileLabel: string
    urgencyMessage: string
    metricsLabel: string      // "orders" | "leads" | "pageviews" | "inquiries"
}

const BENCHMARKS: Record<SiteProfile, Benchmark> = {
    ecommerce: {
        monthlyVisitors: 5_000,
        conversionRate: 0.025,
        avgOrderValue: 85,
        profileLabel: 'E-commerce',
        urgencyMessage: 'Every hour this stays broken, you\'re potentially losing sales.',
        metricsLabel: 'lost orders',
    },
    business: {
        monthlyVisitors: 3_000,
        conversionRate: 0.038,
        avgOrderValue: 320,
        profileLabel: 'Business / Service',
        urgencyMessage: 'Broken links on service pages cost you leads. Fix these first.',
        metricsLabel: 'lost leads',
    },
    blog: {
        monthlyVisitors: 8_000,
        conversionRate: 0.008,
        avgOrderValue: 12,
        profileLabel: 'Blog / Content',
        urgencyMessage: 'Broken links hurt your SEO rankings and ad revenue.',
        metricsLabel: 'lost pageviews',
    },
    portfolio: {
        monthlyVisitors: 1_200,
        conversionRate: 0.05,
        avgOrderValue: 950,
        profileLabel: 'Portfolio',
        urgencyMessage: 'Clients who hit broken links rarely reach out. Fix contact links first.',
        metricsLabel: 'missed inquiries',
    },
}

// ── Core calculation ──────────────────────────────────────────────────────────

export interface RevenueLossResult {
    monthlyLoss: number
    perMinuteLoss: number
    totalLossSinceDetected: number
    daysSinceDetected: number
    estimatedLostConversions: number
    estimatedVisitorsAffected: number
    profileLabel: string
    urgencyMessage: string
    metricsLabel: string
    isUsingUserRevenue: boolean

    // Priority breakdowns
    highPriorityMonthlyLoss: number
    mediumPriorityMonthlyLoss: number
}

export interface RevenueLossParams {
    brokenLinksCount: number
    highPriorityCount: number
    mediumPriorityCount: number
    totalLinksScanned: number
    profile: SiteProfile
    firstDetectedAt: Date | null
    userMonthlyRevenue?: number | null  // if user entered their own revenue
}

export function calculateRevenueLoss(params: RevenueLossParams): RevenueLossResult {
    const {
        brokenLinksCount,
        highPriorityCount,
        mediumPriorityCount,
        totalLinksScanned,
        profile,
        firstDetectedAt,
        userMonthlyRevenue,
    } = params

    const bench = BENCHMARKS[profile]
    const totalLinks = Math.max(totalLinksScanned, brokenLinksCount, 1)

    // 1. What fraction of pages is affected?
    const linkBrokenRatio = Math.min(brokenLinksCount / totalLinks, 1)

    // 2. Visitors who might encounter a broken link
    const visitorsAffected = bench.monthlyVisitors * linkBrokenRatio

    // 3. Of those, 65% bounce immediately
    const bouncedUsers = visitorsAffected * BOUNCE_RATE_FROM_BROKEN_LINK

    // 4. Lost conversions
    const lostConversions = bouncedUsers * bench.conversionRate

    // 5. If user entered real revenue, use it to derive a more accurate order value
    let effectiveOrderValue = bench.avgOrderValue
    let isUsingUserRevenue = false
    if (userMonthlyRevenue && userMonthlyRevenue > 0) {
        // Reverse-engineer order value from user's stated monthly revenue
        const benchmarkMonthlyRevenue = bench.monthlyVisitors * bench.conversionRate * bench.avgOrderValue
        const scaleRatio = userMonthlyRevenue / benchmarkMonthlyRevenue
        effectiveOrderValue = bench.avgOrderValue * scaleRatio
        isUsingUserRevenue = true
    }

    // 6. Monthly revenue loss
    const monthlyLoss = lostConversions * effectiveOrderValue

    // 7. Per-minute loss
    const perMinuteLoss = monthlyLoss / 30 / 24 / 60

    // 8. Total loss since first detected
    const now = Date.now()
    const detectedAt = firstDetectedAt ? firstDetectedAt.getTime() : now
    const daysSinceDetected = Math.max((now - detectedAt) / (1000 * 60 * 60 * 24), 0)
    const totalLossSinceDetected = (monthlyLoss / 30) * daysSinceDetected

    // 9. Priority split — high-priority links have 2.5× more impact
    const weightedTotal = highPriorityCount * HIGH_PRIORITY_WEIGHT + mediumPriorityCount
    const highShare = weightedTotal > 0 ? (highPriorityCount * HIGH_PRIORITY_WEIGHT) / weightedTotal : 0.5
    const mediumShare = 1 - highShare
    const highPriorityMonthlyLoss = monthlyLoss * highShare
    const mediumPriorityMonthlyLoss = monthlyLoss * mediumShare

    return {
        monthlyLoss,
        perMinuteLoss,
        totalLossSinceDetected,
        daysSinceDetected,
        estimatedLostConversions: lostConversions,
        estimatedVisitorsAffected: visitorsAffected,
        profileLabel: bench.profileLabel,
        urgencyMessage: bench.urgencyMessage,
        metricsLabel: bench.metricsLabel,
        isUsingUserRevenue,
        highPriorityMonthlyLoss,
        mediumPriorityMonthlyLoss,
    }
}

// ── Formatting helpers ────────────────────────────────────────────────────────

export function formatCurrency(value: number): string {
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
    if (value >= 10_000) return `$${Math.round(value / 1_000)}K`
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`
    if (value < 1) return `$${value.toFixed(3)}`
    return `$${Math.round(value).toLocaleString()}`
}

export function formatPerMinute(value: number): string {
    if (value < 0.001) return '<$0.001/min'
    return `$${value.toFixed(3)}/min`
}

/** Determine if a broken URL is "high priority" based on profile-specific paths */
export function isHighPriorityUrl(brokenUrl: string, sourceUrl: string, profile: SiteProfile): boolean {
    const combined = (brokenUrl + ' ' + sourceUrl).toLowerCase()

    if (profile === 'ecommerce') {
        return /\/product|\/shop|\/cart|\/checkout|\/buy|\/store/.test(combined)
    }
    if (profile === 'business') {
        return /\/contact|\/services|\/pricing|\/demo|\/hire|\/quote/.test(combined)
    }
    if (profile === 'portfolio') {
        return /\/contact|\/hire|\/work|\/about/.test(combined)
    }
    if (profile === 'blog') {
        // Blog: homepage links or links from high-traffic posts
        try { return new URL(sourceUrl).pathname === '/' } catch { return false }
    }

    // Fallback: check if source is homepage
    try { return new URL(sourceUrl).pathname === '/' } catch { return false }
}

export function getProfileEmoji(profile: SiteProfile | string | null | undefined): string {
    switch (profile) {
        case 'ecommerce': return '🛒'
        case 'business': return '🏢'
        case 'blog': return '📝'
        case 'portfolio': return '🎨'
        default: return '🌐'
    }
}

export function getProfileLabel(profile: SiteProfile | string | null | undefined): string {
    return BENCHMARKS[profile as SiteProfile]?.profileLabel ?? 'Website'
}
