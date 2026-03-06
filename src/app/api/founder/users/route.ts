import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder } from '@/lib/founder-auth'

export async function GET(req: NextRequest) {
    const { error } = await assertFounder()
    if (error) return error

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search') ?? ''
    const plan = searchParams.get('plan') ?? 'ALL'
    const status = searchParams.get('status') ?? 'ALL'
    const sort = searchParams.get('sort') ?? 'newest'
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
    const limit = 25

    const now = new Date()
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)

    // Build where clause
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {
        AND: [
            search ? {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                ]
            } : {},
            plan !== 'ALL' ? { planTier: plan } : {},
            status === 'SUSPENDED' ? { suspendedAt: { not: null } } :
                status === 'PAYING' ? { planTier: { notIn: ['FREE', 'BETA'] }, suspendedAt: null } :
                    status === 'FREE' ? { planTier: 'FREE' } :
                        status === 'BETA' ? { planTier: 'BETA' } :
                            status === 'INACTIVE' ? { updatedAt: { lt: fourteenDaysAgo } } : {},
        ]
    }

    const orderBy = sort === 'newest' ? { createdAt: 'desc' as const }
        : sort === 'oldest' ? { createdAt: 'asc' as const }
            : { email: 'asc' as const }

    const [users, total] = await Promise.all([
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (prisma as any).user.findMany({
            where,
            orderBy,
            skip: (page - 1) * limit,
            take: limit,
            select: {
                id: true, name: true, email: true,
                planTier: true, emailVerified: true,
                createdAt: true, updatedAt: true,
                betaExpiresAt: true, suspendedAt: true,
                role: true, isAdmin: true,
                _count: { select: { websites: true, paymentRequests: true } },
            },
        }) as Promise<unknown[]>,
        prisma.user.count({ where }),
    ])

    // Calculate MRR per user from verified payments
    const PLAN_PRICES: Record<string, number> = {
        STARTER: 299, SOLO: 499, FREELANCER: 799,
        AGENCY: 1999, PRO_AGENCY: 3999, ENTERPRISE: 9999,
    }

    return NextResponse.json({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        users: (users as any[]).map(u => ({
            ...u,
            websiteCount: u._count?.websites ?? 0,
            paymentCount: u._count?.paymentRequests ?? 0,
            mrr: PLAN_PRICES[u.planTier] ?? 0,
        })),
        total,
        page,
        pages: Math.ceil(total / limit),
    })
}
