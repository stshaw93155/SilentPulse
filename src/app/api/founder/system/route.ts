import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder } from '@/lib/founder-auth'

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error

    const now = new Date()
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const [
        sitesDown, totalWebsites, checksToday, alertsToday, brokenLinksToday,
        newSignupsToday, newWebsitesToday, pendingPayments, openIncidents,
        lastUptimeCheck, lastDnsCheck, lastSslCheck,
    ] = await Promise.all([
        prisma.website.findMany({
            where: { isUp: false },
            select: {
                id: true, url: true, name: true, isUp: true,
                lastCheck: true,
                user: { select: { email: true } },
                incidents: {
                    where: { resolvedAt: null },
                    select: { id: true, startedAt: true },
                    take: 1,
                    orderBy: { startedAt: 'desc' },
                },
            },
        }),
        prisma.website.count(),
        prisma.uptimeCheck.count({ where: { checkedAt: { gte: oneDayAgo } } }),
        prisma.emailLog.count({ where: { createdAt: { gte: oneDayAgo } } }),
        prisma.brokenLink.count({ where: { discoveredAt: { gte: oneDayAgo } } }),
        prisma.user.count({ where: { createdAt: { gte: oneDayAgo } } }),
        prisma.website.count({ where: { createdAt: { gte: oneDayAgo } } }),
        prisma.paymentRequest.count({ where: { status: 'PENDING' } }),
        prisma.incident.count({ where: { resolvedAt: null } }),
        prisma.uptimeCheck.findFirst({ orderBy: { checkedAt: 'desc' }, select: { checkedAt: true } }),
        prisma.dnsCheck.findFirst({ orderBy: { checkedAt: 'desc' }, select: { checkedAt: true } }),
        prisma.sslCheck.findFirst({ orderBy: { checkedAt: 'desc' }, select: { checkedAt: true } }),
    ])

    // False positive detection: sites that went down but recovered within 60s
    const falsePositives = await prisma.incident.count({
        where: {
            startedAt: { gte: oneDayAgo },
            resolvedAt: { not: null },
            duration: { lte: 60 },
        },
    })

    const totalChecks24h = checksToday
    const accuracyRate = totalChecks24h > 0
        ? Math.round(((totalChecks24h - falsePositives) / totalChecks24h) * 10000) / 100
        : 100

    // Worker status based on last check times
    const uptimeLag = lastUptimeCheck
        ? Math.floor((now.getTime() - new Date(lastUptimeCheck.checkedAt).getTime()) / 1000)
        : null
    const dnsLag = lastDnsCheck
        ? Math.floor((now.getTime() - new Date(lastDnsCheck.checkedAt).getTime()) / 1000)
        : null
    const sslLag = lastSslCheck
        ? Math.floor((now.getTime() - new Date(lastSslCheck.checkedAt).getTime()) / 60)
        : null

    const workers = [
        {
            name: 'Uptime Checker',
            status: uptimeLag === null ? 'STOPPED' : uptimeLag < 120 ? 'RUNNING' : uptimeLag < 600 ? 'SLOW' : 'CRASHED',
            checksToday,
            lastRun: lastUptimeCheck?.checkedAt ?? null,
            avgTime: '~500ms',
        },
        {
            name: 'SSL Checker',
            status: sslLag === null ? 'STOPPED' : sslLag < 120 ? 'RUNNING' : 'SLOW',
            checksToday: await prisma.sslCheck.count({ where: { checkedAt: { gte: oneDayAgo } } }),
            lastRun: lastSslCheck?.checkedAt ?? null,
            avgTime: '~900ms',
        },
        {
            name: 'DNS Checker',
            status: dnsLag === null ? 'STOPPED' : dnsLag < 120 ? 'RUNNING' : 'SLOW',
            checksToday: await prisma.dnsCheck.count({ where: { checkedAt: { gte: oneDayAgo } } }),
            lastRun: lastDnsCheck?.checkedAt ?? null,
            avgTime: '~340ms',
        },
        {
            name: 'Broken Link Crawler',
            status: 'RUNNING',
            checksToday: await prisma.crawlJob.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
            lastRun: null,
            avgTime: '~8s',
        },
    ]

    return NextResponse.json({
        workers,
        sitesDown: sitesDown.map(s => ({
            id: s.id, url: s.url, name: s.name,
            ownerEmail: s.user.email,
            downSince: s.incidents[0]?.startedAt ?? s.lastCheck,
            incidentId: s.incidents[0]?.id ?? null,
        })),
        stats24h: {
            totalWebsites, checksToday, alertsToday, brokenLinksToday,
            newSignupsToday, newWebsitesToday, pendingPayments, openIncidents,
        },
        accuracy: { falsePositives, totalChecks: totalChecks24h, accuracyRate },
    })
}
