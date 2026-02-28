import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'

// GET /api/founder/stats — Full founder analytics dashboard data
// Protected: isAdmin only
export async function GET() {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const requester = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { isAdmin: true },
        })
        if (!requester?.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

        const now = new Date()
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

        // ── 1. Overall user stats ────────────────────────────────────────────
        const [totalUsers, newUsersToday, newUsersWeek, newUsersMonth] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { createdAt: { gte: oneDayAgo } } }),
            prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
            prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
        ])

        // ── 2. Plan distribution ─────────────────────────────────────────────
        const planCounts = await prisma.user.groupBy({
            by: ['planTier'],
            _count: { planTier: true },
        })

        // ── 3. Signups per day (last 30 days) ────────────────────────────────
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
        signupsRaw.forEach((u) => {
            const key = u.createdAt.toISOString().slice(0, 10)
            if (key in signupsByDay) signupsByDay[key]++
        })
        const signupTimeline = Object.entries(signupsByDay).map(([date, count]) => ({ date, count }))

        // ── 4. Revenue / Payments ────────────────────────────────────────────
        const [totalRevenue, pendingPayments, recentPayments] = await Promise.all([
            prisma.paymentRequest.aggregate({
                where: { status: 'VERIFIED' },
                _sum: { amount: true },
            }),
            prisma.paymentRequest.count({ where: { status: 'PENDING' } }),
            prisma.paymentRequest.findMany({
                orderBy: { createdAt: 'desc' },
                take: 10,
                select: {
                    id: true, userName: true, userEmail: true,
                    planTier: true, billingPeriod: true,
                    amount: true, status: true, createdAt: true,
                },
            }),
        ])

        // Revenue by plan
        const revenueByPlan = await prisma.paymentRequest.groupBy({
            by: ['planTier'],
            where: { status: 'VERIFIED' },
            _sum: { amount: true },
            _count: { planTier: true },
        })

        // Revenue per day (last 30 days)
        const revenueRaw = await prisma.paymentRequest.findMany({
            where: { status: 'VERIFIED', createdAt: { gte: thirtyDaysAgo } },
            select: { amount: true, createdAt: true },
        })
        const revenueByDay: Record<string, number> = {}
        Object.keys(signupsByDay).forEach((k) => (revenueByDay[k] = 0))
        revenueRaw.forEach((p) => {
            const key = p.createdAt.toISOString().slice(0, 10)
            if (key in revenueByDay) revenueByDay[key] += p.amount
        })
        const revenueTimeline = Object.entries(revenueByDay).map(([date, revenue]) => ({ date, revenue }))

        // ── 5. Website & monitoring health ───────────────────────────────────
        const [totalWebsites, websitesDown, totalBrokenLinks, openIncidents] = await Promise.all([
            prisma.website.count(),
            prisma.website.count({ where: { isUp: false } }),
            prisma.brokenLink.count({ where: { isResolved: false } }),
            prisma.incident.count({ where: { resolvedAt: null } }),
        ])

        // Websites added per day last 30 days
        const websitesByDayRaw = await prisma.website.findMany({
            where: { createdAt: { gte: thirtyDaysAgo } },
            select: { createdAt: true },
        })
        const websitesByDay: Record<string, number> = {}
        Object.keys(signupsByDay).forEach((k) => (websitesByDay[k] = 0))
        websitesByDayRaw.forEach((w) => {
            const key = w.createdAt.toISOString().slice(0, 10)
            if (key in websitesByDay) websitesByDay[key]++
        })
        const websiteTimeline = Object.entries(websitesByDay).map(([date, count]) => ({ date, count }))

        // ── 6. Email campaigns ────────────────────────────────────────────────
        const emailStats = await prisma.emailCampaign.groupBy({
            by: ['status'],
            _count: { status: true },
        })

        // ── 7. Top customers (by websites) ────────────────────────────────────
        const topCustomers = await prisma.user.findMany({
            where: { role: 'USER' },
            orderBy: { createdAt: 'desc' },
            take: 20,
            select: {
                id: true, name: true, email: true,
                planTier: true, createdAt: true, emailVerified: true,
                _count: { select: { websites: true, paymentRequests: true } },
            },
        })

        // ── 8. Uptime checks volume last 7 days ───────────────────────────────
        const uptimeVolume = await prisma.uptimeCheck.count({ where: { checkedAt: { gte: sevenDaysAgo } } })

        return NextResponse.json({
            users: { total: totalUsers, newToday: newUsersToday, newWeek: newUsersWeek, newMonth: newUsersMonth },
            planDistribution: planCounts.map((p) => ({ plan: p.planTier, count: p._count.planTier })),
            signupTimeline,
            revenue: {
                total: totalRevenue._sum.amount ?? 0,
                pendingPayments,
                byPlan: revenueByPlan.map((r) => ({
                    plan: r.planTier,
                    revenue: r._sum.amount ?? 0,
                    count: r._count.planTier,
                })),
                timeline: revenueTimeline,
                recent: recentPayments,
            },
            monitoring: {
                totalWebsites, websitesDown,
                totalBrokenLinks, openIncidents, uptimeVolume,
            },
            websiteTimeline,
            emailStats: emailStats.map((e) => ({ status: e.status, count: e._count.status })),
            topCustomers: topCustomers.map((u) => ({
                id: u.id, name: u.name, email: u.email,
                planTier: u.planTier, createdAt: u.createdAt,
                emailVerified: u.emailVerified,
                websiteCount: u._count.websites,
                paymentCount: u._count.paymentRequests,
            })),
        })
    } catch (error) {
        console.error('[Founder/Stats] Error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
