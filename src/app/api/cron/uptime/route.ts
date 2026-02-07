import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { checkUptime } from '@/lib/monitoring'
import { sendAlertEmail } from '@/lib/email'
import { calculateUptimePercentage } from '@/lib/monitoring'
import { canSendEmail, trackEmailSent, shouldThrottleAlert, updateAlertCooldown } from '@/lib/email-quota'
import { canSendAlertType } from '@/lib/plans'
import { isUptimeChecksEnabled } from '@/lib/feature-flags'

// GET /api/cron/uptime - Run scheduled uptime checks
// This should be called by a cron job (e.g., Vercel Cron)
export async function GET() {
    // 🔥 KILL SWITCH: Check if uptime checks are enabled
    if (!isUptimeChecksEnabled()) {
        console.log('⚠️ Uptime checks disabled via kill switch')
        return NextResponse.json(
            {
                message: 'Uptime checks are currently disabled',
                disabled: true,
                timestamp: new Date().toISOString()
            },
            { status: 200 }
        )
    }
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
                        planTier: true,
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
                try {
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

                        // Send downtime alert email (with quota check)
                        if (website.user?.email) {
                            // Check email quota, cooldown, and plan permissions
                            const quotaCheck = await canSendEmail(website.userId, 'downtime')
                            const isThrottled = await shouldThrottleAlert(website.id, 'downtime')
                            const canSendType = canSendAlertType(website.user.planTier, 'downtime')

                            if (quotaCheck.allowed && !isThrottled && canSendType) {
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

                                // Track email sent and update cooldown
                                await trackEmailSent(website.userId, 'downtime', website.user.email, website.id)
                                await updateAlertCooldown(website.id, 'downtime')
                            } else {
                                console.log(`Downtime alert skipped for ${website.name}: quota=${quotaCheck.allowed}, throttled=${isThrottled}, planAllows=${canSendType}`)
                            }
                        }
                    } else if (result.isUp && previousCheck && !previousCheck.isUp) {
                        // Site came back up - resolve incident
                        const activeIncident = await prisma.incident.findFirst({
                            where: { websiteId: website.id, status: 'OPEN' },
                            orderBy: { startedAt: 'desc' },
                        })

                        if (activeIncident) {
                            const duration = Math.floor(
                                (now.getTime() - new Date(activeIncident.startedAt).getTime()) / 1000
                            )
                            await prisma.incident.update({
                                where: { id: activeIncident.id },
                                data: { status: 'RESOLVED', duration },
                            })

                            // Send recovery alert email (with quota check)
                            if (website.user?.email) {
                                const quotaCheck = await canSendEmail(website.userId, 'recovery')
                                const isThrottled = await shouldThrottleAlert(website.id, 'recovery')
                                const canSendType = canSendAlertType(website.user.planTier, 'recovery')

                                if (quotaCheck.allowed && !isThrottled && canSendType) {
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

                                    await trackEmailSent(website.userId, 'recovery', website.user.email, website.id)
                                    await updateAlertCooldown(website.id, 'recovery')
                                }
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

                        // Only send if this is the first slow response in the past hour (with quota check)
                        if (recentSlowAlerts.length === 1 && website.user?.email) {
                            const quotaCheck = await canSendEmail(website.userId, 'slow_response')
                            const canSendType = canSendAlertType(website.user.planTier, 'slow_response')

                            if (quotaCheck.allowed && canSendType) {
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

                                await trackEmailSent(website.userId, 'slow_response', website.user.email, website.id)
                            }
                        }
                    }

                    return { websiteId: website.id, isUp: result.isUp, success: true }
                } catch (websiteError) {
                    // Catch errors for individual website checks to prevent cascade failures
                    console.error(`Error checking website ${website.name}:`, websiteError)
                    return {
                        websiteId: website.id,
                        isUp: false,
                        success: false,
                        error: websiteError instanceof Error ? websiteError.message : 'Unknown error'
                    }
                }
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
        console.error('🚨 CRITICAL: Cron uptime check error:', error)

        // Log to error tracking service in production
        // await logError('cron_uptime', error)

        return NextResponse.json(
            {
                error: 'Uptime check failed',
                message: error instanceof Error ? error.message : 'Unknown error',
                timestamp: new Date().toISOString()
            },
            { status: 500 }
        )
    }
}
