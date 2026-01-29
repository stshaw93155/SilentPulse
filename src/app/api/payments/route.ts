import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// POST /api/payments - Submit a payment request
export async function POST(req: NextRequest) {
    try {
        const { name, email, transactionId, planId, billingPeriod, amount } = await req.json()

        if (!name || !email || !transactionId || !planId || !billingPeriod || !amount) {
            return NextResponse.json(
                { error: 'All fields are required' },
                { status: 400 }
            )
        }

        // Find or create user
        let user = await prisma.user.findUnique({
            where: { email },
        })

        // If user doesn't exist, we'll create a placeholder payment request
        // They'll need to sign up to claim the plan
        const userId = user?.id || null

        // Create payment request
        const paymentRequest = await prisma.paymentRequest.create({
            data: {
                userId: userId || 'pending-' + email, // Temporary ID for non-registered users
                planTier: planId,
                billingPeriod,
                amount,
                transactionId,
                userName: name,
                userEmail: email,
                status: 'PENDING',
            },
        })

        return NextResponse.json({
            success: true,
            message: 'Payment submitted for verification',
            requestId: paymentRequest.id,
        })
    } catch (error) {
        console.error('Payment submission error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
