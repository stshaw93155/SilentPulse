import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { assertFounder, logFounderAction } from '@/lib/founder-auth'

export async function GET(req: NextRequest) {
    const { error } = await assertFounder()
    if (error) return error

    const page = Math.max(1, parseInt(new URL(req.url).searchParams.get('page') ?? '1'))
    const limit = 50
    const coupons = await (prisma as unknown as { coupon: { findMany: (args: unknown) => Promise<unknown[]>; count: () => Promise<number> } }).coupon.findMany({
        orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit,
    })
    return NextResponse.json({ coupons })
}

export async function POST(req: NextRequest) {
    const { session, error } = await assertFounder()
    if (error || !session) return error

    const body = await req.json()
    const { code, discountType, discountValue, plan, maxUses, expiresAt } = body
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const coupon = await (prisma as any).coupon.create({ data: { code: code ?? `SP${Math.random().toString(36).slice(2, 8).toUpperCase()}`, discountType: discountType ?? 'PERCENT', discountValue: discountValue ?? 20, plan, maxUses, expiresAt: expiresAt ? new Date(expiresAt) : null, active: true } })
    await logFounderAction(session.userId, 'COUPON_CREATED', { couponId: coupon.id, code: coupon.code })
    return NextResponse.json({ coupon })
}
