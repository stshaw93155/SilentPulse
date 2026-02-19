import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import axios from 'axios'
import { buildAlertContext, createAlertIncident } from '@/lib/alerts/context-engine'
import { generateAlertSubject, generateAlertBody } from '@/lib/alerts/email-templates'
import { sendEmail } from '@/lib/email'

const REGIONS = ['us-east', 'us-west', 'eu-west', 'asia-pacific'] as const
type Region = typeof REGIONS[number]

/**
 * GET /api/cron/regional-check?region=us-east
 * Checks uptime for all active websites from a specific region
 * Called by GitHub Actions matrix from different geographic regions
 */
export async function GET(req: NextRequest) {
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

        // Get region from query (defaults to 'global' for backward compatibility)
        const region = (req.nextUrl.searchParams.get('region') || 'global') as Region | 'global'

        console.log(`[Regional Cron] Starting checks from region: ${region}`)

        // Get all active websites
        const websites = await prisma.website.findMany({
            where: {
                isActive: true,
            },
            include: {
                user: {
                    select: {
                        email: true,
                        name: true,
                    },
                },
            },
        })

        const results = []

        for (const website of websites) {
            try {
                const startTime = Date.now()

                // Make HTTP request with timeout
                const response = await axios.get(website.url, {
                    timeout: 10000,
                    validateStatus: () => true,
                    maxRedirects: 5,
                })

                const executionTime = Date.now() - startTime
                const isUp = response.status >= 200 && response.status < 500
                const statusCode = response.status

                // Save uptime check with region
                await prisma.uptimeCheck.create({
                    data: {
                        websiteId: website.id,
                        isUp,
                        responseTime: executionTime,
                        statusCode,
                        checkedAt: new Date(),
                        status: isUp ? 'UP' : 'DOWN',
                        region,
                        executionTime,
                    },
                })

                // Update or create regional health record
                if (region !== 'global') {
                    await prisma.regionalHealth.upsert({
                        where: {
                            websiteId_region: {
                                websiteId: website.id,
                                region,
                            },
                        },
                        create: {
                            websiteId: website.id,
                            region,
                            isHealthy: isUp,
                            lastCheckAt: new Date(),
                            lastSuccessAt: isUp ? new Date() : undefined,
                            lastFailureAt: !isUp ? new Date() : undefined,
                            consecutiveFailures: isUp ? 0 : 1,
                            consecutiveSuccesses: isUp ? 1 : 0,
                            avgResponseTime: executionTime,
                        },
                        update: {
                            isHealthy: isUp,
                            lastCheckAt: new Date(),
                            lastSuccessAt: isUp ? new Date() : undefined,
                            lastFailureAt: !isUp ? new Date() : undefined,
                            consecutiveFailures: isUp ? 0 : { increment: 1 },
                            consecutiveSuccesses: isUp ? { increment: 1 } : 0,
                            avgResponseTime: executionTime,
                        },
                    })
                }

                // Smart alerting: only alert if multiple regions are down
                if (!isUp && region !== 'global') {
                    // Check how many regions are now unhealthy
                    const unhealthyRegionsCount = await prisma.regionalHealth.count({
                        where: {
                            websiteId: website.id,
                            isHealthy: false,
                        },
                    })

                    // Only send alert if 2+ regions are down (global issue)
                    // or if this is a critical region with 3+ consecutive failures
                    const regionalHealth = await prisma.regionalHealth.findUnique({
                        where: {
                            websiteId_region: {
                                websiteId: website.id,
                                region,
                            },
                        },
                    })

                    const shouldAlert = unhealthyRegionsCount >= 2 ||
                        (regionalHealth && regionalHealth.consecutiveFailures >= 3)

                    if (shouldAlert) {
                        console.log(`[Regional Cron] Multi-region outage detected for ${website.name}`)

                        // Get all regional statuses for context
                        const allRegionalHealth = await prisma.regionalHealth.findMany({
                            where: { websiteId: website.id },
                        })

                        // Build alert context with geographic data
                        const context = await buildAlertContext(
                            website.id,
                            'DOWNTIME',
                            {
                                errorCode: statusCode,
                                errorMessage: `HTTP ${statusCode} from ${region}`,
                                affectedUrl: website.url,
                                responseTime: executionTime,
                            }
                        )

                        // Enhance with regional data
                        context.rootCauseHints.geographicPattern = {
                            affectedRegions: allRegionalHealth
                                .filter(r => !r.isHealthy)
                                .map(r => r.region),
                            totalRegions: allRegionalHealth.length,
                        }

                        // Create incident
                        const incident = await createAlertIncident(
                            website.id,
                            context,
                            {
                                errorCode: statusCode,
                                errorMessage: `Multi-region outage (${unhealthyRegionsCount} regions affected)`,
                                affectedUrl: website.url,
                                responseTime: executionTime,
                            }
                        )

                        // Send enhanced alert with geographic info
                        const subject = generateAlertSubject({
                            websiteName: website.name,
                            websiteUrl: website.url,
                            incident: context,
                            incidentUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/incidents/${incident.id}`,
                        })

                        const body = generateAlertBody({
                            websiteName: website.name,
                            websiteUrl: website.url,
                            incident: context,
                            incidentUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/incidents/${incident.id}`,
                        })

                        await sendEmail({
                            to: website.user.email,
                            subject,
                            text: body,
                            html: body.replace(/\n/g, '<br>'),
                        })
                    }
                }

                // If up and was previously down in this region, check for recovery
                if (isUp && region !== 'global') {
                    const regionalHealth = await prisma.regionalHealth.findUnique({
                        where: {
                            websiteId_region: {
                                websiteId: website.id,
                                region,
                            },
                        },
                    })

                    // If this region just recovered, check if all regions are now healthy
                    if (regionalHealth && !regionalHealth.isHealthy) {
                        const allHealthy = await prisma.regionalHealth.count({
                            where: {
                                websiteId: website.id,
                                isHealthy: false,
                            },
                        }) === 0

                        if (allHealthy) {
                            // All regions recovered - resolve incident
                            const openIncident = await prisma.alertIncident.findFirst({
                                where: {
                                    websiteId: website.id,
                                    incidentType: 'DOWNTIME',
                                    resolvedAt: null,
                                },
                                orderBy: {
                                    detectedAt: 'desc',
                                },
                            })

                            if (openIncident) {
                                const resolvedAt = new Date()
                                const resolutionTimeSeconds = Math.floor(
                                    (resolvedAt.getTime() - new Date(openIncident.detectedAt).getTime()) / 1000
                                )

                                await prisma.alertIncident.update({
                                    where: { id: openIncident.id },
                                    data: {
                                        resolvedAt,
                                        resolutionTimeSeconds,
                                        autoResolved: true,
                                    },
                                })

                                // Send recovery email
                                await sendEmail({
                                    to: website.user.email,
                                    subject: `✅ RESOLVED: ${website.name} - All Regions Healthy`,
                                    text: `All geographic regions are now healthy for ${website.name}.\n\nTotal downtime: ${Math.floor(resolutionTimeSeconds / 60)} minutes`,
                                    html: `<p>All geographic regions are now healthy for <strong>${website.name}</strong>.</p><p>Total downtime: ${Math.floor(resolutionTimeSeconds / 60)} minutes</p>`,
                                })
                            }
                        }
                    }
                }

                results.push({
                    website: website.name,
                    region,
                    status: isUp ? 'UP' : 'DOWN',
                    statusCode,
                    responseTime: executionTime,
                })

            } catch (error) {
                console.error(`[Regional Cron] Error checking ${website.name}:`, error)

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
                        region,
                    },
                })

                // Update regional health as unhealthy
                if (region !== 'global') {
                    await prisma.regionalHealth.upsert({
                        where: {
                            websiteId_region: {
                                websiteId: website.id,
                                region,
                            },
                        },
                        create: {
                            websiteId: website.id,
                            region,
                            isHealthy: false,
                            lastCheckAt: new Date(),
                            lastFailureAt: new Date(),
                            consecutiveFailures: 1,
                        },
                        update: {
                            isHealthy: false,
                            lastCheckAt: new Date(),
                            lastFailureAt: new Date(),
                            consecutiveFailures: { increment: 1 },
                            consecutiveSuccesses: 0,
                        },
                    })
                }

                results.push({
                    website: website.name,
                    region,
                    status: 'ERROR',
                    error: error instanceof Error ? error.message : 'Unknown error',
                })
            }
        }

        console.log(`[Regional Cron] Completed ${results.length} checks from region: ${region}`)

        return NextResponse.json({
            success: true,
            region,
            checked: results.length,
            results,
        })

    } catch (error) {
        console.error('[Regional Cron] Error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
