import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import BrokenLinksPage from '@/components/dashboard/BrokenLinksPage'
import PlanGate from '@/components/dashboard/PlanGate'
import type { PlanTier } from '@/lib/payment/plans'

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
                linkText: (l as any).linkText as string | null ?? null,
                errorType: l.errorType ?? 'unknown',
                statusCode: l.statusCode,
                linkType: (l as any).linkType as string ?? 'INTERNAL',
                context: l.context as string | null ?? null,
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

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { planTier: true },
    })
    const planTier = (user?.planTier ?? 'FREE') as PlanTier

    const data = await getBrokenLinks(session.userId)

    return (
        <PlanGate route="/dashboard/broken-links" currentPlan={planTier}>
            <BrokenLinksPage data={data} />
        </PlanGate>
    )
}
