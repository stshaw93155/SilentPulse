import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder, logFounderAction } from '@/lib/founder-auth'
import { nanoid } from 'nanoid'

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error

    const coupons = await prisma.coupon.findMany({
        orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ coupons })
}

export async function POST(req: NextRequest) {
    const { error, user: founder } = await assertFounder()
    if (error) return error

    const body = await req.json() as {
        code?: string; type: string; value: number;
        usageLimit?: number; expiresAt?: string; plans?: string[]
    }

    const code = (body.code ?? nanoid(8)).toUpperCase()

    const existing = await prisma.coupon.findUnique({ where: { code } })
    if (existing) return NextResponse.json({ error: 'Coupon code already exists' }, { status: 400 })

    const coupon = await prisma.coupon.create({
        data: {
            code,
            type: body.type,
            value: body.value,
            usageLimit: body.usageLimit ?? null,
            expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
            plans: body.plans?.length ? JSON.stringify(body.plans) : null,
        },
    })

    await logFounderAction('CREATE_COUPON', coupon.id, { code, founderId: founder!.id })

    return NextResponse.json({ coupon })
}
