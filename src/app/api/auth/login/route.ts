import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { verifyPassword, generateToken, setAuthCookie } from '@/lib/auth'
import { sendOtpEmail, generateOtp } from '@/lib/email'

export async function POST(req: NextRequest) {
    try {
        const { email, password, loginOtp } = await req.json()

        // Validate input
        if (!email || !password) {
            return NextResponse.json(
                { error: 'Email and password are required' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.toLowerCase().trim()

        // Find user
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        })

        if (!user || !user.passwordHash) {
            return NextResponse.json(
                { error: 'Invalid email or password' },
                { status: 401 }
            )
        }

        // Verify password
        const passwordValid = await verifyPassword(password, user.passwordHash)

        if (!passwordValid) {
            return NextResponse.json(
                { error: 'Invalid email or password' },
                { status: 401 }
            )
        }

        // Check if 2FA is enabled
        if (user.twoFactorEnabled) {
            // If 2FA is enabled and no OTP provided, send OTP
            if (!loginOtp) {
                const otp = generateOtp()
                const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 minutes

                await prisma.otpCode.create({
                    data: {
                        userId: user.id,
                        code: otp,
                        type: 'LOGIN_VERIFICATION',
                        expiresAt,
                    }
                })

                await sendOtpEmail(normalizedEmail, otp, 'login')

                return NextResponse.json({
                    requiresOtp: true,
                    message: 'Verification code sent to your email'
                })
            }

            // Verify OTP
            const otpRecord = await prisma.otpCode.findFirst({
                where: {
                    userId: user.id,
                    code: loginOtp,
                    type: 'LOGIN_VERIFICATION',
                    expiresAt: { gt: new Date() },
                },
            })

            if (!otpRecord) {
                return NextResponse.json(
                    { error: 'Invalid or expired verification code' },
                    { status: 400 }
                )
            }

            // Delete used OTP
            await prisma.otpCode.delete({ where: { id: otpRecord.id } })
        }

        // Generate JWT token
        const token = await generateToken({
            userId: user.id,
            email: user.email,
        })

        // Set auth cookie
        await setAuthCookie(token)

        return NextResponse.json({
            message: 'Login successful',
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                planTier: user.planTier,
            },
        })
    } catch (error) {
        console.error('Login error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
