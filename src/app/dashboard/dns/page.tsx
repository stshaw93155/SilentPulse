import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import DnsPage from '@/components/dashboard/pages/DnsPage'

export default async function DnsRoute() {
    const session = await getSession()
    if (!session) redirect('/login')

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

    return <DnsPage websites={websites} />
}
