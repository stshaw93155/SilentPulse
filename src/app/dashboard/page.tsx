import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import DashboardOverview from '@/components/dashboard/Overview'

async function getDashboardData(userId: string) {
    // Get user's websites with recent checks
    const websites = await prisma.website.findMany({
        where: { userId },
        include: {
            uptimeChecks: {
                orderBy: { checkedAt: 'desc' },
                take: 200,
            },
            brokenLinks: {
                where: { isResolved: false },
            },
            incidents: {
                where: { resolvedAt: null },
                orderBy: { startedAt: 'desc' },
            },
        },
    })

    // Get recent incidents
    const recentIncidents = await prisma.incident.findMany({
        where: {
            website: { userId },
        },
        include: {
            website: { select: { name: true, url: true } },
        },
        orderBy: { startedAt: 'desc' },
        take: 5,
    })

    // Get alert configs
    const alertConfigs = await prisma.alertConfig.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 4,
        include: {
            website: { select: { name: true } },
        },
    })

    // Calculate stats
    const totalWebsites = websites.length
    const websitesUp = websites.filter(w => {
        const lastCheck = w.uptimeChecks[0]
        return lastCheck?.isUp
    }).length
    const websitesDown = totalWebsites - websitesUp
    const totalBrokenLinks = websites.reduce((sum, w) => sum + w.brokenLinks.length, 0)
    const activeIncidents = websites.reduce((sum, w) => sum + w.incidents.length, 0)

    // Calculate overall uptime (last 24h)
    const now = Date.now()
    const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000)
    let totalChecks = 0
    let upChecks = 0

    // Build hourly uptime array (index 0 = 23h ago, index 23 = current hour)
    // For each hour slot, determine if the majority of checks were UP
    const hourlyBuckets: { up: number; total: number }[] = Array.from({ length: 24 }, () => ({ up: 0, total: 0 }))

    websites.forEach(w => {
        w.uptimeChecks.forEach(c => {
            const checkedAt = new Date(c.checkedAt)
            if (checkedAt >= oneDayAgo) {
                totalChecks++
                if (c.isUp) upChecks++

                // Which hour bucket does this check fall into?
                const msAgo = now - checkedAt.getTime()
                const hoursAgo = Math.floor(msAgo / (60 * 60 * 1000))
                if (hoursAgo >= 0 && hoursAgo < 24) {
                    const bucketIndex = 23 - hoursAgo
                    hourlyBuckets[bucketIndex].total++
                    if (c.isUp) hourlyBuckets[bucketIndex].up++
                }
            }
        })
    })

    // Convert buckets to boolean: true = up (or no data = assume up)
    const hourlyUptime: boolean[] = hourlyBuckets.map(b =>
        b.total === 0 ? true : b.up / b.total >= 0.5
    )

    const overallUptime = totalChecks > 0 ? Math.round((upChecks / totalChecks) * 10000) / 100 : 100

    return {
        stats: {
            totalWebsites,
            websitesUp,
            websitesDown,
            totalBrokenLinks,
            activeIncidents,
            overallUptime,
        },
        hourlyUptime,
        websites: websites.map(w => ({
            id: w.id,
            name: w.name,
            url: w.url,
            isUp: w.uptimeChecks[0]?.isUp ?? true,
            lastCheck: w.uptimeChecks[0]?.checkedAt ?? null,
            responseTime: w.uptimeChecks[0]?.responseTime ?? null,
            brokenLinksCount: w.brokenLinks.length,
            hasActiveIncident: w.incidents.length > 0,
        })),
        recentIncidents: recentIncidents.map(i => ({
            id: i.id,
            websiteName: i.website.name,
            websiteUrl: i.website.url,
            type: i.incidentType ?? 'DOWNTIME',
            startedAt: i.startedAt,
            resolvedAt: i.resolvedAt,
            duration: i.duration,
        })),
        alertConfigs: alertConfigs.map(a => ({
            id: a.id,
            channel: a.channel,
            destination: a.destination,
            alertTypes: (JSON.parse(a.alertTypes || '[]') as string[]) || [],
            isEnabled: a.isEnabled,
            websiteId: a.websiteId,
            websiteName: a.websiteId ? a.website?.name ?? 'Unknown' : 'All Websites',
        })),
    }
}

export default async function DashboardPage() {
    const session = await getSession()

    if (!session) {
        return null
    }

    const data = await getDashboardData(session.userId)

    return <DashboardOverview data={data} />
}
