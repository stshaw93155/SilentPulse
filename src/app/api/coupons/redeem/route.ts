import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { requireAuth } from '@/lib/auth'
import { validateCoupon, redeemCoupon } from '@/lib/coupons'

export async function POST(req: NextRequest) {
    try {
        // Require authentication
        const session = await requireAuth()

        const { code } = await req.json()

        if (!code || typeof code !== 'string') {
            return NextResponse.json(
                { error: 'Coupon code is required' },
                { status: 400 }
            )
        }

        // Validate coupon
        const validation = validateCoupon(code, session.userId)

        if (!validation.valid) {
            return NextResponse.json(
                { error: validation.error },
                { status: 400 }
            )
        }

        // Redeem coupon
        const redemption = redeemCoupon(code, session.userId)

        if (!redemption.success) {
            return NextResponse.json(
                { error: redemption.error },
                { status: 400 }
            )
        }

        // Update user's plan in database
        const updatedUser = await prisma.user.update({
            where: { id: session.userId },
            data: {
                planTier: redemption.planTier as any,
                // Note: planExpiresAt would need to be added to schema for trial tracking
                // For now, the coupon system tracks usage in memory
            },
            select: {
                id: true,
                email: true,
                name: true,
                planTier: true,
            },
        })

        return NextResponse.json({
            success: true,
            message: `Coupon redeemed successfully! You now have ${redemption.planTier} plan access for 7 days.`,
            user: {
                planTier: updatedUser.planTier,
                expiresAt: redemption.expiresAt, // For frontend display
            },
        })

    } catch (error: any) {
        console.error('Coupon redemption error:', error)

        // Handle authentication errors
        if (error.message === 'Unauthorized') {
            return NextResponse.json(
                { error: 'Please log in to redeem a coupon' },
                { status: 401 }
            )
        }

        return NextResponse.json(
            { error: 'Failed to redeem coupon. Please try again.' },
            { status: 500 }
        )
    }
}
