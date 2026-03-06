import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder } from '@/lib/founder-auth'

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error

    const now = new Date()
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)

    // Pull recent events from multiple sources in parallel
    const [recentSignups, recentPayments, recentIncidents, recentRecoveries] = await Promise.all([
        prisma.user.findMany({
            where: { createdAt: { gte: threeDaysAgo } },
            orderBy: { createdAt: 'desc' },
            take: 8,
            select: { id: true, name: true, email: true, planTier: true, createdAt: true },
        }),
        prisma.paymentRequest.findMany({
            where: { createdAt: { gte: threeDaysAgo }, status: { in: ['VERIFIED', 'PENDING'] } },
            orderBy: { createdAt: 'desc' },
            take: 8,
            select: { id: true, userEmail: true, planTier: true, amount: true, status: true, createdAt: true },
        }),
        prisma.incident.findMany({
            where: { startedAt: { gte: threeDaysAgo }, resolvedAt: null },
            orderBy: { startedAt: 'desc' },
            take: 6,
            select: {
                id: true, startedAt: true,
                website: { select: { url: true, user: { select: { email: true } } } },
            },
        }),
        prisma.incident.findMany({
            where: { resolvedAt: { gte: threeDaysAgo, not: null } },
            orderBy: { resolvedAt: 'desc' },
            take: 6,
            select: { id: true, resolvedAt: true, duration: true, website: { select: { url: true } } },
        }),
    ])

    // Build unified activity feed
    const events: Array<{
        id: string; type: string; message: string; detail: string; time: Date; color: string
    }> = []

    recentSignups.forEach(u => events.push({
        id: `signup-${u.id}`,
        type: 'signup',
        message: `New signup — ${u.name ?? u.email}`,
        detail: `${u.planTier} plan`,
        time: u.createdAt,
        color: '#22c55e',
    }))

    recentPayments.forEach(p => events.push({
        id: `payment-${p.id}`,
        type: p.status === 'VERIFIED' ? 'payment' : 'payment_pending',
        message: p.status === 'VERIFIED' ? `Payment received — ${p.userEmail}` : `Payment pending — ${p.userEmail}`,
        detail: `₹${p.amount} · ${p.planTier}`,
        time: p.createdAt,
        color: p.status === 'VERIFIED' ? '#22c55e' : '#fb923c',
    }))

    recentIncidents.forEach(i => events.push({
        id: `incident-${i.id}`,
        type: 'down',
        message: `Site went down — ${i.website.url}`,
        detail: `Owner: ${i.website.user.email}`,
        time: i.startedAt,
        color: '#f87171',
    }))

    recentRecoveries.forEach(i => {
        if (i.resolvedAt) events.push({
            id: `recovery-${i.id}`,
            type: 'recovery',
            message: `Site recovered — ${i.website.url}`,
            detail: i.duration ? `Down for ${i.duration}s` : 'Downtime resolved',
            time: i.resolvedAt,
            color: '#22d3ee',
        })
    })

    // Sort by time, newest first
    events.sort((a, b) => b.time.getTime() - a.time.getTime())

    return NextResponse.json({ events: events.slice(0, 20) })
}
