import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { redirect } from 'next/navigation'
import AdminPaymentsPage from '@/components/dashboard/AdminPaymentsPage'

export default async function AdminPayments() {
    const session = await getSession()

    if (!session) {
        redirect('/login')
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
        where: { id: session.userId },
    })

    if (!user?.isAdmin) {
        redirect('/dashboard')
    }

    const payments = await prisma.paymentRequest.findMany({
        orderBy: { createdAt: 'desc' },
    })

    return <AdminPaymentsPage payments={payments} />
}
