import { v4 as uuidv4 } from 'uuid'
import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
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

        // Find user using raw query
        // We select enough fields to check password and lock status
        // Note: twoFactorEnabled/Secret might be null/false
        const users = await prisma.$queryRaw<Array<{
            id: string
            email: string
            name: string | null
            passwordHash: string
            planTier: string
            emailVerified: boolean
            failedLoginAttempts: number
            lockedUntil: Date | null
            twoFactorEnabled: boolean
            twoFactorSecret: string | null
        }>>`SELECT * FROM "User" WHERE email = ${normalizedEmail} LIMIT 1`

        const user = users[0]

        if (!user) {
            return NextResponse.json(
                { error: 'Invalid email or password' },
                { status: 401 }
            )
        }

        // Check if account is locked
        if (user.lockedUntil && new Date() < new Date(user.lockedUntil)) {
            const minutesLeft = Math.ceil((new Date(user.lockedUntil).getTime() - Date.now()) / 60000)
            return NextResponse.json(
                { error: `Account temporarily locked. Try again in ${minutesLeft} minute(s).` },
                { status: 423 }
            )
        }

        // Verify password
        const isValidPassword = await verifyPassword(password, user.passwordHash)

        if (!isValidPassword) {
            // Increment failed attempts
            const newAttempts = (user.failedLoginAttempts || 0) + 1
            const shouldLock = newAttempts >= 5

            await prisma.$executeRaw`
                UPDATE "User" 
                SET "failedLoginAttempts" = ${newAttempts},
                    "lockedUntil" = ${shouldLock ? new Date(Date.now() + 15 * 60 * 1000) : null}
                WHERE id = ${user.id}
            `

            if (shouldLock) {
                return NextResponse.json(
                    { error: 'Too many failed attempts. Account locked for 15 minutes.' },
                    { status: 423 }
                )
            }

            const attemptsLeft = 5 - newAttempts
            return NextResponse.json(
                { error: `Invalid email or password. ${attemptsLeft} attempt(s) remaining.` },
                { status: 401 }
            )
        }

        // Password is correct - now check for OTP
        // Priority 1: 2FA (TOTP) from Authenticator App
        if (user.twoFactorEnabled && user.twoFactorSecret) {
            if (!loginOtp) {
                return NextResponse.json({
                    requiresOtp: true,
                    message: 'Please enter your authenticator code'
                })
            }

            // Verify TOTP using library
            try {
                const OTPAuth = require('otpauth')

                const totp = new OTPAuth.TOTP({
                    issuer: 'BrokFinder',
                    label: user.email,
                    algorithm: 'SHA1',
                    digits: 6,
                    period: 30,
                    secret: OTPAuth.Secret.fromBase32(user.twoFactorSecret)
                })

                // Validate (window 1 means +/- 30 sec)
                const delta = totp.validate({ token: loginOtp, window: 1 })

                if (delta === null) {
                    return NextResponse.json(
                        { error: 'Invalid authenticator code' },
                        { status: 401 }
                    )
                }
            } catch (err) {
                console.error('TOTP verification error:', err)
                return NextResponse.json(
                    { error: 'Failed to verify 2FA code' },
                    { status: 500 }
                )
            }
        }
        // Priority 2: Login OTP (Email) - only if 2FA is NOT enabled
        else if (!loginOtp) {
            console.log('Generate OTP for', user.email)
            // Generate and send OTP
            const otp = generateOtp()
            const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

            // Delete any existing login OTPs for this user
            // Use explicit cast for Enum
            await prisma.$executeRaw`
                DELETE FROM "OtpCode" 
                WHERE "userId" = ${user.id} AND type = 'LOGIN_VERIFICATION'::"OtpType"
            `

            // Create new OTP
            const newId = uuidv4()
            await prisma.$executeRaw`
                INSERT INTO "OtpCode" (id, "userId", code, type, "expiresAt", used, "createdAt")
                VALUES (${newId}, ${user.id}, ${otp}, 'LOGIN_VERIFICATION'::"OtpType", ${expiresAt}, false, NOW())
            `

            // Send OTP email
            try {
                const emailResult = await sendOtpEmail(user.email, otp, 'login')
                if (!emailResult.success) {
                    console.error('Failed to send login OTP:', emailResult.error)
                    // Return strict error
                    return NextResponse.json(
                        { error: 'Failed to send verification code. Please try again.' },
                        { status: 500 }
                    )
                }
            } catch (emailErr) {
                console.error('Email sending threw exception:', emailErr)
                return NextResponse.json(
                    { error: 'Failed to send verification code (System Error).' },
                    { status: 500 }
                )
            }

            return NextResponse.json({
                requiresOtp: true,
                message: 'Verification code sent to your email'
            })
        }
        // Verify Email OTP
        else if (!user.twoFactorEnabled) {
            const otpRecords = await prisma.$queryRaw<Array<{
                id: string
                code: string
                expiresAt: Date
                used: boolean
            }>>`
                SELECT * FROM "OtpCode" 
                WHERE "userId" = ${user.id} 
                AND type = 'LOGIN_VERIFICATION'::"OtpType" 
                AND used = false 
                AND "expiresAt" > NOW()
                ORDER BY "createdAt" DESC 
                LIMIT 1
            `

            const otpRecord = otpRecords[0]

            if (!otpRecord || otpRecord.code !== loginOtp) {
                return NextResponse.json(
                    { error: 'Invalid or expired verification code' },
                    { status: 401 }
                )
            }

            // Mark OTP as used
            await prisma.$executeRaw`
                UPDATE "OtpCode" SET used = true WHERE id = ${otpRecord.id}
            `
        }

        // Successful login - reset failed attempts
        await prisma.$executeRaw`
            UPDATE "User" 
            SET "failedLoginAttempts" = 0,
                "lockedUntil" = NULL,
                "lastLoginAt" = NOW()
            WHERE id = ${user.id}
        `

        // Generate JWT token
        const token = generateToken({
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
                emailVerified: user.emailVerified,
            },
        })
    } catch (error) {
        console.error('Login error detailed:', error)
        // Check if it's a Prisma error
        if (typeof error === 'object' && error !== null && 'code' in error) {
            console.error('Prisma Error Code:', (error as any).code)
        }
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
