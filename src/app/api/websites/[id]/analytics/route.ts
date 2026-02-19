
import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { startOfDay, subDays, format } from 'date-fns'

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: websiteId } = await params

        // 1. Live Visitors (Active in last 5 minutes)
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
        const liveVisitors = await prisma.pageView.count({
            where: {
                websiteId,
                createdAt: { gte: fiveMinutesAgo }
            } // We can stick to raw count or distinct IP check if scale allows, keeping it simple count for MVP
        })

        // 2. Total Views (Last 24h)
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
        const totalViews = await prisma.pageView.count({
            where: {
                websiteId,
                createdAt: { gte: twentyFourHoursAgo }
            }
        })

        // 3. Unique Visitors (Last 24h) roughly estimated by distinct ipHash
        // Prisma count distinct is a bit tricky on some providers, but groupBy works
        const uniqueVisitorsGroup = await prisma.pageView.groupBy({
            by: ['ipHash'],
            where: {
                websiteId,
                createdAt: { gte: twentyFourHoursAgo }
            },
        })
        const uniqueVisitors = uniqueVisitorsGroup.length

        // 4. Top Pages (Last 24h)
        const topPagesGroup = await prisma.pageView.groupBy({
            by: ['url'],
            where: {
                websiteId,
                createdAt: { gte: twentyFourHoursAgo }
            },
            _count: {
                url: true
            },
            orderBy: {
                _count: {
                    url: 'desc'
                }
            },
            take: 5
        })

        const topPages = topPagesGroup.map(item => ({
            url: item.url,
            count: item._count.url
        }))

        // 5. Chart Data (Views per hour for last 24h)
        // Grouping by hour in pure Prisma is backend-dependent (Postgres date_trunc)
        // For MVP/simplicity without raw SQL: fetch last 24h records (assuming volume isn't massive yet) 
        // OR better: run a raw query for performance. 
        // Let's use raw query for aggregation performance.

        const viewsByHour = await prisma.$queryRaw`
            SELECT 
                TO_CHAR("createdAt", 'HH24:00') as time, 
                COUNT(*)::int as views 
            FROM "PageView" 
            WHERE "websiteId" = ${websiteId} 
            AND "createdAt" >= ${twentyFourHoursAgo}
            GROUP BY TO_CHAR("createdAt", 'HH24:00')
            ORDER BY TO_CHAR("createdAt", 'HH24:00') ASC
        ` as { time: string, views: number }[]

        // We might need to fill in missing hours with 0, but the UI chart handles it reasonably well or we map it on client.
        // Let's just return what DB gives.

        return NextResponse.json({
            stats: {
                liveVisitors,
                totalViews,
                uniqueVisitors,
                topPages
            },
            pageViews: viewsByHour
        })

    } catch (error) {
        console.error('Analytics Fetch Error:', error)
        return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
    }
}
