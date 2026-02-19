/**
 * Plan enforcement utility.
 * Called whenever a user's plan changes (upgrade or downgrade)
 * to ensure their resources match the new plan limits.
 */
import prisma from '@/lib/database'
import { PLAN_LIMITS, type PlanTier } from '@/lib/payment/plans'

export interface EnforcementResult {
    userId: string
    newPlan: string
    websitesDeactivated: number
    intervalsAdjusted: number
    message: string
}

/**
 * Enforce plan limits for a user after a plan change.
 * 
 * On UPGRADE: reactivates websites, restores check intervals
 * On DOWNGRADE: deactivates excess websites (newest first), clamps check intervals
 */
export async function enforcePlanLimits(userId: string): Promise<EnforcementResult> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            websites: {
                orderBy: { createdAt: 'asc' }, // Keep oldest websites active
            },
        },
    })

    if (!user) {
        return {
            userId,
            newPlan: 'UNKNOWN',
            websitesDeactivated: 0,
            intervalsAdjusted: 0,
            message: 'User not found',
        }
    }

    const planTier = (user.planTier || 'FREE') as PlanTier
    const limits = PLAN_LIMITS[planTier] || PLAN_LIMITS.FREE

    let websitesDeactivated = 0
    let intervalsAdjusted = 0

    // ── 1. Website count enforcement ──
    const activeWebsites = user.websites.filter(w => w.isActive)
    const inactiveWebsites = user.websites.filter(w => !w.isActive)

    if (activeWebsites.length > limits.maxWebsites) {
        // DOWNGRADE: Deactivate excess websites (keep the oldest ones active)
        const toKeep = activeWebsites.slice(0, limits.maxWebsites)
        const toDeactivate = activeWebsites.slice(limits.maxWebsites)

        for (const site of toDeactivate) {
            await prisma.website.update({
                where: { id: site.id },
                data: { isActive: false },
            })
            websitesDeactivated++
        }

        console.log(`[ENFORCE] Deactivated ${websitesDeactivated} websites for user ${userId} (plan: ${planTier}, limit: ${limits.maxWebsites})`)
    } else if (activeWebsites.length < limits.maxWebsites && inactiveWebsites.length > 0) {
        // UPGRADE: Reactivate previously deactivated websites up to the new limit
        const slotsAvailable = limits.maxWebsites - activeWebsites.length
        const toReactivate = inactiveWebsites.slice(0, slotsAvailable)

        for (const site of toReactivate) {
            await prisma.website.update({
                where: { id: site.id },
                data: { isActive: true },
            })
        }

        if (toReactivate.length > 0) {
            console.log(`[ENFORCE] Reactivated ${toReactivate.length} websites for user ${userId} (plan: ${planTier})`)
        }
    }

    // ── 2. Check interval enforcement ──
    // Clamp all website check intervals to the plan minimum
    const minInterval = limits.checkInterval
    const websitesToAdjust = user.websites.filter(
        w => w.isActive && w.checkInterval < minInterval
    )

    if (websitesToAdjust.length > 0) {
        await prisma.website.updateMany({
            where: {
                id: { in: websitesToAdjust.map(w => w.id) },
            },
            data: {
                checkInterval: minInterval,
            },
        })
        intervalsAdjusted = websitesToAdjust.length
        console.log(`[ENFORCE] Adjusted ${intervalsAdjusted} website intervals to ${minInterval}min for user ${userId}`)
    }

    // ── 3. Crawl access enforcement ──
    // If plan has no crawl access (maxPagesPerCrawl === 0), we don't delete cached data
    // but the crawl route already blocks new scans via its own check.

    const message = websitesDeactivated > 0 || intervalsAdjusted > 0
        ? `Plan limits enforced: ${websitesDeactivated} websites deactivated, ${intervalsAdjusted} intervals adjusted`
        : 'All resources within plan limits'

    console.log(`[ENFORCE] ✅ ${planTier} limits applied for user ${userId}: ${message}`)

    return {
        userId,
        newPlan: planTier,
        websitesDeactivated,
        intervalsAdjusted,
        message,
    }
}
