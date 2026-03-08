import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { assertFounder, logFounderAction } from '@/lib/founder-auth'

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { session, error } = await assertFounder()
    if (error || !session) return error
    const { id } = await params
    const payment = await prisma.paymentRequest.findUnique({ where: { id } })
    if (!payment) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const user = await prisma.user.findUnique({ where: { email: payment.userEmail } })
    await prisma.paymentRequest.update({ where: { id }, data: { status: 'VERIFIED' } })
    if (user) await prisma.user.update({ where: { id: user.id }, data: { planTier: payment.planTier } })
    await logFounderAction(session.userId, 'PAYMENT_APPROVED', { paymentId: id, amount: payment.amount })
    return NextResponse.json({ ok: true })
}
