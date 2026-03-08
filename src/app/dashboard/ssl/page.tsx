import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import SslPage from '@/components/dashboard/pages/SslPage'
import PlanGate from '@/components/dashboard/PlanGate'
import type { PlanTier } from '@/lib/payment/plans'

export default async function SslRoute() {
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
            sslChecks: {
                take: 1,
                orderBy: { checkedAt: 'desc' },
                select: {
                    isValid: true,
                    daysRemaining: true,
                    issuer: true,
                    validTo: true,
                    errorMessage: true,
                    checkedAt: true,
                },
            },
        },
        orderBy: { name: 'asc' },
    })

    return (
        <PlanGate route="/dashboard/ssl" currentPlan={planTier}>
            <SslPage websites={websites} />
        </PlanGate>
    )
}
