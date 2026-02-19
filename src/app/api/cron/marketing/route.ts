import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { sendMarketingEmail } from '@/lib/marketing'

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
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000)
        const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)

        let processed = 0
        let sent = 0

        // ==========================================
        // STATE 2: NO SITE ADDED (24h after signup)
        // ==========================================
        // Find users created between 24h and 48h ago who have 0 websites
        const newUsers = await prisma.user.findMany({
            where: {
                createdAt: {
                    lt: twentyFourHoursAgo,
                    gt: fortyEightHoursAgo,
                },
                websites: {
                    none: {}
                },
                emailVerified: true
            },
            include: { websites: true }
        })

        for (const user of newUsers) {
            processed++
            const success = await sendMarketingEmail(user.id, 'marketing_no_site', {})
            if (success) sent++
        }

        // ==========================================
        // STATE 6: BETA GRATITUDE (Day 14-30)
        // ==========================================
        // Find BETA users created > 14 days ago (and < 30 days implied by beta expiry logic elsewhere, but here we just check start)
        // We iterate recent chunk to avoid scanning full DB?
        // Let's just scan all beta users created < 14 days ago who haven't received it.
        // Actually, sendMarketingEmail checks duplication.
        // We can limit query to users created < 14 days ago. (gt 14 days ago meant "younger", lt meant "older").
        // We want OLDER than 14 days. So `createdAt < fourteenDaysAgo`.

        const betaVeterans = await prisma.user.findMany({
            where: {
                createdAt: { lt: fourteenDaysAgo },
                planTier: 'BETA',
                emailVerified: true,
                // Optimization: Exclude if already sent (not possible in simple prisma query without raw join on JSON/relation)
                // We rely on sendMarketingEmail to check emailLog.
                // To avoid perf issues, we could limit to users created in the last 60 days.
                updatedAt: { gt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000) }
            },
            take: 50 // process in batches if needed, but cron runs daily
        })

        for (const user of betaVeterans) {
            processed++
            const success = await sendMarketingEmail(user.id, 'marketing_beta_gratitude', {})
            if (success) sent++
        }

        // ==========================================
        // STATE 5: LONG SILENCE (>14 days no alerts)
        // ==========================================
        // Users with websites, created > 14 days ago.
        const silentUsers = await prisma.user.findMany({
            where: {
                createdAt: { lt: fourteenDaysAgo },
                websites: { some: {} }, // Must have a website
                emailVerified: true
            },
            include: { websites: true },
            take: 50
        })

        for (const user of silentUsers) {
            // Check last alert time
            const lastAlert = await prisma.emailLog.findFirst({
                where: {
                    userId: user.id,
                    emailType: { in: ['downtime', 'recovery', 'slow_response', 'broken_links'] }
                },
                orderBy: { sentAt: 'desc' }
            })

            const lastAlertDate = lastAlert ? lastAlert.sentAt : user.createdAt

            if (lastAlertDate < fourteenDaysAgo) {
                // User has been silent for 14 days confirmed
                // Use first website name for context
                const websiteName = user.websites[0]?.name

                processed++
                const success = await sendMarketingEmail(user.id, 'marketing_long_silence', { websiteName })
                if (success) sent++
            }
        }

        return NextResponse.json({ success: true, processed, sent })
    } catch (error) {
        console.error('Marketing cron error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
