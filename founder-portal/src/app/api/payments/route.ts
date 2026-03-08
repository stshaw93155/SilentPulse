import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { assertFounder } from '@/lib/founder-auth'

export async function GET(req: NextRequest) {
    const { error } = await assertFounder()
    if (error) return error

    const status = new URL(req.url).searchParams.get('status') ?? 'ALL'
    const where = status !== 'ALL' ? { status } : {}

    const payments = await prisma.paymentRequest.findMany({
        where, orderBy: { createdAt: 'desc' }, take: 100,
        select: { id: true, userName: true, userEmail: true, planTier: true, billingPeriod: true, amount: true, status: true, createdAt: true },
    })
    return NextResponse.json({ payments })
}
