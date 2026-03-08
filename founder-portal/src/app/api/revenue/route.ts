import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { assertFounder } from '@/lib/founder-auth'

const PLAN_PRICES: Record<string, number> = { STARTER: 299, SOLO: 499, FREELANCER: 799, AGENCY: 1999, PRO_AGENCY: 3999, ENTERPRISE: 9999 }

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const [paying, churnThisMonth, totalRevAgg, planGroups] = await Promise.all([
        prisma.user.findMany({ where: { planTier: { notIn: ['FREE', 'BETA'] } }, select: { planTier: true } }),
        prisma.user.count({ where: { planTier: 'FREE', updatedAt: { gte: startOfMonth } } }),
        prisma.paymentRequest.aggregate({ where: { status: 'VERIFIED' }, _sum: { amount: true } }),
        prisma.user.groupBy({ by: ['planTier'], where: { planTier: { notIn: ['FREE', 'BETA'] } }, _count: { planTier: true } }),
    ])

    const mrr = paying.reduce((sum, u) => sum + (PLAN_PRICES[u.planTier] ?? 0), 0)
    const arr = mrr * 12
    const activeSubscribers = paying.length
    const avgRevenuePerUser = activeSubscribers > 0 ? mrr / activeSubscribers : 0
    const totalRevenue = totalRevAgg._sum.amount ?? 0

    const revenueByPlan = planGroups.map(g => ({
        plan: g.planTier,
        userCount: g._count.planTier,
        monthlyRevenue: PLAN_PRICES[g.planTier] * g._count.planTier,
        percentOfTotal: Math.round((PLAN_PRICES[g.planTier] * g._count.planTier) / (mrr || 1) * 100),
    }))

    return NextResponse.json({ mrr, arr, totalRevenue, activeSubscribers, avgRevenuePerUser, churnThisMonth, revenueByPlan })
}
