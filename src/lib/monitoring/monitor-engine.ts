/**
 * Monitor Engine — Automated Plan-Based Website Monitoring
 *
 * Runs uptime checks and broken link scans on schedule,
 * respecting each user's plan tier limits.
 */

import prisma from '@/lib/database'
import { checkUptime, crawlForBrokenLinks } from '@/lib/monitoring'
import { dispatchAlerts } from '@/lib/alerts/dispatcher'
import { PLAN_LIMITS, CRAWL_FREQUENCY_HOURS, type PlanTier } from '@/lib/payment/plans'

// ─── Types ───────────────────────────────────────────────

interface MonitorResult {
    websiteId: string
    websiteName: string
    action: 'uptime' | 'link_scan' | 'skipped'
    status: string
    details?: Record<string, any>
}

// ─── Uptime Monitor ─────────────────────────────────────

/**
 * Run uptime checks for all websites that are due, based on plan intervals.
 * Returns an array of results for logging.
 */
export async function runScheduledUptimeChecks(): Promise<MonitorResult[]> {
    const results: MonitorResult[] = []

    // Fetch all active websites with user plan info
    const websites = await prisma.website.findMany({
        where: { isActive: true },
        include: {
            user: {
                select: {
                    id: true,
                    email: true,
                    name: true,
                    planTier: true,
                },
            },
        },
    })

    console.log(`[MONITOR] Found ${websites.length} active websites`)

    for (const website of websites) {
        const planTier = (website.user.planTier || 'FREE') as PlanTier
        const planLimits = PLAN_LIMITS[planTier] || PLAN_LIMITS.FREE
        const checkIntervalMs = planLimits.checkInterval * 60 * 1000

        // Skip if checked within this plan's interval
        if (website.lastCheck) {
            const timeSinceLastCheck = Date.now() - new Date(website.lastCheck).getTime()
            if (timeSinceLastCheck < checkIntervalMs) {
                results.push({
                    websiteId: website.id,
                    websiteName: website.name,
                    action: 'skipped',
                    status: `Checked ${Math.round(timeSinceLastCheck / 1000)}s ago (interval: ${planLimits.checkInterval}min)`,
                })
                continue
            }
        }

        try {
            // Run uptime check
            const check = await checkUptime(website.url, 10000)

            // Save the check
            await prisma.uptimeCheck.create({
                data: {
                    websiteId: website.id,
                    isUp: check.isUp,
                    responseTime: check.responseTime,
                    statusCode: check.statusCode || 0,
                    errorMessage: check.errorMessage,
                    checkedAt: new Date(),
                    status: check.isUp ? 'UP' : 'DOWN',
                    executionTime: check.responseTime,
                },
            })

            // Track previous status for transition detection
            const previousStatus = website.status

            // Update website record
            await prisma.website.update({
                where: { id: website.id },
                data: {
                    lastCheck: new Date(),
                    status: check.isUp ? 'ACTIVE' : 'DOWN',
                    responseTime: check.responseTime,
                    isUp: check.isUp,
                },
            })

            // ─── Downtime detection → dispatch alerts ───
            if (!check.isUp && previousStatus === 'ACTIVE') {
                console.log(`[MONITOR] 🔴 ${website.name} is DOWN → dispatching alerts`)

                // Create incident record
                try {
                    await prisma.alertIncident.create({
                        data: {
                            websiteId: website.id,
                            incidentType: 'DOWNTIME',
                            severity: 'HIGH',
                            errorCode: check.statusCode,
                            errorMessage: check.errorMessage || `HTTP ${check.statusCode}`,
                            affectedUrl: website.url,
                            responseTime: check.responseTime,
                            detectedAt: new Date(),
                        },
                    })
                } catch (e) {
                    console.error(`[MONITOR] Failed to create incident:`, e)
                }

                // Dispatch through AlertConfig
                await dispatchAlerts(website.user.id, {
                    type: 'downtime',
                    websiteName: website.name,
                    websiteUrl: website.url,
                    websiteId: website.id,
                    details: {
                        errorMessage: check.errorMessage || undefined,
                        statusCode: check.statusCode,
                        responseTime: check.responseTime,
                        timestamp: new Date(),
                    },
                }).catch(err => console.error(`[MONITOR] Dispatch error:`, err))
            }

            // ─── Recovery detection → dispatch alerts ───
            if (check.isUp && previousStatus === 'DOWN') {
                console.log(`[MONITOR] 🟢 ${website.name} is RECOVERED → dispatching alerts`)

                // Resolve open incident
                const openIncident = await prisma.alertIncident.findFirst({
                    where: {
                        websiteId: website.id,
                        incidentType: 'DOWNTIME',
                        resolvedAt: null,
                    },
                    orderBy: { detectedAt: 'desc' },
                })

                if (openIncident) {
                    const resolvedAt = new Date()
                    const resolutionTimeSeconds = Math.floor(
                        (resolvedAt.getTime() - new Date(openIncident.detectedAt).getTime()) / 1000
                    )
                    await prisma.alertIncident.update({
                        where: { id: openIncident.id },
                        data: { resolvedAt, resolutionTimeSeconds, autoResolved: true },
                    })
                }

                // Dispatch recovery alert
                await dispatchAlerts(website.user.id, {
                    type: 'recovery',
                    websiteName: website.name,
                    websiteUrl: website.url,
                    websiteId: website.id,
                    details: {
                        statusCode: check.statusCode,
                        responseTime: check.responseTime,
                        timestamp: new Date(),
                    },
                }).catch(err => console.error(`[MONITOR] Dispatch error:`, err))
            }

            // ─── Slow response detection ───
            if (check.isUp && check.responseTime > 5000) {
                console.log(`[MONITOR] 🟡 ${website.name} is SLOW (${check.responseTime}ms)`)

                await dispatchAlerts(website.user.id, {
                    type: 'slow_response',
                    websiteName: website.name,
                    websiteUrl: website.url,
                    websiteId: website.id,
                    details: {
                        responseTime: check.responseTime,
                        statusCode: check.statusCode,
                        timestamp: new Date(),
                    },
                }).catch(err => console.error(`[MONITOR] Dispatch error:`, err))
            }

            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'uptime',
                status: check.isUp ? 'UP' : 'DOWN',
                details: {
                    statusCode: check.statusCode,
                    responseTime: check.responseTime,
                    plan: planTier,
                    interval: `${planLimits.checkInterval}min`,
                },
            })

        } catch (error) {
            console.error(`[MONITOR] Error checking ${website.name}:`, error)

            // Save failed check
            await prisma.uptimeCheck.create({
                data: {
                    websiteId: website.id,
                    isUp: false,
                    responseTime: 0,
                    statusCode: 0,
                    errorMessage: error instanceof Error ? error.message : 'Unknown error',
                    checkedAt: new Date(),
                    status: 'DOWN',
                },
            })

            await prisma.website.update({
                where: { id: website.id },
                data: {
                    status: 'DOWN',
                    isUp: false,
                    lastCheck: new Date(),
                },
            })

            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'uptime',
                status: 'ERROR',
                details: { error: error instanceof Error ? error.message : 'Unknown' },
            })
        }
    }

    return results
}

