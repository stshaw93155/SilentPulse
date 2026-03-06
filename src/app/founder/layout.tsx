import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import prisma from '@/lib/database'
import Link from 'next/link'
import { Zap, Crown } from 'lucide-react'
import styles from './founder.module.css'

export default async function FounderLayout({ children }: { children: React.ReactNode }) {
    const session = await getSession()
    if (!session) redirect('/login')

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { isAdmin: true, email: true, role: true },
    })

    if (!user?.isAdmin && user?.role !== 'FOUNDER') redirect('/dashboard')

    return (
        <div className={styles.shell}>
            {/* Minimal founder-only top bar  — no customer sidebar */}
            <nav className={styles.topbar}>
                <div className={styles.topbarLeft}>
                    <Zap size={18} color="#A3FF3F" strokeWidth={2.5} />
                    <span className={styles.brand}>SilentPulse</span>
                    <span className={styles.divider}>/</span>
                    <Crown size={13} color="#A3FF3F" />
                    <span className={styles.section}>Founder</span>
                </div>
                <div className={styles.topbarRight}>
                    <span className={styles.userEmail}>{user.email}</span>
                    <Link href="/dashboard" className={styles.backLink}>
                        ← Customer Dashboard
                    </Link>
                </div>
            </nav>
            <main className={styles.main}>{children}</main>
        </div>
    )
}
