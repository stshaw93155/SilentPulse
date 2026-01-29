import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { checkUptime } from '@/lib/monitoring'
import { sendAlertEmail } from '@/lib/email'
import { calculateUptimePercentage } from '@/lib/monitoring'

// GET /api/cron/uptime - Run scheduled uptime checks
// This should be called by a cron job (e.g., Vercel Cron)
export async function GET() {
    try {
        const now = new Date()

        // Get websites due for checking with user info for email alerts
        const websites = await prisma.website.findMany({
            where: {
                isActive: true,
            },
            include: {
                uptimeChecks: {
                    orderBy: { checkedAt: 'desc' },
                    take: 1,
                },
                user: {
                    select: {
                        email: true,
                        name: true,
                    },
                },
            },
        })

        const websitesToCheck = websites.filter(w => {
            if (w.uptimeChecks.length === 0) return true
            const lastCheck = new Date(w.uptimeChecks[0].checkedAt)
            const intervalMs = w.checkInterval * 60 * 1000
            return now.getTime() - lastCheck.getTime() >= intervalMs
        })

        console.log(`Checking ${websitesToCheck.length} websites...`)

        const results = await Promise.allSettled(
            websitesToCheck.map(async website => {
                const result = await checkUptime(website.url)

                // Save check result
                const uptimeCheck = await prisma.uptimeCheck.create({
                    data: {
                        websiteId: website.id,
                        isUp: result.isUp,
                        statusCode: result.statusCode,
                        responseTime: result.responseTime,
                        errorMessage: result.errorMessage,
                    },
                })

                // Handle incident creation/resolution
                const previousCheck = website.uptimeChecks[0]

                if (!result.isUp && (previousCheck?.isUp ?? true)) {
                    // Site went down - create incident
                    await prisma.incident.create({
                        data: {
                            websiteId: website.id,
                            incidentType: 'DOWNTIME',
                            details: { errorMessage: result.errorMessage },
                        },
                    })

                    // Send downtime alert email
                    if (website.user?.email) {
                        const allChecks = await prisma.uptimeCheck.findMany({
                            where: { websiteId: website.id },
                            orderBy: { checkedAt: 'desc' },
                            take: 100,
                        })
                        const uptime = calculateUptimePercentage(allChecks.map(c => ({ isUp: c.isUp, checkedAt: c.checkedAt })))

                        await sendAlertEmail({
                            type: 'downtime',
                            websiteName: website.name,
                            websiteUrl: website.url,
                            userEmail: website.user.email,
                            details: {
                                errorMessage: result.errorMessage || undefined,
                                statusCode: result.statusCode,
                                uptime,
                                timestamp: now,
                            },
                            dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/websites/${website.id}`,
                        })
                    }
                } else if (result.isUp && previousCheck && !previousCheck.isUp) {
                    // Site came back up - resolve incident
                    const activeIncident = await prisma.incident.findFirst({
                        where: { websiteId: website.id, resolvedAt: null },
                        orderBy: { startedAt: 'desc' },
                    })

                    if (activeIncident) {
                        const duration = Math.floor(
                            (now.getTime() - new Date(activeIncident.startedAt).getTime()) / 1000
                        )
                        await prisma.incident.update({
                            where: { id: activeIncident.id },
                            data: { resolvedAt: now, duration },
                        })

                        // Send recovery alert email
                        if (website.user?.email) {
                            await sendAlertEmail({
                                type: 'recovery',
                                websiteName: website.name,
                                websiteUrl: website.url,
                                userEmail: website.user.email,
                                details: {
                                    responseTime: result.responseTime,
                                    timestamp: now,
                                },
                                dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/websites/${website.id}`,
                            })
                        }
                    }
                }

                // Check for slow response time (>1000ms) and send alert
                if (result.isUp && result.responseTime > 1000) {
                    // Only alert once per hour to avoid spam
                    const recentSlowAlerts = await prisma.uptimeCheck.findMany({
                        where: {
                            websiteId: website.id,
                            responseTime: { gt: 1000 },
                            checkedAt: { gte: new Date(now.getTime() - 60 * 60 * 1000) },
                        },
                    })

                    // Only send if this is the first slow response in the past hour
                    if (recentSlowAlerts.length === 1 && website.user?.email) {
                        await sendAlertEmail({
                            type: 'slow_response',
                            websiteName: website.name,
                            websiteUrl: website.url,
                            userEmail: website.user.email,
                            details: {
                                responseTime: result.responseTime,
                                statusCode: result.statusCode,
                                timestamp: now,
                            },
                            dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/websites/${website.id}`,
                        })
                    }
                }

                return { websiteId: website.id, isUp: result.isUp }
            })
        )

        const successful = results.filter(r => r.status === 'fulfilled').length
        const failed = results.filter(r => r.status === 'rejected').length

        return NextResponse.json({
            message: `Checked ${websitesToCheck.length} websites`,
            successful,
            failed,
            timestamp: now.toISOString(),
        })
    } catch (error) {
        console.error('Cron uptime check error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
