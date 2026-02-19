import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url)
        const token = searchParams.get('token')

        if (!token) {
            return NextResponse.redirect(new URL('/login?error=invalid_token', req.url))
        }

        // Find the verification token
        const otpRecord = await prisma.otpCode.findFirst({
            where: {
                code: token,
                type: 'email_verification',
                used: false,
            },
            include: {
                user: true,
            },
        })

        if (!otpRecord) {
            return NextResponse.redirect(new URL('/login?error=invalid_token', req.url))
        }

        // Check if token is expired (24 hours)
        const isExpired = new Date() > otpRecord.expiresAt
        if (isExpired) {
            return NextResponse.redirect(new URL('/login?error=expired_token', req.url))
        }

        // Mark user as verified
        await prisma.user.update({
            where: { id: otpRecord.userId },
            data: { emailVerified: true },
        })

        // Mark token as used
        await prisma.otpCode.update({
            where: { id: otpRecord.id },
            data: { used: true },
        })

        // Redirect to login with success message
        return NextResponse.redirect(new URL('/login?verified=true', req.url))
    } catch (error) {
        console.error('Email verification error:', error)
        return NextResponse.redirect(new URL('/login?error=verification_failed', req.url))
    }
}
