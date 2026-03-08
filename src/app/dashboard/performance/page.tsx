import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import PerformancePage from '@/components/dashboard/pages/PerformancePage'
import PlanGate from '@/components/dashboard/PlanGate'
import type { PlanTier } from '@/lib/payment/plans'

export default async function PerformanceRoute() {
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
            lastChecked: true,
            uptimeChecks: {
                take: 100,
                orderBy: { checkedAt: 'desc' },
                select: { responseTime: true, isUp: true, checkedAt: true },
            },
        },
        orderBy: { name: 'asc' },
    })

    return (
        <PlanGate route="/dashboard/performance" currentPlan={planTier}>
            <PerformancePage websites={websites} />
        </PlanGate>
    )
}
