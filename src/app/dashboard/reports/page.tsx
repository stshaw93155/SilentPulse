import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import ReportsPage from '@/components/dashboard/pages/ReportsPage'
import { PLAN_LIMITS } from '@/lib/payment/plans'
import PlanGate from '@/components/dashboard/PlanGate'
import type { PlanTier } from '@/lib/payment/plans'

export default async function ReportsRoute() {
    const session = await getSession()
    if (!session) redirect('/login')

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { planTier: true },
    })

    const planTier = user?.planTier ?? 'FREE'
    const hasPdfAccess = (PLAN_LIMITS[planTier]?.features ?? []).includes('pdf_reports')

    const websites = await prisma.website.findMany({
        where: { userId: session.userId },
        select: {
            id: true,
            name: true,
            url: true,
            isUp: true,
            lastChecked: true,
            statusPageSlug: true,
            healthPageEnabled: true,
            brokenLinks: {
                where: { isResolved: false },
                select: { id: true },
            },
            uptimeChecks: {
                take: 1,
                orderBy: { checkedAt: 'desc' },
                select: { isUp: true, responseTime: true },
            },
            sslChecks: {
                take: 1,
                orderBy: { checkedAt: 'desc' },
                select: { isValid: true, validTo: true },
            },
        },
        orderBy: { name: 'asc' },
    })

    return (
        <PlanGate route="/dashboard/reports" currentPlan={planTier as PlanTier}>
            <ReportsPage websites={websites} planTier={planTier} hasPdfAccess={hasPdfAccess} />
        </PlanGate>
    )
}
