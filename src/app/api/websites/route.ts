import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { PLAN_LIMITS } from '@/lib/payment/plans'
import { checkRateLimit } from '@/lib/rate-limiter'
import { checkSsrfSafety } from '@/lib/security/ssrf-guard'
import { customAlphabet } from 'nanoid'

// GET /api/websites - List user's websites
export async function GET() {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const rl = checkRateLimit(`websites-list:${session.userId}`, 120, 60 * 1000)
        if (!rl.allowed) {
            return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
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

        // Rate limit: 30 website creations per minute
        const rl = checkRateLimit(`websites-create:${session.userId}`, 30, 60 * 1000)
        if (!rl.allowed) {
            return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
        }

        const { name, url, checkInterval, scanType, siteProfile } = await req.json()

        if (!name || !url) {
            return NextResponse.json(
                { error: 'Name and URL are required' },
                { status: 400 }
            )
        }

        // Validate URL format
        let parsedUrl: URL
        try {
            parsedUrl = new URL(url)
        } catch {
            return NextResponse.json(
                { error: 'Invalid URL format' },
                { status: 400 }
            )
        }

        // Block non-http(s) schemes
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            return NextResponse.json(
                { error: 'Only http and https URLs are allowed' },
                { status: 400 }
            )
        }

        // SSRF guard — prevent scanning internal/private addresses
        const ssrf = await checkSsrfSafety(url)
        if (!ssrf.safe) {
            return NextResponse.json(
                { error: 'This URL is not allowed for monitoring' },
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

        const nanoid = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 10)
        const publicSlug = nanoid()

        const website = await prisma.website.create({
            data: {
                userId: session.userId,
                name,
                url,
                checkInterval: interval,
                publicSlug,
                healthPageEnabled: true,
                ...(scanType ? { scanType } : {}),
                ...(siteProfile ? { siteProfile, profileSetAt: new Date() } : {}),
            },
        })

        // Trigger "First Website" email campaign (for first-time users)
        if (user.websites.length === 0) {
            // Import and trigger async - don't await to avoid blocking response
            import('@/lib/email-marketing').then(({ sendFirstWebsiteEmail }) => {
                sendFirstWebsiteEmail(user.email, user.name, name).catch((err: Error) => {
                    console.error('Failed to send first website email:', err)
                })
            })
        }

        // Trigger initial deep scan to discover and cache all links (fire-and-forget)
        import('@/lib/monitoring/monitor-engine').then(({ runDeepScan }) => {
            console.log(`[WEBSITE] Triggering initial deep scan for ${website.id}`)
            runDeepScan(website.id).catch((err: Error) => {
                console.error('Initial deep scan failed:', err)
            })
        })

        return NextResponse.json({ website }, { status: 201 })
    } catch (error) {
        console.error('Error creating website:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
