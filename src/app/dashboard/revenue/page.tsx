import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import RevenuePage from '@/components/dashboard/pages/RevenuePage'
import PlanGate from '@/components/dashboard/PlanGate'
import type { PlanTier } from '@/lib/payment/plans'

export default async function RevenueRoute() {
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
            siteProfile: true,
            lastChecked: true,
            brokenLinks: {
                where: { isResolved: false },
                select: { id: true, url: true, errorType: true, sourceUrl: true },
            },
        },
        orderBy: { name: 'asc' },
    })

    return (
        <PlanGate route="/dashboard/revenue" currentPlan={planTier}>
            <RevenuePage websites={websites} />
        </PlanGate>
    )
}
