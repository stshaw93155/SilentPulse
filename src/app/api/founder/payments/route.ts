import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder } from '@/lib/founder-auth'

export async function GET(req: NextRequest) {
    const { error } = await assertFounder()
    if (error) return error

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') ?? 'ALL'

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = status !== 'ALL' ? { status } : {}

    const payments = await prisma.paymentRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
            id: true, userName: true, userEmail: true,
            planTier: true, billingPeriod: true,
            amount: true, status: true, createdAt: true,
            userId: true,
        },
    })

    return NextResponse.json({ payments })
}
