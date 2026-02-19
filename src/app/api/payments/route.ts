import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'

// POST /api/payments - Submit a payment request
export async function POST(req: NextRequest) {
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json(
                { error: 'Not authenticated' },
                { status: 401 }
            )
        }

        const { transactionId, planId, billingPeriod, amount } = await req.json()

        if (!transactionId || !planId || !billingPeriod || !amount) {
            return NextResponse.json(
                { error: 'All fields are required' },
                { status: 400 }
            )
        }

        // Get user details
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { id: true, email: true, name: true }
        })

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            )
        }

        // Check for duplicate transaction ID
        const existingPayment = await prisma.paymentRequest.findFirst({
            where: { transactionId }
        })

        if (existingPayment) {
            return NextResponse.json(
                { error: 'This transaction ID has already been submitted' },
                { status: 400 }
            )
        }

        // Create payment request for tracking
        const paymentRequest = await prisma.paymentRequest.create({
            data: {
                userId: user.id,
                planTier: planId,
                billingPeriod,
                amount,
                transactionId,
                userName: user.name || '',
                userEmail: user.email,
                status: 'PENDING',
            },
        })

        return NextResponse.json({
            success: true,
            message: 'Payment verification submitted. Please wait for admin approval.',
            requestId: paymentRequest.id
        })
    } catch (error) {
        console.error('Payment submission error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
