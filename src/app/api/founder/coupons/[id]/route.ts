import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder, logFounderAction } from '@/lib/founder-auth'

export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { error, user: founder } = await assertFounder()
    if (error) return error

    const { id } = await params
    const body = await req.json() as {
        isActive?: boolean; value?: number;
        usageLimit?: number; expiresAt?: string
    }

    const coupon = await prisma.coupon.update({
        where: { id },
        data: {
            ...(body.isActive !== undefined && { isActive: body.isActive }),
            ...(body.value !== undefined && { value: body.value }),
            ...(body.usageLimit !== undefined && { usageLimit: body.usageLimit }),
            ...(body.expiresAt !== undefined && { expiresAt: new Date(body.expiresAt) }),
        },
    })

    await logFounderAction('UPDATE_COUPON', id, { changes: body, founderId: founder!.id })

    return NextResponse.json({ coupon })
}
