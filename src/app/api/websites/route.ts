import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { PLAN_LIMITS } from '@/lib/plans'
import { PlanTier } from '@prisma/client'
import { checkUptime } from '@/lib/monitoring'
import { sendMarketingEmail } from '@/lib/marketing'

// GET /api/websites - List user's websites
export async function GET() {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const websites = await prisma.website.findMany({
            where: { userId: session.userId },
            include: {
                uptimeChecks: {
                    orderBy: { checkedAt: 'desc' },
                    take: 1,
                },
            },
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({ websites })
    } catch (error) {
        console.error('Error fetching websites:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// POST /api/websites - Create new website
export async function POST(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { name, url, checkInterval } = await req.json()

        if (!name || !url) {
            return NextResponse.json(
                { error: 'Name and URL are required' },
                { status: 400 }
            )
        }

        // Validate URL
        try {
            new URL(url)
        } catch {
            return NextResponse.json(
                { error: 'Invalid URL format' },
                { status: 400 }
            )
        }

        // Check plan limits
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            include: { websites: true },
        })

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        const planLimits = PLAN_LIMITS[user.planTier as keyof typeof PLAN_LIMITS]
        if (user.websites.length >= planLimits.maxWebsites) {
            return NextResponse.json(
                { error: `You have reached the maximum of ${planLimits.maxWebsites} websites for your plan. Please upgrade to add more.` },
                { status: 403 }
            )
        }

        // Enforce minimum check interval based on plan
        const minInterval = planLimits.checkInterval
        const interval = Math.max(checkInterval || minInterval, minInterval)

        const website = await prisma.website.create({
            data: {
                userId: session.userId,
                name,
                url,
                checkInterval: interval,
            },
        })

        // Trigger State 3: First Site Added
        if (user.websites.length === 0) {
            sendMarketingEmail(session.userId, 'marketing_first_site', { websiteName: name }).catch(console.error)
        }

        // Create initial crawl job
        await prisma.crawlJob.create({
            data: {
                websiteId: website.id,
                status: 'PENDING',
            },
        })

        // Trigger immediate uptime check (don't await - run in background)
        checkUptime(url).then(async (result) => {
            try {
                await prisma.uptimeCheck.create({
                    data: {
                        websiteId: website.id,
                        isUp: result.isUp,
                        statusCode: result.statusCode,
                        responseTime: result.responseTime,
                        errorMessage: result.errorMessage,
                    },
                })
                console.log(`Initial uptime check for ${url}: ${result.isUp ? 'UP' : 'DOWN'}`)
            } catch (error) {
                console.error('Error saving initial uptime check:', error)
            }
        })

        return NextResponse.json({ website }, { status: 201 })
    } catch (error) {
        console.error('Error creating website:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
