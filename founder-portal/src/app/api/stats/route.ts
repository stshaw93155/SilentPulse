import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { assertFounder } from '@/lib/founder-auth'

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error

    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    const [totalUsers, newUsersToday, newUsersWeek, newUsersMonth] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { createdAt: { gte: oneDayAgo } } }),
        prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
        prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    ])

    const planCounts = await prisma.user.groupBy({ by: ['planTier'], _count: { planTier: true } })

    const signupsRaw = await prisma.user.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
    })
    const signupsByDay: Record<string, number> = {}
    for (let d = 0; d < 30; d++) {
        const day = new Date(thirtyDaysAgo.getTime() + d * 24 * 60 * 60 * 1000)
        signupsByDay[day.toISOString().slice(0, 10)] = 0
    }
    signupsRaw.forEach(u => { const k = u.createdAt.toISOString().slice(0, 10); if (k in signupsByDay) signupsByDay[k]++ })
    const signupTimeline = Object.entries(signupsByDay).map(([date, count]) => ({ date, count }))

    const [totalWebsites, websitesDown, totalBrokenLinks, openIncidents] = await Promise.all([
        prisma.website.count(),
        prisma.website.count({ where: { isUp: false } }),
        prisma.brokenLink.count({ where: { isResolved: false } }),
        prisma.incident.count({ where: { resolvedAt: null } }),
    ])

    return NextResponse.json({
        users: { total: totalUsers, newToday: newUsersToday, newWeek: newUsersWeek, newMonth: newUsersMonth },
        planDistribution: planCounts.map(p => ({ plan: p.planTier, count: p._count.planTier })),
        signupTimeline,
        monitoring: { totalWebsites, websitesDown, totalBrokenLinks, openIncidents },
    })
}
