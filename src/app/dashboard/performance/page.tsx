import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import PerformancePage from '@/components/dashboard/pages/PerformancePage'

export default async function PerformanceRoute() {
    const session = await getSession()
    if (!session) redirect('/login')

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

    return <PerformancePage websites={websites} />
}
