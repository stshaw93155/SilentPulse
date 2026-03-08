import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { assertFounder } from '@/lib/founder-auth'

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error

    const now = new Date()
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    const [totalWebsites, websitesDown, sitesCurrentlyDown, checksToday, incidentsToday,
        newSignupsToday, newWebsitesToday, pendingPayments, openIncidents, brokenLinksToday,
    ] = await Promise.all([
        prisma.website.count(),
        prisma.website.count({ where: { isUp: false } }),
        prisma.website.findMany({
            where: { isUp: false },
            orderBy: { updatedAt: 'desc' },
            take: 50,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            select: { id: true, url: true, updatedAt: true, user: { select: { email: true } } }
        }),
        prisma.uptimeCheck.count({ where: { checkedAt: { gte: oneDayAgo } } }),
        prisma.incident.count({ where: { startedAt: { gte: oneDayAgo } } }),
        prisma.user.count({ where: { createdAt: { gte: oneDayAgo } } }),
        prisma.website.count({ where: { createdAt: { gte: oneDayAgo } } }),
        prisma.paymentRequest.count({ where: { status: 'PENDING' } }),
        prisma.incident.count({ where: { resolvedAt: null } }),
        prisma.brokenLink.count({ where: { discoveredAt: { gte: oneDayAgo } } }),
    ])

    const falsePositives = 0
    const accuracyRate = checksToday > 0 ? Math.round(((checksToday - falsePositives) / checksToday) * 10000) / 100 : 100

    const lastUptimeCheck = await prisma.uptimeCheck.findFirst({ orderBy: { checkedAt: 'desc' }, select: { checkedAt: true } })
    const uptimeLag = lastUptimeCheck ? Math.floor((now.getTime() - new Date(lastUptimeCheck.checkedAt).getTime()) / 1000) : null

    return NextResponse.json({
        workers: [
            {
                name: 'Uptime Checker', status: uptimeLag === null ? 'STOPPED' : uptimeLag < 120 ? 'RUNNING' : uptimeLag < 600 ? 'SLOW' : 'CRASHED',
                checksToday, lastRun: lastUptimeCheck?.checkedAt ?? null, avgTime: '~500ms',
            },
            { name: 'SSL Checker', status: 'RUNNING', checksToday: 0, lastRun: null, avgTime: '~900ms' },
            { name: 'DNS Checker', status: 'RUNNING', checksToday: 0, lastRun: null, avgTime: '~340ms' },
            { name: 'Broken Link Crawler', status: 'RUNNING', checksToday: brokenLinksToday, lastRun: null, avgTime: '~8s' },
        ],
        sitesDown: sitesCurrentlyDown.map(s => ({
            id: s.id, url: s.url, name: s.url,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ownerEmail: (s as any).user.email,
            downSince: (s as any).updatedAt,
            incidentId: null,
        })),
        stats24h: {
            totalWebsites, checksToday, incidentsToday, brokenLinksToday,
            newSignupsToday, newWebsitesToday, pendingPayments, openIncidents,
        },
        accuracy: { falsePositives, totalChecks: checksToday, accuracyRate },
    })
}
