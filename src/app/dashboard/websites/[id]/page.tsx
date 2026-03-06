import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import WebsiteDetail from '@/components/dashboard/WebsiteDetail'
import { notFound } from 'next/navigation'

async function getWebsiteData(userId: string, websiteId: string) {
    const website = await prisma.website.findFirst({
        where: { id: websiteId, userId },
        include: {
            user: { select: { planTier: true } },
            uptimeChecks: {
                orderBy: { checkedAt: 'desc' },
                take: 200,
            },
            brokenLinks: {
                where: { isResolved: false },
                orderBy: { discoveredAt: 'desc' },
            },
            incidents: {
                orderBy: { startedAt: 'desc' },
                take: 20,
            },
        },
    })

    if (!website) return null

    // Calculate stats
    const last24h = website.uptimeChecks.filter(c =>
        new Date(c.checkedAt) >= new Date(Date.now() - 24 * 60 * 60 * 1000)
    )
    const last7d = website.uptimeChecks.filter(c =>
        new Date(c.checkedAt) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    )
    const last30d = website.uptimeChecks.filter(c =>
        new Date(c.checkedAt) >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    )

    const calculateUptime = (checks: typeof last24h) => {
        if (checks.length === 0) return 100
        return Math.round((checks.filter(c => c.isUp).length / checks.length) * 10000) / 100
    }

    const calculateAvgResponse = (checks: typeof last24h) => {
        const validChecks = checks.filter(c => c.responseTime !== null)
        if (validChecks.length === 0) return null
        return Math.round(validChecks.reduce((sum, c) => sum + (c.responseTime || 0), 0) / validChecks.length)
    }

    // Fetch revenue / profile fields via raw SQL to avoid stale Prisma client type issue
    const extraFields = await prisma.$queryRaw<Array<{
        siteProfile: string | null
        monthlyRevenueEstimate: number | null
        lastScanTotal: number | null
        publicSlug: string | null
    }>>`
        SELECT "siteProfile", "monthlyRevenueEstimate", "lastScanTotal", "publicSlug"
        FROM "Website"
        WHERE id = ${website.id}
        LIMIT 1
    `
    const extra = extraFields[0] ?? {}

    return {
        id: website.id,
        name: website.name,
        url: website.url,
        checkInterval: website.checkInterval,
        isActive: website.isActive,
        statusPageSlug: null as string | null,
        publicSlug: (extra.publicSlug ?? null) as string | null,
        isUp: website.uptimeChecks[0]?.isUp ?? true,
        lastCheck: website.uptimeChecks[0]?.checkedAt ?? null,
        planTier: website.user?.planTier ?? 'FREE',
        stats: {
            uptime24h: calculateUptime(last24h),
            uptime7d: calculateUptime(last7d),
            uptime30d: calculateUptime(last30d),
            avgResponse24h: calculateAvgResponse(last24h),
            currentResponseTime: website.uptimeChecks[0]?.responseTime ?? null,
        },
        recentChecks: website.uptimeChecks.slice(0, 50).map(c => ({
            id: c.id,
            checkedAt: c.checkedAt,
            isUp: c.isUp,
            responseTime: c.responseTime,
            statusCode: c.statusCode,
        })),
        brokenLinks: website.brokenLinks.map(l => ({
            id: l.id,
            sourceUrl: l.sourceUrl,
            brokenUrl: l.url,
            linkText: null as string | null,
            errorType: l.errorType ?? 'unknown',
            statusCode: l.statusCode,
            discoveredAt: l.discoveredAt,
        })),
        incidents: website.incidents.map(i => ({
            id: i.id,
            type: i.incidentType ?? 'DOWNTIME',
            startedAt: i.startedAt,
            resolvedAt: i.resolvedAt,
            duration: i.duration,
        })),
        // Revenue estimation fields — fetched via raw SQL to bypass stale Prisma client
        siteProfile: extra.siteProfile ?? null,
        monthlyRevenueEstimate: extra.monthlyRevenueEstimate ?? null,
        totalLinksScanned: extra.lastScanTotal ?? 0,
        firstDetectedAt: website.brokenLinks.length > 0
            ? website.brokenLinks.reduce((earliest, l) =>
                l.discoveredAt < earliest ? l.discoveredAt : earliest,
                website.brokenLinks[0].discoveredAt
            ) : null,
    }

}

export default async function WebsiteDetailPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const session = await getSession()
    if (!session) return null

    const { id } = await params
    const { tab } = await searchParams
    const website = await getWebsiteData(session.userId, id)

    if (!website) {
        notFound()
    }

    // Fetch latest monitoring data in parallel
    const [sslCheck, dnsCheck, apdexScore] = await Promise.all([
        prisma.sslCheck.findFirst({ where: { websiteId: id }, orderBy: { checkedAt: 'desc' } }),
        prisma.dnsCheck.findFirst({ where: { websiteId: id }, orderBy: { checkedAt: 'desc' } }),
        prisma.apdexScore.findFirst({ where: { websiteId: id }, orderBy: { periodStart: 'desc' } }),
    ])

    const initialTab = (typeof tab === 'string' && ['overview', 'analytics', 'settings'].includes(tab))
        ? tab
        : 'overview'

    return <WebsiteDetail website={website} initialTab={initialTab} sslCheck={sslCheck} dnsCheck={dnsCheck} apdexScore={apdexScore} />
}
