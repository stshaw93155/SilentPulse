import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder, logFounderAction } from '@/lib/founder-auth'

export async function POST(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { error, user: founder } = await assertFounder()
    if (error) return error

    const { id } = await params

    const payment = await prisma.paymentRequest.findUnique({
        where: { id },
        select: { id: true, userId: true, planTier: true, status: true },
    })

    if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
    if (payment.status === 'VERIFIED') return NextResponse.json({ error: 'Already approved' }, { status: 400 })

    await prisma.$transaction([
        prisma.paymentRequest.update({ where: { id }, data: { status: 'VERIFIED' } }),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        prisma.user.update({ where: { id: payment.userId }, data: { planTier: payment.planTier as any } }),
    ])

    await logFounderAction('APPROVE_PAYMENT', id, { founderId: founder!.id, userId: payment.userId })

    return NextResponse.json({ success: true })
}
