import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import BrokenLinksPage from '@/components/dashboard/BrokenLinksPage'

async function getBrokenLinks(userId: string) {
    const websites = await prisma.website.findMany({
        where: { userId },
        select: { id: true, name: true, url: true },
    })

    const brokenLinks = await prisma.brokenLink.findMany({
        where: {
            website: { userId },
            isResolved: false,
        },
        include: {
            website: { select: { id: true, name: true } },
        },
        orderBy: { discoveredAt: 'desc' },
    })

    const grouped = websites.map(w => ({
        website: w,
        links: brokenLinks
            .filter(l => l.websiteId === w.id)
            .map(l => ({
                id: l.id,
                sourceUrl: l.sourceUrl,
                brokenUrl: l.url,
                linkText: null as string | null,
                errorType: l.errorType ?? 'unknown',
                statusCode: l.statusCode,
                linkType: 'link' as string,
                discoveredAt: l.discoveredAt,
            })),
    })).filter(g => g.links.length > 0)

    return {
        totalBrokenLinks: brokenLinks.length,
        groupedLinks: grouped,
    }
}

export default async function BrokenLinksRoute() {
    const session = await getSession()
    if (!session) return null

    const data = await getBrokenLinks(session.userId)

    return <BrokenLinksPage data={data} />
}
