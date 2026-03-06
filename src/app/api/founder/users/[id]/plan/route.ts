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
    const { plan } = await req.json() as { plan: string }

    const validPlans = ['FREE', 'STARTER', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE', 'BETA']
    if (!validPlans.includes(plan)) {
        return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    }

    const target = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true, planTier: true } })
    if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await prisma.user.update({ where: { id }, data: { planTier: plan as any } })

    await logFounderAction('FORCE_PLAN_CHANGE', id, {
        from: target.planTier, to: plan, founderId: founder!.id, email: target.email
    })

    return NextResponse.json({ success: true, plan })
}
