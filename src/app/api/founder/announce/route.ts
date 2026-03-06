import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder, logFounderAction } from '@/lib/founder-auth'
import { sendEmail } from '@/lib/email'

export async function POST(req: NextRequest) {
    const { error, user: founder } = await assertFounder()
    if (error) return error

    const { subject, body, recipients } = await req.json() as {
        subject: string; body: string; recipients: string
    }

    if (!subject?.trim() || !body?.trim()) {
        return NextResponse.json({ error: 'Subject and body are required' }, { status: 400 })
    }

    // Find target users
    const PLAN_TIERS = ['FREE', 'STARTER', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE', 'BETA']
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = recipients === 'ALL'
        ? { suspendedAt: null }
        : recipients === 'PAYING'
            ? { planTier: { notIn: ['FREE', 'BETA'] }, suspendedAt: null }
            : recipients === 'FREE'
                ? { planTier: 'FREE', suspendedAt: null }
                : PLAN_TIERS.includes(recipients)
                    ? { planTier: recipients, suspendedAt: null }
                    : { suspendedAt: null }

    const users = await prisma.user.findMany({
        where: { ...where, marketingEmailsEnabled: true },
        select: { email: true },
    })

    // Send emails (async, don't wait for all)
    let sentCount = 0
    const emailPromises = users.map(async u => {
        const result = await sendEmail({
            to: u.email,
            subject,
            text: body,
            html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
                <h2 style="color:#1f2937">${subject}</h2>
                <div style="color:#374151;line-height:1.7;white-space:pre-line">${body}</div>
                <hr style="margin:24px 0;border:none;border-top:1px solid #e5e7eb">
                <p style="color:#9ca3af;font-size:12px">SilentPulse · <a href="#" style="color:#6366f1">Unsubscribe</a></p>
            </div>`,
        })
        if (result.success) sentCount++
    })

    await Promise.allSettled(emailPromises)

    // Store announcement record
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (prisma as any).announcement.create({
        data: { subject, body, recipients, sentCount },
    })

    await logFounderAction('SEND_ANNOUNCEMENT', undefined, {
        subject, recipients, sentCount, founderId: founder!.id
    })

    return NextResponse.json({ success: true, sentCount, totalTargeted: users.length })
}
