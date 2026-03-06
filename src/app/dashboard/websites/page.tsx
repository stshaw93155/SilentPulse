import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import WebsitesList from '@/components/dashboard/WebsitesList'

async function getWebsites(userId: string) {
    const websites = await prisma.website.findMany({
        where: { userId },
        include: {
            uptimeChecks: {
                orderBy: { checkedAt: 'desc' },
                take: 100,
            },
            brokenLinks: {
                where: { isResolved: false },
            },
        },
        orderBy: { createdAt: 'desc' },
    })

    return websites.map(w => {
        const recentChecks = w.uptimeChecks.filter(c =>
            new Date(c.checkedAt) >= new Date(Date.now() - 24 * 60 * 60 * 1000)
        )
        const upChecks = recentChecks.filter(c => c.isUp).length
        const uptime24h = recentChecks.length > 0
            ? Math.round((upChecks / recentChecks.length) * 10000) / 100
            : 100

        return {
            id: w.id,
            name: w.name,
            url: w.url,
            checkInterval: w.checkInterval,
            isActive: w.isActive,
            isUp: w.uptimeChecks[0]?.isUp ?? true,
            lastCheck: w.uptimeChecks[0]?.checkedAt ?? null,
            responseTime: w.uptimeChecks[0]?.responseTime ?? null,
            uptime24h,
            brokenLinksCount: w.brokenLinks.length,
            createdAt: w.createdAt,
            siteProfile: (w as any).siteProfile ?? null,
        }
    })
}

export default async function WebsitesPage() {
    const session = await getSession()

    if (!session) {
        return null
    }

    const websites = await getWebsites(session.userId)

    return <WebsitesList websites={websites} />
}
