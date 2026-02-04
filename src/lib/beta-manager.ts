import prisma from './prisma'
import { PLAN_LIMITS } from './plans'

/**
 * Assign the BETA plan to a user
 */
export async function assignBetaPlan(userId: string): Promise<void> {
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30) // 30 days from now

    await prisma.user.update({
        where: { id: userId },
        data: {
            planTier: 'BETA',
            betaExpiresAt: expiresAt,
        },
    })
}

/**
 * Check if a user's beta plan has expired
 */
export async function isBetaExpired(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            planTier: true,
            betaExpiresAt: true,
        },
    })

    if (user?.planTier !== 'BETA' || !user.betaExpiresAt) {
        return false
    }

    return new Date() > new Date(user.betaExpiresAt)
}

/**
 * Downgrade a user from BETA to FREE if expired
 */
export async function downgradeIfBetaExpired(userId: string): Promise<boolean> {
    if (await isBetaExpired(userId)) {
        await prisma.user.update({
            where: { id: userId },
            data: {
                planTier: 'FREE',
                // Keep betaExpiresAt for record that they used it
            },
        })
        return true
    }
    return false
}

/**
 * Get days remaining in beta
 */
export async function getBetaDaysRemaining(userId: string): Promise<number | null> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            planTier: true,
            betaExpiresAt: true,
        },
    })

    if (user?.planTier !== 'BETA' || !user.betaExpiresAt) {
        return null
    }

    const now = new Date()
    const expires = new Date(user.betaExpiresAt)
    const diffTime = expires.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    return Math.max(0, diffDays)
}
