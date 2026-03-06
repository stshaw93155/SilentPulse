import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder } from '@/lib/founder-auth'

const PLAN_PRICES: Record<string, number> = {
    FREE: 0, BETA: 0, STARTER: 299, SOLO: 499,
    FREELANCER: 799, AGENCY: 1999, PRO_AGENCY: 3999, ENTERPRISE: 9999,
}

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

    const [allUsers, planCounts, currentMonthPayments, lastMonthUsers] = await Promise.all([
        prisma.user.groupBy({ by: ['planTier'], _count: { planTier: true } }),
        prisma.user.groupBy({ by: ['planTier'], _count: { planTier: true } }),
        prisma.paymentRequest.aggregate({
            where: { status: 'VERIFIED', createdAt: { gte: startOfMonth } },
            _sum: { amount: true },
        }),
        prisma.user.count({ where: { planTier: { notIn: ['FREE', 'BETA'] }, createdAt: { lt: lastMonthStart } } }),
    ])

    // MRR from active paying users
    const payingUsers = await prisma.user.groupBy({
        by: ['planTier'],
        where: { planTier: { notIn: ['FREE', 'BETA'] }, suspendedAt: null },
        _count: { planTier: true },
    })

    const mrr = payingUsers.reduce((sum, p) => sum + (PLAN_PRICES[p.planTier] ?? 0) * p._count.planTier, 0)
    const totalPayingUsers = payingUsers.reduce((s, p) => s + p._count.planTier, 0)
    const arr = mrr * 12
    const avgRpu = totalPayingUsers > 0 ? mrr / totalPayingUsers : 0

    // Churn: paying users last month who are now FREE
    const churnedThisMonth = await prisma.user.count({
        where: {
            planTier: 'FREE',
            updatedAt: { gte: startOfMonth },
        }
    })

    // Revenue by plan
    const revenueByPlan = planCounts.map(p => ({
        plan: p.planTier,
        userCount: p._count.planTier,
        monthlyRevenue: (PLAN_PRICES[p.planTier] ?? 0) * p._count.planTier,
        percentOfTotal: mrr > 0 ? Math.round(((PLAN_PRICES[p.planTier] ?? 0) * p._count.planTier / mrr) * 100) : 0,
    }))

    const totalUsersCount = allUsers.reduce((s, p) => s + p._count.planTier, 0)
    void lastMonthUsers
    void currentMonthPayments

    return NextResponse.json({
        mrr,
        arr,
        totalRevenue: (await prisma.paymentRequest.aggregate({ where: { status: 'VERIFIED' }, _sum: { amount: true } }))._sum.amount ?? 0,
        activeSubscribers: totalPayingUsers,
        avgRevenuePerUser: Math.round(avgRpu),
        churnThisMonth: churnedThisMonth,
        revenueByPlan,
        totalUsers: totalUsersCount,
    })
}
