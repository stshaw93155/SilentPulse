import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { runDeepScan } from '@/lib/monitoring/monitor-engine'
import { PLAN_LIMITS, CRAWL_FREQUENCY_HOURS } from '@/lib/payment/plans'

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

        // Check frequency limit - get last successful crawl
        const lastCrawl = await prisma.crawlJob.findFirst({
            where: {
                websiteId: website.id,
                status: 'COMPLETED',
            },
            orderBy: { finishedAt: 'desc' },
        })

        if (lastCrawl && lastCrawl.finishedAt) {
            const crawlFrequencyHours = CRAWL_FREQUENCY_HOURS[planLimits.crawlFrequency]
            const hoursSinceLastCrawl = (Date.now() - lastCrawl.finishedAt.getTime()) / (1000 * 60 * 60)

            if (hoursSinceLastCrawl < crawlFrequencyHours) {
                const hoursRemaining = Math.ceil(crawlFrequencyHours - hoursSinceLastCrawl)
                const daysRemaining = Math.floor(hoursRemaining / 24)

                let timeRemaining = ''
                if (daysRemaining > 0) {
                    timeRemaining = `${daysRemaining} day${daysRemaining > 1 ? 's' : ''}`
                } else {
                    timeRemaining = `${hoursRemaining} hour${hoursRemaining > 1 ? 's' : ''}`
                }

                return NextResponse.json(
                    {
                        error: 'Scan frequency limit reached',
                        message: `Your ${website.user.planTier} plan allows ${planLimits.crawlFrequency} scans. Next scan available in ${timeRemaining}.`,
                        nextScanAvailable: new Date(lastCrawl.finishedAt.getTime() + crawlFrequencyHours * 60 * 60 * 1000),
                        planFrequency: planLimits.crawlFrequency,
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