// ─── Broken Link Scanner ────────────────────────────────

/**
 * Run broken link scans for all websites that are due, based on plan crawlFrequency.
 * Only scans up to maxPagesPerCrawl for each website.
 */
export async function runScheduledLinkScans(): Promise<MonitorResult[]> {
    const results: MonitorResult[] = []

    const websites = await prisma.website.findMany({
        where: { isActive: true },
        include: {
            user: {
                select: {
                    id: true,
                    email: true,
                    name: true,
                    planTier: true,
                },
            },
        },
    })

    for (const website of websites) {
        const planTier = (website.user.planTier || 'FREE') as PlanTier
        const planLimits = PLAN_LIMITS[planTier] || PLAN_LIMITS.FREE

        // Skip plans with no crawl access
        if (planLimits.maxPagesPerCrawl <= 0) {
            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'skipped',
                status: `${planTier} plan has no crawl access`,
            })
            continue
        }

        // Check if due for scan based on crawlFrequency
        const crawlIntervalMs = CRAWL_FREQUENCY_HOURS[planLimits.crawlFrequency] * 60 * 60 * 1000

        if (website.lastScanAt) {
            const timeSinceLastScan = Date.now() - new Date(website.lastScanAt).getTime()
            if (timeSinceLastScan < crawlIntervalMs) {
                results.push({
                    websiteId: website.id,
                    websiteName: website.name,
                    action: 'skipped',
                    status: `Last scan ${Math.round(timeSinceLastScan / 3600000)}h ago (frequency: ${planLimits.crawlFrequency})`,
                })
                continue
            }
        }

        try {
            console.log(`[MONITOR] 🔗 Scanning links for ${website.name} (max ${planLimits.maxPagesPerCrawl} pages)`)

            const brokenLinks = await crawlForBrokenLinks(website.url, planLimits.maxPagesPerCrawl)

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
                        url: link.brokenUrl,
                        sourceUrl: link.sourceUrl,
                        brokenUrl: link.brokenUrl,
                        linkText: link.linkText,
                        errorType: link.errorType,
                        statusCode: link.statusCode,
                        linkType: link.linkType,
                    })),
                })
            }

            // Update website scan stats
            const totalBroken = await prisma.brokenLink.count({
                where: { websiteId: website.id, isResolved: false },
            })

            await prisma.website.update({
                where: { id: website.id },
                data: {
                    brokenLinksCount: totalBroken,
                    lastScanBroken: brokenLinks.length,
                    lastScanAt: new Date(),
                },
            })

            // Dispatch broken links alert
            await dispatchAlerts(website.user.id, {
                type: 'broken_links',
                websiteName: website.name,
                websiteUrl: website.url,
                websiteId: website.id,
                details: {
                    brokenLinks: brokenLinks.map(l => ({
                        url: l.brokenUrl,
                        errorType: l.errorType,
                    })),
                    timestamp: new Date(),
                },
            }).catch(err => console.error(`[MONITOR] Dispatch error:`, err))

            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'link_scan',
                status: `${brokenLinks.length} broken links found`,
                details: {
                    plan: planTier,
                    maxPages: planLimits.maxPagesPerCrawl,
                    brokenCount: brokenLinks.length,
                },
            })

        } catch (error) {
            console.error(`[MONITOR] Error scanning ${website.name}:`, error)
            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'link_scan',
                status: 'ERROR',
                details: { error: error instanceof Error ? error.message : 'Unknown' },
            })
        }
    }

    return results
}
