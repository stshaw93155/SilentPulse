import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import speakeasy from 'speakeasy'
import QRCode from 'qrcode'

// GET /api/auth/2fa - Generate QR code for 2FA setup
export async function GET() {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { email: true, name: true }
        })

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        // Generate secret
        const secret = speakeasy.generateSecret({
            name: `SilentPulse (${user.email})`,
            issuer: 'SilentPulse',
            length: 32
        })

        // Generate QR code as data URL
        const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url || '')

        return NextResponse.json({
            secret: secret.base32,
            qrCode: qrCodeDataUrl
        })
    } catch (error) {
        console.error('Error generating 2FA:', error)
        return NextResponse.json({ error: 'Failed to generate 2FA' }, { status: 500 })
    }
}

// POST /api/auth/2fa - Verify and enable 2FA
export async function POST(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { code, secret } = body

        if (!code || !secret) {
            return NextResponse.json({ error: 'Code and secret are required' }, { status: 400 })
        }

        // Verify the code
        const verified = speakeasy.totp.verify({
            secret: secret,
            encoding: 'base32',
            token: code,
            window: 2 // Allow 2 time steps before/after to account for clock drift
        })

        if (!verified) {
            return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 })
        }

        // Enable 2FA and save secret
        await prisma.user.update({
            where: { id: session.userId },
            data: {
                twoFactorEnabled: true,
                twoFactorSecret: secret
            }
        })

        return NextResponse.json({ message: '2FA enabled successfully' })
    } catch (error) {
        console.error('Error enabling 2FA:', error)
        return NextResponse.json({ error: 'Failed to enable 2FA' }, { status: 500 })
    }
}

// DELETE /api/auth/2fa - Disable 2FA
export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { code } = body

        if (!code) {
            return NextResponse.json({ error: 'Code is required' }, { status: 400 })
        }

        // Get user's 2FA secret
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { twoFactorSecret: true, twoFactorEnabled: true }
        })

        if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
            return NextResponse.json({ error: '2FA is not enabled' }, { status: 400 })
        }

        // Verify the code before disabling
        const verified = speakeasy.totp.verify({
            secret: user.twoFactorSecret,
            encoding: 'base32',
            token: code,
            window: 2
        })

        if (!verified) {
            return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 })
        }

        // Disable 2FA and remove secret
        await prisma.user.update({
            where: { id: session.userId },
            data: {
                twoFactorEnabled: false,
                twoFactorSecret: null
            }
        })

        return NextResponse.json({ message: '2FA disabled successfully' })
    } catch (error) {
        console.error('Error disabling 2FA:', error)
        return NextResponse.json({ error: 'Failed to disable 2FA' }, { status: 500 })
    }
}
