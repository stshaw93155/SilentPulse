
import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { generateOtp, sendOtpEmail } from '@/lib/email'

export async function POST(req: NextRequest) {
    try {
        const { email, type } = await req.json()

        if (!email || !type) {
            return NextResponse.json(
                { error: 'Email and type are required' },
                { status: 400 }
            )
        }

        // Validate user depending on type
        const user = await prisma.user.findUnique({
            where: { email }
        })

        if (!user && (type === 'login' || type === 'reset')) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            )
        }

        // Generate OTP
        const otp = generateOtp()
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes

        // Save to database
        if (user) {
            // Check if OTP already exists for this user/type
            const existingOtp = await prisma.otpCode.findFirst({
                where: {
                    userId: user.id,
                    type: type === 'verification' ? 'EMAIL_VERIFICATION' : 'LOGIN_VERIFICATION',
                    used: false,
                    expiresAt: { gt: new Date() }
                }
            })

            if (existingOtp) {
                // Update existing OTP
                await prisma.otpCode.update({
                    where: { id: existingOtp.id },
                    data: {
                        code: otp,
                        expiresAt,
                        createdAt: new Date() // Reset creation time for cooldowns
                    }
                })
            } else {
                // Create new OTP
                await prisma.otpCode.create({
                    data: {
                        userId: user.id,
                        code: otp,
                        type: type === 'verification' ? 'EMAIL_VERIFICATION' : 'LOGIN_VERIFICATION',
                        expiresAt
                    }
                })
            }
        }

        // Send Email
        const sent = await sendOtpEmail(email, otp, type)

        if (!sent.success) {
            return NextResponse.json(
                { error: 'Failed to send OTP email' },
                { status: 500 }
            )
        }

        return NextResponse.json({
            message: 'OTP sent successfully',
            success: true
        })

    } catch (error) {
        console.error('OTP generation error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
