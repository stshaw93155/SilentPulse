import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { crawlForBrokenLinks } from '@/lib/monitoring'
import { sendAlertEmail } from '@/lib/email'
import { canSendEmail, trackEmailSent } from '@/lib/email-quota'
import { canSendAlertType, PLAN_LIMITS } from '@/lib/plans'

// GET /api/cron/crawl - Run scheduled broken link checks
export async function GET() {
    try {
        // Get pending crawl jobs
        const jobs = await prisma.crawlJob.findMany({
            where: { status: 'PENDING' },
            include: {
                website: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                planTier: true,
                                email: true,
                            }
                        },
                    },
                },
            },
            take: 5, // Process 5 jobs at a time
        })

        if (jobs.length === 0) {
            return NextResponse.json({ message: 'No pending crawl jobs' })
        }

        console.log(`Processing ${jobs.length} crawl jobs...`)

        const results = await Promise.allSettled(
            jobs.map(async job => {
                // Mark as in progress
                await prisma.crawlJob.update({
                    where: { id: job.id },
                    data: { status: 'RUNNING', startedAt: new Date() },
                })

                try {
                    // Determine max pages based on plan
                    // Use new PLAN_LIMITS, default to 10 if not found (e.g. invalid plan)
                    const maxPages = PLAN_LIMITS[job.website.user.planTier as keyof typeof PLAN_LIMITS]?.maxPagesPerCrawl || 10

                    const brokenLinks = await crawlForBrokenLinks(job.website.url, maxPages)

                    // Clear old unresolved links and save new ones
                    await prisma.brokenLink.updateMany({
                        where: { websiteId: job.websiteId, isResolved: false },
                        data: { isResolved: true },
                    })

                    if (brokenLinks.length > 0) {
                        await prisma.brokenLink.createMany({
                            data: brokenLinks.map(link => ({
                                websiteId: job.websiteId,
                                url: link.brokenUrl,
                                sourceUrl: link.sourceUrl,
                                brokenUrl: link.brokenUrl,
                                linkText: link.linkText || null,
                                errorType: link.errorType,
                                statusCode: link.statusCode || null,
                                linkType: link.linkType || 'INTERNAL',
                            })),
                        })

                        // Send broken links alert email (with quota check)
                        if (job.website.user.email) {
                            const quotaCheck = await canSendEmail(job.website.user.id, 'broken_links')
                            const canSendType = canSendAlertType(job.website.user.planTier as any, 'broken_links')

                            if (quotaCheck.allowed && canSendType) {
                                await sendAlertEmail({
                                    type: 'broken_links',
                                    websiteName: job.website.name,
                                    websiteUrl: job.website.url,
                                    userEmail: job.website.user.email,
                                    details: {
                                        brokenLinks: brokenLinks.map(link => ({
                                            url: link.brokenUrl,
                                            errorType: link.errorType,
                                        })),
                                        timestamp: new Date(),
                                    },
                                    dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/websites/${job.websiteId}`,
                                })

                                await trackEmailSent(job.website.user.id, 'broken_links', job.website.user.email, job.websiteId)
                            } else {
                                console.log(`Broken links alert skipped for ${job.website.name}: quota=${quotaCheck.allowed}`)
                            }
                        }
                    }

                    // Mark job as completed
                    await prisma.crawlJob.update({
                        where: { id: job.id },
                        data: {
                            status: 'COMPLETED',
                            finishedAt: new Date(),
                            pagesScanned: brokenLinks.length > 0 ? maxPages : 1,
                            linksFound: brokenLinks.length,
                        },
                    })

                    return { jobId: job.id, brokenLinksFound: brokenLinks.length }
                } catch (error) {
                    // Mark job as failed
                    await prisma.crawlJob.update({
                        where: { id: job.id },
                        data: {
                            status: 'FAILED',
                            finishedAt: new Date(),
                            errorMessage: error instanceof Error ? error.message : 'Unknown error',
                        },
                    })
                    throw error
                }
            })
        )

        const successful = results.filter(r => r.status === 'fulfilled').length
        const failed = results.filter(r => r.status === 'rejected').length

        // Schedule next crawl jobs for websites that need them
        const now = new Date()
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

        const websitesNeedingCrawl = await prisma.website.findMany({
            where: {
                isActive: true,
                OR: [
                    { crawlJobs: { none: {} } },
                    {
                        crawlJobs: {
                            none: {
                                OR: [
                                    { status: 'PENDING' },
                                    { status: 'RUNNING' },
                                    { finishedAt: { gte: oneDayAgo } },
                                ],
                            },
                        },
                    },
                ],
            },
            take: 10,
        })

        if (websitesNeedingCrawl.length > 0) {
            await prisma.crawlJob.createMany({
                data: websitesNeedingCrawl.map(w => ({
                    websiteId: w.id,
                    status: 'PENDING',
                })),
            })
        }

        return NextResponse.json({
            message: `Processed ${jobs.length} crawl jobs`,
            successful,
            failed,
            newJobsScheduled: websitesNeedingCrawl.length,
        })
    } catch (error) {
        console.error('Cron crawl error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
