import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/db'

export async function GET() {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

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

    // Signup timeline last 30 days
    const signupsRaw = await prisma.user.findMany({ where: { createdAt: { gte: thirtyDaysAgo } }, select: { createdAt: true } })
    const signupsByDay: Record<string, number> = {}
    for (let d = 0; d < 30; d++) {
        const day = new Date(thirtyDaysAgo.getTime() + d * 86400000)
        signupsByDay[day.toISOString().slice(0, 10)] = 0
    }
    signupsRaw.forEach(u => { const k = u.createdAt.toISOString().slice(0, 10); if (k in signupsByDay) signupsByDay[k]++ })
    const signupTimeline = Object.entries(signupsByDay).map(([date, count]) => ({ date, count }))

    // Revenue
    const [revenueAgg, pendingPayments, recentPayments, revenueByPlan] = await Promise.all([
        prisma.paymentRequest.aggregate({ where: { status: 'VERIFIED' }, _sum: { amount: true } }),
        prisma.paymentRequest.count({ where: { status: 'PENDING' } }),
        prisma.paymentRequest.findMany({
            orderBy: { createdAt: 'desc' }, take: 10,
            select: { id: true, userName: true, userEmail: true, planTier: true, billingPeriod: true, amount: true, status: true, createdAt: true }
        }),
        prisma.paymentRequest.groupBy({ by: ['planTier'], where: { status: 'VERIFIED' }, _sum: { amount: true }, _count: { planTier: true } }),
    ])

    // Revenue timeline last 30 days
    const revenueRaw = await prisma.paymentRequest.findMany({ where: { status: 'VERIFIED', createdAt: { gte: thirtyDaysAgo } }, select: { amount: true, createdAt: true } })
    const revenueByDay: Record<string, number> = {}
    Object.keys(signupsByDay).forEach(k => (revenueByDay[k] = 0))
    revenueRaw.forEach(p => { const k = p.createdAt.toISOString().slice(0, 10); if (k in revenueByDay) revenueByDay[k] += p.amount })
    const revenueTimeline = Object.entries(revenueByDay).map(([date, revenue]) => ({ date, revenue }))

    // Monitoring
    const [totalWebsites, websitesDown, totalBrokenLinks, openIncidents, uptimeVolume] = await Promise.all([
        prisma.website.count(),
        prisma.website.count({ where: { isUp: false } }),
        prisma.brokenLink.count({ where: { isResolved: false } }),
        prisma.incident.count({ where: { resolvedAt: null } }),
        prisma.uptimeCheck.count({ where: { checkedAt: { gte: sevenDaysAgo } } }),
    ])

    // Website timeline
    const websitesRaw = await prisma.website.findMany({ where: { createdAt: { gte: thirtyDaysAgo } }, select: { createdAt: true } })
    const websitesByDay: Record<string, number> = {}
    Object.keys(signupsByDay).forEach(k => (websitesByDay[k] = 0))
    websitesRaw.forEach(w => { const k = w.createdAt.toISOString().slice(0, 10); if (k in websitesByDay) websitesByDay[k]++ })
    const websiteTimeline = Object.entries(websitesByDay).map(([date, count]) => ({ date, count }))

    // Email stats
    const emailStats = await prisma.emailCampaign.groupBy({ by: ['status'], _count: { status: true } })

    // Customers
    const topCustomers = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' }, take: 50,
        select: { id: true, name: true, email: true, planTier: true, createdAt: true, emailVerified: true, _count: { select: { websites: true, paymentRequests: true } } },
    })

    return NextResponse.json({
        users: { total: totalUsers, newToday: newUsersToday, newWeek: newUsersWeek, newMonth: newUsersMonth },
        planDistribution: planCounts.map(p => ({ plan: p.planTier, count: p._count.planTier })),
        signupTimeline,
        revenue: {
            total: revenueAgg._sum.amount ?? 0, pendingPayments,
            byPlan: revenueByPlan.map(r => ({ plan: r.planTier, revenue: r._sum.amount ?? 0, count: r._count.planTier })),
            timeline: revenueTimeline,
            recent: recentPayments,
        },
        monitoring: { totalWebsites, websitesDown, totalBrokenLinks, openIncidents, uptimeVolume },
        websiteTimeline,
        emailStats: emailStats.map(e => ({ status: e.status, count: e._count.status })),
        topCustomers: topCustomers.map(u => ({
            id: u.id, name: u.name, email: u.email, planTier: u.planTier,
            createdAt: u.createdAt, emailVerified: u.emailVerified,
            websiteCount: u._count.websites, paymentCount: u._count.paymentRequests,
        })),
    })
}
