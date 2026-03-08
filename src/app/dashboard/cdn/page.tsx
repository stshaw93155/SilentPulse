import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import CdnPage from '@/components/dashboard/pages/CdnPage'
import PlanGate from '@/components/dashboard/PlanGate'
import type { PlanTier } from '@/lib/payment/plans'

export default async function CdnRoute() {
    const session = await getSession()
    if (!session) redirect('/login')

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { planTier: true },
    })
    const planTier = (user?.planTier ?? 'FREE') as PlanTier

    const websites = await prisma.website.findMany({
        where: { userId: session.userId },
        select: {
            id: true,
            name: true,
            url: true,
            isUp: true,
            lastChecked: true,
            uptimeChecks: {
                take: 1,
                orderBy: { checkedAt: 'desc' },
                select: { responseTime: true, isUp: true, checkedAt: true, region: true },
            },
        },
        orderBy: { name: 'asc' },
    })

    return (
        <PlanGate route="/dashboard/cdn" currentPlan={planTier}>
            <CdnPage websites={websites} />
        </PlanGate>
    )
}
