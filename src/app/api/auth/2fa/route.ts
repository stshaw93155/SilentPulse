import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import * as OTPAuth from 'otpauth'
import QRCode from 'qrcode'

// Generate 2FA secret and QR code
export async function GET(req: NextRequest) {
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json(
                { error: 'Not authenticated' },
                { status: 401 }
            )
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId }
        })

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            )
        }

        if (user.twoFactorEnabled) {
            return NextResponse.json(
                { error: '2FA is already enabled' },
                { status: 400 }
            )
        }

        // Generate TOTP secret
        const totp = new OTPAuth.TOTP({
            issuer: 'BrokFinder',
            label: user.email,
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: new OTPAuth.Secret({ size: 20 })
        })

        const secret = totp.secret.base32
        const otpauthUrl = totp.toString()

        // Generate QR code
        const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl)

        // Store secret temporarily (not enabled until verified)
        await prisma.user.update({
            where: { id: user.id },
            data: { twoFactorSecret: secret }
        })

        return NextResponse.json({
            secret,
            qrCode: qrCodeDataUrl,
            message: 'Scan the QR code with your authenticator app, then enter the code to verify.'
        })

    } catch (error) {
        console.error('2FA setup error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}

// Verify and enable 2FA
export async function POST(req: NextRequest) {
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json(
                { error: 'Not authenticated' },
                { status: 401 }
            )
        }

        const { code } = await req.json()

        if (!code) {
            return NextResponse.json(
                { error: 'Verification code is required' },
                { status: 400 }
            )
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId }
        })

        if (!user || !user.twoFactorSecret) {
            return NextResponse.json(
                { error: 'Please set up 2FA first' },
                { status: 400 }
            )
        }

        // Verify the code
        const totp = new OTPAuth.TOTP({
            issuer: 'BrokFinder',
            label: user.email,
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(user.twoFactorSecret)
        })

        const delta = totp.validate({ token: code, window: 1 })

        if (delta === null) {
            return NextResponse.json(
                { error: 'Invalid verification code' },
                { status: 400 }
            )
        }

        // Enable 2FA
        await prisma.user.update({
            where: { id: user.id },
            data: { twoFactorEnabled: true }
        })

        return NextResponse.json({
            message: '2FA enabled successfully! You will need to enter a code from your authenticator app when logging in.',
            enabled: true
        })

    } catch (error) {
        console.error('2FA verification error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}

// Disable 2FA
export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json(
                { error: 'Not authenticated' },
                { status: 401 }
            )
        }

        const { code, password } = await req.json()

        const user = await prisma.user.findUnique({
            where: { id: session.userId }
        })

        if (!user || !user.twoFactorEnabled) {
            return NextResponse.json(
                { error: '2FA is not enabled' },
                { status: 400 }
            )
        }

        // Verify 2FA code
        const totp = new OTPAuth.TOTP({
            issuer: 'BrokFinder',
            label: user.email,
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(user.twoFactorSecret!)
        })

        const delta = totp.validate({ token: code, window: 1 })

        if (delta === null) {
            return NextResponse.json(
                { error: 'Invalid verification code' },
                { status: 400 }
            )
        }

        // Disable 2FA
        await prisma.user.update({
            where: { id: user.id },
            data: {
                twoFactorEnabled: false,
                twoFactorSecret: null
            }
        })

        return NextResponse.json({
            message: '2FA disabled successfully.',
            enabled: false
        })

    } catch (error) {
        console.error('2FA disable error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
