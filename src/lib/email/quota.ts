import prisma from '../database'
import { PlanTier, PLAN_LIMITS } from '../payment/plans'

// Global email safeguards
const GLOBAL_EMAIL_LIMIT_PER_DAY = 100 // Total across all users (Resend free tier)
const ALERT_COOLDOWN_MINUTES = 15 // Minimum time between alerts for same site

/**
 * Check if we can send an email without exceeding quotas
 */
export async function canSendEmail(
    userId: string,
    alertType: string
): Promise<{ allowed: boolean; reason?: string }> {
    try {
        // Check global daily limit (Resend free tier: 100/day)
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const globalCount = await prisma.emailLog.count({
            where: {
                sentAt: { gte: today },
            },
        })

        if (globalCount >= GLOBAL_EMAIL_LIMIT_PER_DAY) {
            console.warn(`Global email limit reached: ${globalCount}/${GLOBAL_EMAIL_LIMIT_PER_DAY}`)
            return { allowed: false, reason: 'global_limit_exceeded' }
        }

        // Check user's plan-specific daily limit
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { planTier: true },
        })

        if (!user) {
            return { allowed: false, reason: 'user_not_found' }
        }

        const planLimit = PLAN_LIMITS[user.planTier as PlanTier].emailLimit

        if (planLimit === 0) {
            return { allowed: false, reason: 'plan_no_emails' }
        }

        const userCount = await prisma.emailLog.count({
            where: {
                userId,
                sentAt: { gte: today },
            },
        })

        if (userCount >= planLimit) {
            console.log(`User ${userId} reached daily email limit: ${userCount}/${planLimit}`)
            return { allowed: false, reason: 'user_limit_exceeded' }
        }

        return { allowed: true }
    } catch (error) {
        console.error('Error checking email quota:', error)
        return { allowed: false, reason: 'error' }
    }
}

/**
 * Track that an email was sent
 */
export async function trackEmailSent(
    userId: string,
    emailType: string,
    recipientEmail: string,
    websiteId?: string,
    metadata?: any
): Promise<void> {
    try {
        await prisma.emailLog.create({
            data: {
                userId,
                websiteId,
                emailType,
                recipientEmail,
                metadata,
                sentAt: new Date(),
            },
        })
    } catch (error) {
        console.error('Error tracking email:', error)
    }
}

/**
 * Check if we should throttle alert (cooldown period)
 */
export async function shouldThrottleAlert(
    websiteId: string,
    alertType: string
): Promise<boolean> {
    try {
        const cooldown = await prisma.alertCooldown.findUnique({
            where: {
                websiteId_alertType: {
                    websiteId,
                    alertType,
                },
            },
        })

        if (!cooldown) {
            return false // No recent alert, allow
        }

        const minutesSinceLastAlert =
            (Date.now() - new Date(cooldown.lastSentAt).getTime()) / 1000 / 60

        if (minutesSinceLastAlert < ALERT_COOLDOWN_MINUTES) {
            console.log(
                `Alert throttled for ${websiteId}: ${minutesSinceLastAlert.toFixed(1)}m < ${ALERT_COOLDOWN_MINUTES}m`
            )
            return true // Still in cooldown
        }

        return false // Cooldown expired, allow
    } catch (error) {
        console.error('Error checking alert cooldown:', error)
        return false // Allow on error
    }
}

/**
 * Update alert cooldown timestamp
 */
export async function updateAlertCooldown(
    websiteId: string,
    alertType: string
): Promise<void> {
    try {
        await prisma.alertCooldown.upsert({
            where: {
                websiteId_alertType: {
                    websiteId,
                    alertType,
                },
            },
            create: {
                websiteId,
                alertType,
                lastSentAt: new Date(),
            },
            update: {
                lastSentAt: new Date(),
            },
        })
    } catch (error) {
        console.error('Error updating alert cooldown:', error)
    }
}

/**
 * Get email usage stats for user
 */
export async function getEmailUsageToday(userId: string): Promise<number> {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    try {
        return await prisma.emailLog.count({
            where: {
                userId,
                sentAt: { gte: today },
            },
        })
    } catch (error) {
        console.error('Error getting email usage:', error)
        return 0
    }
}

/**
 * Get remaining email quota for user
 */
export async function getRemainingQuota(userId: string): Promise<number> {
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { planTier: true },
        })

        if (!user) return 0

        const planLimit = PLAN_LIMITS[user.planTier as PlanTier].emailLimit
        const used = await getEmailUsageToday(userId)

        return Math.max(0, planLimit - used)
    } catch (error) {
        console.error('Error getting remaining quota:', error)
        return 0
    }
}

/**
 * Get global email usage today
 */
export async function getGlobalEmailUsageToday(): Promise<number> {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    try {
        return await prisma.emailLog.count({
            where: {
                sentAt: { gte: today },
            },
        })
    } catch (error) {
        console.error('Error getting global email usage:', error)
        return 0
    }
}
