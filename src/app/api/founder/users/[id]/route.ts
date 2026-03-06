import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { assertFounder } from '@/lib/founder-auth'

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { error } = await assertFounder()
    if (error) return error

    const { id } = await params

    const user = await prisma.user.findUnique({
        where: { id },
        select: {
            id: true, name: true, email: true, planTier: true,
            emailVerified: true, twoFactorEnabled: true,
            createdAt: true, updatedAt: true,
            betaExpiresAt: true, suspendedAt: true, suspendReason: true,
            role: true, isAdmin: true,
            websites: {
                select: { id: true, name: true, url: true, isUp: true, isActive: true },
                orderBy: { createdAt: 'desc' },
            },
            paymentRequests: {
                select: { id: true, planTier: true, amount: true, status: true, createdAt: true },
                orderBy: { createdAt: 'desc' },
                take: 10,
            },
            _count: { select: { websites: true, paymentRequests: true } },
        },
    })

    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Uptime check count
    const uptimeCount = await prisma.uptimeCheck.count({
        where: { website: { userId: id } },
    })

    const brokenLinksCount = await prisma.brokenLink.count({
        where: { website: { userId: id }, isResolved: false },
    })

    return NextResponse.json({ ...user, uptimeCount, brokenLinksCount })
}
