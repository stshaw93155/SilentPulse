import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import SettingsPage from '@/components/dashboard/SettingsPage'

async function getSettingsData(userId: string) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            name: true,
            planTier: true,
            createdAt: true,
            twoFactorEnabled: true,
            _count: { select: { websites: true } },
        },
    })

    return {
        user: user ? {
            id: user.id,
            email: user.email,
            name: user.name,
            planTier: user.planTier,
            createdAt: user.createdAt,
            websiteCount: user._count.websites,
            twoFactorEnabled: user.twoFactorEnabled,
        } : null,
    }
}

export default async function SettingsRoute() {
    const session = await getSession()
    if (!session) return null

    const data = await getSettingsData(session.userId)

    return <SettingsPage data={data} />
}
