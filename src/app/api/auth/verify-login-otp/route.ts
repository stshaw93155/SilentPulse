import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { generateToken, setAuthCookie } from '@/lib/auth'

export async function POST(req: NextRequest) {
    try {
        const { email, code } = await req.json()

        // Validate input
        if (!email || !code) {
            return NextResponse.json(
                { error: 'Email and verification code are required' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.toLowerCase().trim()

        // Find user
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        })

        if (!user) {
            return NextResponse.json(
                { error: 'Invalid email or verification code' },
                { status: 401 }
            )
        }

        // Verify OTP
        const otpRecord = await prisma.otpCode.findFirst({
            where: {
                userId: user.id,
                code: code,
                type: 'login',
                used: false,
                expiresAt: { gt: new Date() },
            },
        })

        if (!otpRecord) {
            return NextResponse.json(
                { error: 'Invalid or expired verification code' },
                { status: 400 }
            )
        }

        // Mark OTP as used
        await prisma.otpCode.update({
            where: { id: otpRecord.id },
            data: { used: true },
        })

        // Generate JWT token
        const authToken = await generateToken({
            userId: user.id,
            email: user.email,
        })

        // Set auth cookie
        await setAuthCookie(authToken)

        return NextResponse.json({
            success: true,
            message: 'Login successful',
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                planTier: user.planTier,
                emailVerified: user.emailVerified,
            },
        })
    } catch (error) {
        console.error('Verify login OTP error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
