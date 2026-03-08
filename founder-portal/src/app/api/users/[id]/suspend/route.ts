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
    const { suspend, reason } = await req.json()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (prisma as any).user.update({
        where: { id },
        data: suspend
            ? { suspendedAt: new Date(), suspendReason: reason ?? null }
            : { suspendedAt: null, suspendReason: null },
    })
    await logFounderAction(session.userId, suspend ? 'USER_SUSPENDED' : 'USER_UNSUSPENDED', { targetId: id, reason }, id)
    return NextResponse.json({ ok: true })
}
