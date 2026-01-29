import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { hashPassword } from '@/lib/auth'

export async function POST(req: NextRequest) {
    try {
        const { email, code, newPassword } = await req.json()

        if (!email || !code || !newPassword) {
            return NextResponse.json(
                { error: 'Email, code, and new password are required' },
                { status: 400 }
            )
        }

        // Validate new password strength
        if (newPassword.length < 8) {
            return NextResponse.json(
                { error: 'Password must be at least 8 characters' },
                { status: 400 }
            )
        }

        const hasUppercase = /[A-Z]/.test(newPassword)
        const hasLowercase = /[a-z]/.test(newPassword)
        const hasNumber = /[0-9]/.test(newPassword)

        if (!hasUppercase || !hasLowercase || !hasNumber) {
            return NextResponse.json(
                { error: 'Password must contain uppercase, lowercase, and a number' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.toLowerCase().trim()

        // Find user
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail }
        })

        if (!user) {
            return NextResponse.json(
                { error: 'Invalid reset code' },
                { status: 400 }
            )
        }

        // Find valid OTP
        const otpRecord = await prisma.otpCode.findFirst({
            where: {
                userId: user.id,
                code: code,
                type: 'PASSWORD_RESET',
                used: false,
                expiresAt: { gt: new Date() }
            }
        })

        if (!otpRecord) {
            return NextResponse.json(
                { error: 'Invalid or expired reset code' },
                { status: 400 }
            )
        }

        // Hash new password
        const passwordHash = await hashPassword(newPassword)

        // Update password and mark OTP as used
        await prisma.$transaction([
            prisma.user.update({
                where: { id: user.id },
                data: {
                    passwordHash,
                    failedLoginAttempts: 0, // Reset lockout
                    lockedUntil: null
                }
            }),
            prisma.otpCode.update({
                where: { id: otpRecord.id },
                data: { used: true }
            })
        ])

        return NextResponse.json({
            message: 'Password reset successfully! You can now login with your new password.'
        })

    } catch (error) {
        console.error('Reset password error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
