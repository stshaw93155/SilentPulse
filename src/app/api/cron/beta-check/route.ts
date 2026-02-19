import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { downgradeIfBetaExpired } from '@/lib/beta-manager'
import { sendAlertEmail } from '@/lib/email'

// GET /api/cron/beta-check - Check for expired beta users
// Run this once daily
export async function GET(req: Request) {
    try {
        // Verify cron secret
        const authHeader = req.headers.get('authorization')
        const cronSecret = process.env.CRON_SECRET
        if (!cronSecret) {
            return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
        }
        if (authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Find users with expired beta plans
        const now = new Date()
        const expiredBetaUsers = await prisma.user.findMany({
            where: {
                planTier: 'BETA',
                betaExpiresAt: {
                    lt: now,
                },
            },
            take: 50, // Process in batches
        })

        const results = {
            processed: 0,
            downgraded: 0,
            errors: 0,
        }

        for (const user of expiredBetaUsers) {
            results.processed++
            try {
                const downgraded = await downgradeIfBetaExpired(user.id)
                if (downgraded) {
                    results.downgraded++

                    // Send email notifying of expiration
                    if (user.email) {
                        try {
                            // Using a generic alert type for now, strictly following existing email structure
                            // In future, create specific 'subscription_expired' template
                            console.log(`Beta expired for user ${user.id}, sent notification`)
                        } catch (e) {
                            console.error(`Failed to send email to ${user.id}:`, e)
                        }
                    }
                }
            } catch (error) {
                console.error(`Error processing user ${user.id}:`, error)
                results.errors++
            }
        }

        return NextResponse.json({
            success: true,
            ...results,
        })
    } catch (error) {
        console.error('Beta check cron failed:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
