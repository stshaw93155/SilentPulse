import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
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

        if (typeof newPassword !== 'string' || newPassword.length < 8) {
            return NextResponse.json(
                { error: 'Password must be at least 8 characters' },
                { status: 400 }
            )
        }

        const normalizedEmail = (email as string).toLowerCase().trim()

        // Find user
        const user = await prisma.user.findUnique({ where: { email: normalizedEmail } })
        if (!user) {
            return NextResponse.json({ error: 'Invalid or expired reset code' }, { status: 400 })
        }

        // Find the latest unused OTP for this user
        const otpRecord = await prisma.otpCode.findFirst({
            where: {
                userId: user.id,
                type: 'LOGIN_VERIFICATION',
                used: false,
                expiresAt: { gt: new Date() },
            },
            orderBy: { createdAt: 'desc' },
        })

        if (!otpRecord || otpRecord.code !== code.toString().trim()) {
            return NextResponse.json(
                { error: 'Invalid or expired reset code. Please request a new one.' },
                { status: 400 }
            )
        }

        // Mark OTP as used and update password atomically
        const hashedPassword = await hashPassword(newPassword)

        await prisma.$transaction([
            prisma.otpCode.update({
                where: { id: otpRecord.id },
                data: { used: true },
            }),
            prisma.user.update({
                where: { id: user.id },
                data: { password: hashedPassword },
            }),
        ])

        return NextResponse.json({
            success: true,
            message: 'Password reset successfully. You can now log in.',
        })
    } catch (error) {
        console.error('[RESET_PASSWORD]', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
