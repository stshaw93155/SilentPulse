import { getSession } from '@/lib/auth'
import prisma from '@/lib/prisma'
import AlertsPage from '@/components/dashboard/AlertsPage'

async function getAlertsData(userId: string) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { planTier: true },
    })

    // TODO: AlertConfig model needs to be added to schema.prisma
    // const alertConfigs = await prisma.alertConfig.findMany({
    //     where: { userId },
    //     include: {
    //         website: { select: { id: true, name: true } },
    //     },
    //     orderBy: { createdAt: 'desc' },
    // })

    const websites = await prisma.website.findMany({
        where: { userId },
        select: { id: true, name: true },
    })

    return {
        planTier: user?.planTier || 'FREE',
        alertConfigs: [], // Empty until AlertConfig model is added
        // alertConfigs: alertConfigs.map(c => ({
        //     id: c.id,
        //     channel: c.channel,
        //     destination: c.destination,
        //     alertTypes: c.alertTypes as string[],
        //     isEnabled: c.isEnabled,
        //     websiteId: c.websiteId,
        //     websiteName: c.website?.name || 'All Websites',
        //     quietStart: c.quietStart,
        //     quietEnd: c.quietEnd,
        // })),
        websites,
    }
}

export default async function AlertsRoute() {
    const session = await getSession()
    if (!session) return null

    const data = await getAlertsData(session.userId)

    return <AlertsPage data={data} />
}
