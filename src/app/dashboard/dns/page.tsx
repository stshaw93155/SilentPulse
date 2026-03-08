import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import DnsPage from '@/components/dashboard/pages/DnsPage'
import PlanGate from '@/components/dashboard/PlanGate'
import type { PlanTier } from '@/lib/payment/plans'

export default async function DnsRoute() {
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
            dnsChecks: {
                take: 1,
                orderBy: { checkedAt: 'desc' },
                select: {
                    isMatch: true,
                    resolvedIps: true,
                    errorMessage: true,
                    checkedAt: true,
                },
            },
        },
        orderBy: { name: 'asc' },
    })

    return (
        <PlanGate route="/dashboard/dns" currentPlan={planTier}>
            <DnsPage websites={websites} />
        </PlanGate>
    )
}
