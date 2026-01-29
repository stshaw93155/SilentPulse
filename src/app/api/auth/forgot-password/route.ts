import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { sendOtpEmail, generateOtp } from '@/lib/email'

export async function POST(req: NextRequest) {
    try {
        const { email } = await req.json()

        if (!email) {
            return NextResponse.json(
                { error: 'Email is required' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.toLowerCase().trim()

        // Find user (don't reveal if user exists)
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail }
        })

        // Always return success to prevent email enumeration
        if (!user) {
            return NextResponse.json({
                message: 'If an account exists with this email, you will receive a reset code.'
            })
        }

        // Delete any existing reset OTPs for this user
        await prisma.otpCode.deleteMany({
            where: {
                userId: user.id,
                type: 'PASSWORD_RESET',
                used: false
            }
        })

        // Generate new OTP
        const otp = generateOtp()
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

        await prisma.otpCode.create({
            data: {
                userId: user.id,
                code: otp,
                type: 'PASSWORD_RESET',
                expiresAt,
            }
        })

        // Send reset email
        await sendOtpEmail(normalizedEmail, otp, 'reset')

        return NextResponse.json({
            message: 'If an account exists with this email, you will receive a reset code.'
        })

    } catch (error) {
        console.error('Forgot password error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
