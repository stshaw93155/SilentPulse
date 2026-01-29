import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'

// GET /api/admin/payments - Get all pending payment requests (admin only)
export async function GET() {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Check if user is admin
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
        })

        if (!user?.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        // Get all payment requests
        const payments = await prisma.paymentRequest.findMany({
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({ payments })
    } catch (error) {
        console.error('Error fetching payments:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// PATCH /api/admin/payments - Verify or reject a payment (admin only)
export async function PATCH(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Check if user is admin
        const adminUser = await prisma.user.findUnique({
            where: { id: session.userId },
        })

        if (!adminUser?.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const { paymentId, action, notes } = await req.json()

        if (!paymentId || !action) {
            return NextResponse.json(
                { error: 'paymentId and action are required' },
                { status: 400 }
            )
        }

        const payment = await prisma.paymentRequest.findUnique({
            where: { id: paymentId },
        })

        if (!payment) {
            return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
        }

        if (action === 'verify') {
            // Find user by email
            const user = await prisma.user.findUnique({
                where: { email: payment.userEmail },
            })

            if (user) {
                // Upgrade the user's plan
                await prisma.user.update({
                    where: { id: user.id },
                    data: { planTier: payment.planTier },
                })
            }

            // Mark payment as verified
            await prisma.paymentRequest.update({
                where: { id: paymentId },
                data: {
                    status: 'VERIFIED',
                    verifiedAt: new Date(),
                    adminNotes: notes,
                },
            })

            return NextResponse.json({
                success: true,
                message: user
                    ? `User ${payment.userEmail} upgraded to ${payment.planTier}`
                    : 'Payment verified. User will be upgraded on signup.',
            })
        } else if (action === 'reject') {
            await prisma.paymentRequest.update({
                where: { id: paymentId },
                data: {
                    status: 'REJECTED',
                    adminNotes: notes,
                },
            })

            return NextResponse.json({
                success: true,
                message: 'Payment rejected',
            })
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    } catch (error) {
        console.error('Error processing payment:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
