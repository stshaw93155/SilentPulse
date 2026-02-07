import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { crawlForBrokenLinks } from '@/lib/monitoring'
import { PLAN_LIMITS, CRAWL_FREQUENCY_HOURS } from '@/lib/plans'
import { sendAlertEmail } from '@/lib/email'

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

        // Check if there's already a running crawl
        const existingCrawl = await prisma.crawlJob.findFirst({
            where: { websiteId: website.id, status: 'RUNNING' },
        })

        if (existingCrawl) {
            return NextResponse.json(
                { error: 'A crawl is already in progress for this website' },
                { status: 409 }
            )
        }

        // Create crawl job
        const crawlJob = await prisma.crawlJob.create({
            data: {
                websiteId: website.id,
                status: 'RUNNING',
                startedAt: new Date(),
            },
        })

        // Determine max pages based on plan (already retrieved above)
        const maxPages = planLimits.maxPagesPerCrawl || 10

        // Start crawl in background (don't await)
        crawlForBrokenLinks(website.url, maxPages)
            .then(async (brokenLinks) => {
                try {
                    // Mark old broken links as resolved
                    await prisma.brokenLink.updateMany({
                        where: { websiteId: website.id, isResolved: false },
                        data: { isResolved: true },
                    })

                    // Save new broken links
                    if (brokenLinks.length > 0) {
                        await prisma.brokenLink.createMany({
                            data: brokenLinks.map(link => ({
                                websiteId: website.id,
                                url: link.brokenUrl, // URL field required by schema
                                sourceUrl: link.sourceUrl,
                                brokenUrl: link.brokenUrl,
                                linkText: link.linkText,
                                errorType: link.errorType,
                                statusCode: link.statusCode,
                                linkType: link.linkType,
                            })),
                        })
                    }

                    // ✅ ALWAYS send scan completion email (moved outside if block)
                    if (website.user.email) {
                        // Import email quota functions
                        const { canSendEmail } = await import('@/lib/email-quota')

                        // Check if user can receive emails and hasn't opted out
                        const canSend = await canSendEmail(website.userId, 'broken_links')

                        if (canSend) {
                            await sendAlertEmail({
                                type: 'broken_links',
                                websiteName: website.name,
                                websiteUrl: website.url,
                                userEmail: website.user.email,
                                details: {
                                    brokenLinks: brokenLinks.map(link => ({
                                        url: link.brokenUrl,
                                        errorType: link.errorType,
                                    })),
                                    timestamp: new Date(),
                                },
                                dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/websites/${website.id}`,
                            }).catch(err => console.error('Failed to send broken links email:', err))

                            console.log(`✅ Scan completion email sent to ${website.user.email}: ${brokenLinks.length} broken links found`)
                        } else {
                            console.log(`❌ Email quota exceeded or user opted out - skipping notification`)
                        }
                    }

                    // Update crawl job as completed
                    await prisma.crawlJob.update({
                        where: { id: crawlJob.id },
                        data: {
                            status: 'COMPLETED',
                            finishedAt: new Date(),
                            pagesScanned: maxPages,
                            linksFound: brokenLinks.length,
                        },
                    })

                    console.log(`Crawl completed for ${website.url}: ${brokenLinks.length} broken links found`)
                } catch (error) {
                    console.error('Error saving crawl results:', error)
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
                console.error('Crawl error:', error)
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
            message: 'Crawl started in background',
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
