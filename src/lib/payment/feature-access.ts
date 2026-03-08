import type { PlanTier } from './plans'

// Plan order for comparison
const PLAN_ORDER: PlanTier[] = [
    'FREE',
    'BETA',
    'SOLO',
    'STARTER',
    'FREELANCER',
    'AGENCY',
    'PRO_AGENCY',
    'ENTERPRISE',
]

export function planRank(plan: PlanTier): number {
    return PLAN_ORDER.indexOf(plan)
}

export function canAccess(userPlan: PlanTier, requiredPlan: PlanTier): boolean {
    return planRank(userPlan) >= planRank(requiredPlan)
}

// Minimum plan required for each dashboard route
export const ROUTE_MIN_PLAN: Record<string, PlanTier> = {
    '/dashboard/broken-links': 'STARTER',
    '/dashboard/dns': 'STARTER',
    '/dashboard/ssl': 'STARTER',
    '/dashboard/reports': 'STARTER',
    '/dashboard/performance': 'FREELANCER',
    '/dashboard/revenue': 'FREELANCER',
    '/dashboard/security': 'AGENCY',
    '/dashboard/cdn': 'PRO_AGENCY',
}

// Human-readable plan display names
export const PLAN_DISPLAY_NAMES: Record<PlanTier, string> = {
    FREE: 'Free',
    BETA: 'Beta',
    SOLO: 'Solo',
    STARTER: 'Starter',
    FREELANCER: 'Freelancer',
    AGENCY: 'Agency',
    PRO_AGENCY: 'Pro Agency',
    ENTERPRISE: 'Enterprise',
}

// Short benefit copy for each locked feature's upgrade overlay
export const FEATURE_UPGRADE_COPY: Record<string, { title: string; benefit: string }> = {
    '/dashboard/broken-links': {
        title: 'Broken Link Shield',
        benefit: 'Automatically find every dead link before your customers do — protects SEO revenue.',
    },
    '/dashboard/dns': {
        title: 'DNS Health Monitor',
        benefit: 'Silent DNS failures make your site unreachable. We catch them within minutes.',
    },
    '/dashboard/ssl': {
        title: 'SSL Certificate Guard',
        benefit: 'Get warned 30 days before your SSL expires — before visitors see the red warning.',
    },
    '/dashboard/reports': {
        title: 'PDF Revenue Reports',
        benefit: 'Monthly reports showing uptime %, incidents, and estimated revenue impact.',
    },
    '/dashboard/performance': {
        title: 'Speed Revenue Monitor',
        benefit: 'Every 1s of slowdown costs 7% in conversions. Track and fix it in real time.',
    },
    '/dashboard/revenue': {
        title: 'Revenue Loss Dashboard',
        benefit: 'See exactly how much revenue each incident cost you — in rupees.',
    },
    '/dashboard/security': {
        title: 'Security Audit',
        benefit: 'Continuous scan for security misconfigurations that expose visitors to risk.',
    },
    '/dashboard/cdn': {
        title: 'CDN & Region Monitor',
        benefit: 'Multi-region uptime checks — catch regional outages before they snowball.',
    },
}

export function getRouteMinPlan(route: string): PlanTier | null {
    return ROUTE_MIN_PLAN[route] ?? null
}

export function isRouteLocked(userPlan: PlanTier, route: string): boolean {
    const required = ROUTE_MIN_PLAN[route]
    if (!required) return false
    return !canAccess(userPlan, required)
}
