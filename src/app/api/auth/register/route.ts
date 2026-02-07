import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { hashPassword, generateToken, setAuthCookie } from '@/lib/auth'
import { sendOtpEmail, generateOtp, sendVerificationLinkEmail, generateVerificationToken } from '@/lib/email'

export async function POST(req: NextRequest) {
    try {
        const { name, email, password, plan } = await req.json()

        // Validate input
        if (!email || !password) {
            return NextResponse.json(
                { error: 'Email and password are required' },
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

        // Strong password validation
        if (password.length < 8) {
            return NextResponse.json(
                { error: 'Password must be at least 8 characters' },
                { status: 400 }
            )
        }

        // Check for uppercase, lowercase, and number
        const hasUppercase = /[A-Z]/.test(password)
        const hasLowercase = /[a-z]/.test(password)
        const hasNumber = /[0-9]/.test(password)

        if (!hasUppercase || !hasLowercase || !hasNumber) {
            return NextResponse.json(
                { error: 'Password must contain uppercase, lowercase, and a number' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.toLowerCase().trim()

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        })

        if (existingUser) {
            return NextResponse.json(
                { error: 'An account with this email already exists' },
                { status: 400 }
            )
        }

        // Check if signups are allowed (beta launch - 25 user limit)
        const { isSignupAllowed } = await import('@/lib/beta-manager')
        const signupAllowed = await isSignupAllowed()

        if (!signupAllowed) {
            return NextResponse.json(
                {
                    error: 'Beta launch is full',
                    message: 'We have reached our beta user limit. Join the waitlist to be notified when we open up!'
                },
                { status: 403 }
            )
        }

        // Validate plan tier - all new users get BETA during launch
        const validPlans: any[] = ['FREE', 'BETA', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE']
        const planTier: string = validPlans.includes(plan) ? plan : 'BETA'

        // Hash password and create user
        const passwordHash = await hashPassword(password)

        const user = await prisma.user.create({
            data: {
                email: normalizedEmail,
                passwordHash,
                name: name || null,
                planTier,
                emailVerified: false, // Start as unverified
            },
        })

        // Generate OTP (6-digit code, valid for 10 minutes)
        const otp = generateOtp()
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

        await prisma.otpCode.create({
            data: {
                userId: user.id,
                code: otp,
                type: 'email_verification',
                expiresAt,
            }
        })

        // Send OTP email
        const emailResult = await sendOtpEmail(normalizedEmail, otp, 'verification')

        if (!emailResult.success) {
            console.error('Failed to send verification email:', emailResult.error)
            // FOR DEVELOPMENT: Log OTP to console when email fails
            console.log('⚡ VERIFICATION OTP for', normalizedEmail, ':', otp)
            console.log('Use this code to verify your account')
        } else {
            console.log('✅ Verification email sent to:', normalizedEmail)
        }

        // Generate JWT token (user can use app but with limited features until verified)
        // This token will be for immediate login, but the account will be unverified
        const authToken = await generateToken({
            userId: user.id,
            email: user.email,
        })

        // Set auth cookie
        await setAuthCookie(authToken)

        return NextResponse.json({
            message: 'Account created! Please check your email to verify your account.',
            email: normalizedEmail,
            requiresVerification: true,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                planTier: user.planTier,
                emailVerified: false,
            },
        })
    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
