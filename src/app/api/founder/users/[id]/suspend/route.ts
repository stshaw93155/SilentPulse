import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder, logFounderAction } from '@/lib/founder-auth'

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { error, user: founder } = await assertFounder()
    if (error) return error

    const { id } = await params
    const { suspend, reason } = await req.json() as { suspend: boolean; reason?: string }

    const target = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true } })
    if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    await prisma.user.update({
        where: { id },
        data: {
            suspendedAt: suspend ? new Date() : null,
            suspendReason: suspend ? (reason ?? 'Suspended by founder') : null,
        },
    })

    await logFounderAction(
        suspend ? 'SUSPEND_USER' : 'UNSUSPEND_USER',
        id,
        { reason, founderId: founder!.id, email: target.email }
    )

    return NextResponse.json({ success: true, suspended: suspend })
}
