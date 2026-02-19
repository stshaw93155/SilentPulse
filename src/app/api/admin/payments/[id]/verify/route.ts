import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { enforcePlanLimits } from '@/lib/payment/enforce-limits'

// POST /api/admin/payments/[id]/verify - Verify a payment request
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json(
                { error: 'Not authenticated' },
                { status: 401 }
            )
        }

        // Check if user is admin
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { isAdmin: true }
        })

        if (!user || !user.isAdmin) {
            return NextResponse.json(
                { error: 'Unauthorized - Admin access required' },
                { status: 403 }
            )
        }

        const { actualAmount, status, rejectionReason } = await req.json()

        if (!actualAmount || !status) {
            return NextResponse.json(
                { error: 'actualAmount and status are required' },
                { status: 400 }
            )
        }

        if (status !== 'APPROVED' && status !== 'REJECTED') {
            return NextResponse.json(
                { error: 'Status must be APPROVED or REJECTED' },
                { status: 400 }
            )
        }

        // Get payment request
        const paymentRequest = await prisma.paymentRequest.findUnique({
            where: { id },
            include: { user: true }
        })

        if (!paymentRequest) {
            return NextResponse.json(
                { error: 'Payment request not found' },
                { status: 404 }
            )
        }

        if (paymentRequest.status !== 'PENDING') {
            return NextResponse.json(
                { error: 'Payment request has already been processed' },
                { status: 400 }
            )
        }

        // Update payment request with verification details
        const updatedPayment = await prisma.paymentRequest.update({
            where: { id },
            data: {
                status,
            },
        })

        // If approved, upgrade user's plan
        if (status === 'APPROVED') {
            await prisma.user.update({
                where: { id: paymentRequest.userId },
                data: {
                    planTier: paymentRequest.planTier
                },
            })

            // TODO: Generate receipt PDF
            // TODO: Send approval email with receipt

            // Enforce new plan limits (reactivate websites, adjust intervals)
            await enforcePlanLimits(paymentRequest.userId)
        } else {
            // TODO: Send rejection email with reason
        }

        return NextResponse.json({
            success: true,
            message: status === 'APPROVED'
                ? 'Payment approved and user plan upgraded'
                : 'Payment rejected',
            payment: updatedPayment,
        })
    } catch (error) {
        console.error('Payment verification error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
