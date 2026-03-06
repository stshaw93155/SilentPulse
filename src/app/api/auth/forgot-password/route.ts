import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { generateOtp, sendOtpEmail } from '@/lib/email'

export async function POST(req: NextRequest) {
    try {
        const { email } = await req.json()

        if (!email || typeof email !== 'string') {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 })
        }

        const normalizedEmail = email.toLowerCase().trim()

        // Always return success — don't reveal if account exists (security best practice)
        const user = await prisma.user.findUnique({ where: { email: normalizedEmail } })

        if (user) {
            const otp = generateOtp()
            const expiresAt = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes

            // Invalidate existing unused password reset OTPs
            await prisma.otpCode.updateMany({
                where: {
                    userId: user.id,
                    type: 'LOGIN_VERIFICATION',
                    used: false,
                },
                data: { used: true },
            })

            // Create new OTP
            await prisma.otpCode.create({
                data: {
                    userId: user.id,
                    code: otp,
                    type: 'LOGIN_VERIFICATION',
                    expiresAt,
                },
            })

            // Send reset email
            await sendOtpEmail(normalizedEmail, otp, 'reset')
        }

        // Always return success to prevent user enumeration
        return NextResponse.json({
            success: true,
            message: 'If an account with that email exists, a reset code has been sent.',
        })
    } catch (error) {
        console.error('[FORGOT_PASSWORD]', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
