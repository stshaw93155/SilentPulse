import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'

const REGION_CONFIG: Record<string, { name: string; emoji: string }> = {
    'us-east': { name: 'US East', emoji: '🇺🇸' },
    'us-west': { name: 'US West', emoji: '🌉' },
    'eu-west': { name: 'EU West', emoji: '🇪🇺' },
    'asia-pacific': { name: 'Asia Pacific', emoji: '🌏' },
}

/**
 * GET /api/dashboard/regional-health
 * Returns aggregated regional health status for all user websites
 */
export async function GET(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session?.userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Get all websites for user
        const websites = await prisma.website.findMany({
            where: { userId: session.userId },
            select: { id: true },
        })

        if (websites.length === 0) {
            return NextResponse.json({
                overall: 'HEALTHY',
                healthyRegions: 0,
                totalRegions: 0,
                regions: [],
                trend: 'STABLE',
            })
        }

        const websiteIds = websites.map(w => w.id)

        // Get regional health for all user websites
        const regionalHealth = await prisma.regionalHealth.findMany({
            where: {
                websiteId: { in: websiteIds },
            },
        })

        if (regionalHealth.length === 0) {
            return NextResponse.json({
                overall: 'HEALTHY',
                healthyRegions: 0,
                totalRegions: 0,
                regions: [],
                trend: 'STABLE',
            })
        }

        // Aggregate by region
        const regionMap = new Map<string, {
            healthy: number
            total: number
            avgResponseTime: number[]
            lastCheckAt: Date | null
        }>()

        for (const health of regionalHealth) {
            const existing = regionMap.get(health.region) || {
                healthy: 0,
                total: 0,
                avgResponseTime: [],
                lastCheckAt: null,
            }

            existing.total++
            if (health.isHealthy) {
                existing.healthy++
            }
            if (health.avgResponseTime) {
                existing.avgResponseTime.push(health.avgResponseTime)
            }
            if (!existing.lastCheckAt || (health.lastCheckAt && health.lastCheckAt > existing.lastCheckAt)) {
                existing.lastCheckAt = health.lastCheckAt
            }

            regionMap.set(health.region, existing)
        }

        // Build region status array
        const regions = Array.from(regionMap.entries()).map(([region, data]) => {
            const config = REGION_CONFIG[region] || { name: region, emoji: '🌍' }
            const avgResponseTime = data.avgResponseTime.length > 0
                ? Math.round(data.avgResponseTime.reduce((a, b) => a + b, 0) / data.avgResponseTime.length)
                : null

            return {
                region,
                regionName: config.name,
                emoji: config.emoji,
                isHealthy: data.healthy === data.total, // All websites healthy in this region
                avgResponseTime,
                lastCheckAt: data.lastCheckAt,
            }
        })

        // Calculate overall status
        const healthyRegions = regions.filter(r => r.isHealthy).length
        const totalRegions = regions.length

        let overall: 'HEALTHY' | 'DEGRADED' | 'DOWN'
        if (healthyRegions === totalRegions) {
            overall = 'HEALTHY'
        } else if (healthyRegions > 0) {
            overall = 'DEGRADED'
        } else {
            overall = 'DOWN'
        }

        // Determine trend (simple version - can be enhanced)
        const recentFailures = await prisma.uptimeCheck.count({
            where: {
                websiteId: { in: websiteIds },
                isUp: false,
                checkedAt: {
                    gte: new Date(Date.now() - 60 * 60 * 1000), // Last hour
                },
            },
        })

        const olderFailures = await prisma.uptimeCheck.count({
            where: {
                websiteId: { in: websiteIds },
                isUp: false,
                checkedAt: {
                    gte: new Date(Date.now() - 2 * 60 * 60 * 1000), // 1-2 hours ago
                    lt: new Date(Date.now() - 60 * 60 * 1000),
                },
            },
        })

        let trend: 'IMPROVING' | 'STABLE' | 'DEGRADING'
        if (recentFailures < olderFailures) {
            trend = 'IMPROVING'
        } else if (recentFailures > olderFailures) {
            trend = 'DEGRADING'
        } else {
            trend = 'STABLE'
        }

        return NextResponse.json({
            overall,
            healthyRegions,
            totalRegions,
            regions,
            trend,
        })

    } catch (error) {
        console.error('Error fetching regional health:', error)
        return NextResponse.json(
            { error: 'Failed to fetch regional health' },
            { status: 500 }
        )
    }
}
