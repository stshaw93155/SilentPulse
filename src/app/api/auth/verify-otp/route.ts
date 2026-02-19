
import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { sendMarketingEmail } from '@/lib/marketing'

export async function POST(req: NextRequest) {
    try {
        const { code, type } = await req.json()

        // Get current user from session
        const session = await getSession()

        if (!session) {
            return NextResponse.json(
                { error: 'Not authenticated' },
                { status: 401 }
            )
        }

        if (!code || !type) {
            return NextResponse.json(
                { error: 'Code and type are required' },
                { status: 400 }
            )
        }

        // Find valid OTP
        const otpRecord = await prisma.otpCode.findFirst({
            where: {
                userId: session.userId,
                code: code,
                type: type,
                used: false,
                expiresAt: { gt: new Date() }
            }
        })

        if (!otpRecord) {
            return NextResponse.json(
                { error: 'Invalid or expired code' },
                { status: 400 }
            )
        }

        // Mark OTP as used
        await prisma.otpCode.update({
            where: { id: otpRecord.id },
            data: { used: true }
        })

        // Handle different OTP types
        if (type === 'EMAIL_VERIFICATION') {
            await prisma.user.update({
                where: { id: session.userId },
                data: { emailVerified: true }
            })

            // Trigger State 1: Beta Welcome
            // Fire and forget (don't await) to speed up response
            sendMarketingEmail(session.userId, 'marketing_beta_welcome', {}).catch(console.error)

            return NextResponse.json({
                message: 'Email verified successfully!',
                verified: true
            })
        }

        if (type === 'LOGIN_VERIFICATION') {
            return NextResponse.json({
                message: 'Login verified successfully!',
                verified: true
            })
        }

        return NextResponse.json({ message: 'Code verified', verified: true })

    } catch (error) {
        console.error('OTP verification error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
