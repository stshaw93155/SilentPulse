import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { sendDigestEmail } from '@/lib/email'
import { PLAN_LIMITS } from '@/lib/payment/plans'

export const dynamic = 'force-dynamic'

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

        const now = new Date()
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

        // 1. Get all active users who are not FREE
        // (Free users don't get alerts/digests to save costs)
        const users = await prisma.user.findMany({
            where: {
                planTier: { not: 'FREE' },
                emailVerified: true, // Only send to confirmed emails
            },
            include: {
                websites: {
                    where: { isActive: true },
                    include: {
                        uptimeChecks: {
                            where: {
                                checkedAt: { gte: oneDayAgo },
                                isUp: false,
                            },
                        },
                        brokenLinks: {
                            where: {
                                discoveredAt: { gte: oneDayAgo },
                                isResolved: false,
                            },
                        },
                    },
                },
            },
        })

        console.log(`Processing daily digests for ${users.length} users...`)

        let sentCount = 0

        for (const user of users) {
            // Check if user's plan supports digest
            const plan = PLAN_LIMITS[user.planTier as keyof typeof PLAN_LIMITS]
            if (!plan || !plan.alertTypes.includes('digest')) {
                continue
            }

            // Aggregate stats
            let totalWebsites = user.websites.length
            if (totalWebsites === 0) continue

            let downtimeEvents = 0
            let brokenLinksFound = 0
            const alerts: any[] = []

            for (const site of user.websites) {
                downtimeEvents += site.uptimeChecks.length
                brokenLinksFound += site.brokenLinks.length

                // Add downtime alerts to summary
                if (site.uptimeChecks.length > 0) {
                    alerts.push({
                        type: 'downtime',
                        websiteName: site.name,
                        time: site.uptimeChecks[0].checkedAt, // Show most recent
                        details: `${site.uptimeChecks.length} failures detected`,
                    })
                }

                // Add broken link alerts to summary
                if (site.brokenLinks.length > 0) {
                    alerts.push({
                        type: 'broken_links',
                        websiteName: site.name,
                        time: site.brokenLinks[0].discoveredAt,
                        details: `${site.brokenLinks.length} broken links found`,
                    })
                }
            }

            // For BETA users, send even if empty (to show value).
            // For others, maybe only send if there are incidents?
            // "Digest" implies a summary, so usually sent daily regardless.
            // Let's send daily for everyone who has it enabled.

            await sendDigestEmail({
                userEmail: user.email,
                userName: user.name,
                date: now,
                stats: {
                    totalWebsites,
                    downtimeEvents,
                    brokenLinksFound,
                },
                alerts,
                dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
            })

            sentCount++
        }

        return NextResponse.json({
            success: true,
            processed: users.length,
            sent: sentCount,
        })
    } catch (error) {
        console.error('Digest cron error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
