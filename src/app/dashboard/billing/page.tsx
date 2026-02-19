import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import BillingPage from '@/components/dashboard/BillingPage'

export default async function Billing() {
    const session = await getSession()

    if (!session) {
        return null
    }

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: {
            id: true,
            name: true,
            email: true,
            planTier: true,
            createdAt: true,
            _count: {
                select: { websites: true },
            },
        },
    })

    return <BillingPage user={user} />
}
