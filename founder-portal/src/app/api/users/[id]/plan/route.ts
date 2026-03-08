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
    const { plan } = await req.json()
    await prisma.user.update({ where: { id }, data: { planTier: plan } })
    await logFounderAction(session.userId, 'PLAN_FORCED', { targetId: id, plan }, id)
    return NextResponse.json({ ok: true })
}
