import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { runDeepScan } from '@/lib/monitoring/monitor-engine'
import { PLAN_LIMITS } from '@/lib/payment/plans'

// POST /api/websites/[id]/crawl - Manually trigger broken link crawl
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        // Verify ownership and get user info
        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
            include: { user: { select: { planTier: true, email: true } } },
        })

        if (!website) {
            return NextResponse.json({ error: 'Website not found' }, { status: 404 })
        }

        // Get plan limits
        const planLimits = PLAN_LIMITS[website.user.planTier as keyof typeof PLAN_LIMITS]

        // Check if plan allows broken link scanning
        if (planLimits.maxPagesPerCrawl === 0) {
            return NextResponse.json(
                {
                    error: 'Broken link scanning not available on your plan',
                    upgrade: true,
                    message: 'Upgrade to unlock broken link detection and crawling features'
                },
                { status: 403 }
            )
        }

        // Check manual scan limit (-1 = unlimited, 0 = not allowed)
        if (planLimits.manualScanLimit === 0) {
            return NextResponse.json(
                {
                    error: 'Manual scans not available on your plan',
                    upgrade: true,
                    message: 'Upgrade your plan to use manual link scanning'
                },
                { status: 403 }
            )
        }

        // Enforce scan rate limits (skip for unlimited plans)
        if (planLimits.manualScanLimit > 0) {
            const windowMs = planLimits.manualScanWindowHours * 60 * 60 * 1000
            const windowStart = new Date(Date.now() - windowMs)

            // Count completed scans (by this user, across all their sites) within the window
            const scansInWindow = await prisma.crawlJob.count({
                where: {
                    website: { userId: session.userId },
                    status: 'COMPLETED',
                    finishedAt: { gte: windowStart },
                },
            })

            if (scansInWindow >= planLimits.manualScanLimit) {
                // Find the oldest scan in the window to calc when the next slot opens
                const oldestScanInWindow = await prisma.crawlJob.findFirst({
                    where: {
                        website: { userId: session.userId },
                        status: 'COMPLETED',
                        finishedAt: { gte: windowStart },
                    },
                    orderBy: { finishedAt: 'asc' },
                })

                let timeRemaining = ''
                if (oldestScanInWindow?.finishedAt) {
                    const nextSlotAt = new Date(oldestScanInWindow.finishedAt.getTime() + windowMs)
                    const msRemaining = nextSlotAt.getTime() - Date.now()
                    const hoursRemaining = Math.ceil(msRemaining / (1000 * 60 * 60))
                    const daysRemaining = Math.floor(hoursRemaining / 24)
                    const minutesRemaining = Math.ceil(msRemaining / (1000 * 60))

                    if (daysRemaining > 0) {
                        timeRemaining = `${daysRemaining} day${daysRemaining > 1 ? 's' : ''}`
                    } else if (hoursRemaining > 1) {
                        timeRemaining = `${hoursRemaining} hour${hoursRemaining > 1 ? 's' : ''}`
                    } else {
                        timeRemaining = `${minutesRemaining} minute${minutesRemaining > 1 ? 's' : ''}`
                    }
                }

                // Build a human-readable limit description
                const windowLabel = planLimits.manualScanWindowHours >= 720 ? 'month'
                    : planLimits.manualScanWindowHours >= 24 ? 'day'
                        : 'hour'

                return NextResponse.json(
                    {
                        error: 'Manual scan limit reached',
                        message: `Your ${website.user.planTier} plan allows ${planLimits.manualScanLimit} scan${planLimits.manualScanLimit > 1 ? 's' : ''} per ${windowLabel}. Next scan available in ${timeRemaining}.`,
                        scansUsed: scansInWindow,
                        scanLimit: planLimits.manualScanLimit,
                        upgrade: true,
                    },
                    { status: 429 }
                )
            }
        }

        // Check if there's already a running crawl — auto-expire stale ones (>10 min)
        const existingCrawl = await prisma.crawlJob.findFirst({
            where: { websiteId: website.id, status: 'RUNNING' },
        })

        if (existingCrawl) {
            const runningForMs = Date.now() - new Date(existingCrawl.startedAt || existingCrawl.createdAt).getTime()
            const TEN_MINUTES = 10 * 60 * 1000

            if (runningForMs > TEN_MINUTES) {
                // Stale job — mark it as failed and allow a new one
                await prisma.crawlJob.update({
                    where: { id: existingCrawl.id },
                    data: {
                        status: 'FAILED',
                        finishedAt: new Date(),
                        errorMessage: 'Timed out (exceeded 10 minutes)',
                    },
                })
                console.log(`[CRAWL] Auto-expired stale CrawlJob ${existingCrawl.id}`)
            } else {
                return NextResponse.json(
                    { error: 'A crawl is already in progress for this website' },
                    { status: 409 }
                )
            }
        }

        // Create crawl job to track progress
        const crawlJob = await prisma.crawlJob.create({
            data: {
                websiteId: website.id,
                status: 'RUNNING',
                startedAt: new Date(),
            },
        })

        // Fire deep scan in background (uses the new two-tier system)
        runDeepScan(website.id)
            .then(async (result) => {
                try {
                    // Update crawl job as completed with stats
                    await prisma.crawlJob.update({
                        where: { id: crawlJob.id },
                        data: {
                            status: 'COMPLETED',
                            finishedAt: new Date(),
                            pagesScanned: result.details?.pagesScanned || 0,
                            linksFound: result.details?.totalLinks || 0,
                            brokenLinksFound: result.details?.brokenCount || 0,
                        },
                    })

                    console.log(`[CRAWL] ✅ Deep scan completed for ${website.name}: ${result.status}`)
                } catch (error) {
                    console.error('[CRAWL] Error updating crawl job:', error)
                    await prisma.crawlJob.update({
                        where: { id: crawlJob.id },
                        data: {
                            status: 'FAILED',
                            finishedAt: new Date(),
                            errorMessage: error instanceof Error ? error.message : 'Unknown error',
                        },
                    })
                }
            })
            .catch(async (error) => {
                console.error('[CRAWL] Deep scan failed:', error)
                await prisma.crawlJob.update({
                    where: { id: crawlJob.id },
                    data: {
                        status: 'FAILED',
                        finishedAt: new Date(),
                        errorMessage: error instanceof Error ? error.message : 'Unknown error',
                    },
                })
            })

        return NextResponse.json({
            success: true,
            message: 'Deep scan started — discovering and checking all links',
            crawlJobId: crawlJob.id,
        })
    } catch (error) {
        console.error('Manual crawl error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// GET /api/websites/[id]/crawl - Get crawl job status
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        // Verify ownership
        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
        })

        if (!website) {
            return NextResponse.json({ error: 'Website not found' }, { status: 404 })
        }

        // Get latest crawl job
        const crawlJob = await prisma.crawlJob.findFirst({
            where: { websiteId: website.id },
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({ crawlJob })
    } catch (error) {
        console.error('Get crawl status error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
