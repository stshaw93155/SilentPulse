import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import FounderDash from '@/components/FounderDash'

export default async function DashboardPage() {
    const session = await getSession()
    if (!session) redirect('/')
    return <FounderDash email={session.email} />
}
