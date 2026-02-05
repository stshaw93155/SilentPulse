import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { sendOtpEmail, generateOtp } from '@/lib/email'

export async function POST(req: NextRequest) {
    try {
        const { email } = await req.json()

        // Validate input
        if (!email) {
            return NextResponse.json(
                { error: 'Email is required' },
                { status: 400 }
            )
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { error: 'Please enter a valid email address' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.toLowerCase().trim()

        // Check if user exists
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        })

        if (!user) {
            return NextResponse.json(
                { error: 'No account found with this email' },
                { status: 404 }
            )
        }

        // Generate OTP (6-digit code, valid for 10 minutes)
        const otp = generateOtp()
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

        // Delete any existing login OTPs for this user
        await prisma.otpCode.deleteMany({
            where: {
                userId: user.id,
                type: 'login',
            }
        })

        // Create new OTP
        await prisma.otpCode.create({
            data: {
                userId: user.id,
                code: otp,
                type: 'login',
                expiresAt,
            }
        })

        // Send OTP email
        const emailResult = await sendOtpEmail(normalizedEmail, otp, 'login')

        if (!emailResult.success) {
            console.error('Failed to send login OTP:', emailResult.error)
            // FOR DEVELOPMENT: Log OTP to console when email fails
            console.log('⚡ LOGIN OTP for', normalizedEmail, ':', otp)
            console.log('Use this code to log in')
        } else {
            console.log('✅ Login OTP sent to:', normalizedEmail)
        }

        return NextResponse.json({
            success: true,
            message: 'Verification code sent to your email',
        })
    } catch (error) {
        console.error('Request login OTP error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
