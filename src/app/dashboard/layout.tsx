import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import DashboardSidebar from '@/components/dashboard/Sidebar'
import DashboardHeader from '@/components/dashboard/Header'
import DashboardMain from '@/components/dashboard/DashboardMain'
import styles from './dashboard.module.css'

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const session = await getSession()

    if (!session) {
        redirect('/login')
    }

    // Fetch user data for the header
    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { name: true, email: true, planTier: true },
    })

    return (
        <div className={styles.dashboardLayout}>
            <DashboardSidebar planTier={(user?.planTier as string) || 'FREE'} />
            <DashboardMain>
                <DashboardHeader user={user} />
                <main className={styles.content}>
                    {children}
                </main>
            </DashboardMain>
        </div>
    )
}

