import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import AlertsPage from '@/components/dashboard/AlertsPage'

async function getAlertsData(userId: string) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { planTier: true },
    })

    const websites = await prisma.website.findMany({
        where: { userId },
        select: { id: true, name: true },
    })

    let alertConfigs: Awaited<ReturnType<typeof prisma.alertConfig.findMany>> = []
    try {
        alertConfigs = await prisma.alertConfig.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        })
    } catch {
        // AlertConfig table may not exist yet - run: npx prisma migrate dev
    }

    return {
        planTier: user?.planTier ?? 'FREE',
        alertConfigs: alertConfigs.map((a) => ({
            id: a.id,
            channel: a.channel,
            destination: a.destination,
            alertTypes: (JSON.parse(a.alertTypes || '[]') as string[]) || [],
            isEnabled: a.isEnabled,
            websiteId: a.websiteId,
            websiteName: a.websiteId
                ? websites.find((w) => w.id === a.websiteId)?.name ?? 'Unknown'
                : 'All Websites',
            quietStart: a.quietStart,
            quietEnd: a.quietEnd,
        })),
        websites,
    }
}

export default async function AlertsRoute() {
    const session = await getSession()
    if (!session) {
        redirect('/login')
    }

    const data = await getAlertsData(session.userId)
    return <AlertsPage data={data} />
}
