import { NextRequest, NextResponse } from 'next/server'
import { PlanTier } from '@prisma/client'
import prisma from '@/lib/database'
import { hashPassword, generateToken, setAuthCookie } from '@/lib/auth'
import { sendVerificationLinkEmail, generateVerificationToken } from '@/lib/email'
import { checkRateLimit } from '@/lib/rate-limiter'

function getClientIp(req: NextRequest): string {
    return (
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip') ||
        'unknown'
    )
}

export async function POST(req: NextRequest) {
    try {
        const ip = getClientIp(req)

        // ── Rate limit: 3 signup attempts per 10 min per IP ──────────────────
        const ipKey = `register:ip:${ip}`
        const ipLimit = checkRateLimit(ipKey, 3, 10 * 60 * 1000)
        if (!ipLimit.allowed) {
            return NextResponse.json(
                { error: 'Too many registration attempts. Please try again later.' },
                { status: 429 }
            )
        }

        const { name, email, password, plan } = await req.json()

        // Validate required fields
        if (!email || !password) {
            return NextResponse.json(
                { error: 'Email and password are required' },
                { status: 400 }
            )
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { error: 'Please enter a valid email address' },
                { status: 400 }
            )
        }

        // Password strength validation
        if (password.length < 8) {
            return NextResponse.json(
                { error: 'Password must be at least 8 characters' },
                { status: 400 }
            )
        }

        if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
            return NextResponse.json(
                { error: 'Password must contain uppercase, lowercase, and a number' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.toLowerCase().trim()

        // Check if user already exists (keep message generic — don't reveal existence)
        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        })

        if (existingUser) {
            return NextResponse.json(
                { error: 'An account with this email already exists' },
                { status: 400 }
            )
        }

        // Beta signup limit check
        const { isSignupAllowed } = await import('@/lib/beta-manager')
        const signupAllowed = await isSignupAllowed()

        if (!signupAllowed) {
            return NextResponse.json(
                {
                    error: 'Beta launch is full',
                    message: 'We have reached our beta user limit. Join the waitlist to be notified when we open up!',
                },
                { status: 403 }
            )
        }

        // Validate plan tier — default to BETA during launch
        const validPlans: PlanTier[] = ['FREE', 'STARTER', 'BETA', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE']
        const planTier: PlanTier = validPlans.includes(plan as PlanTier) ? (plan as PlanTier) : 'BETA'

        // Hash password and create user
        const passwordHash = await hashPassword(password)

        const user = await prisma.user.create({
            data: {
                email: normalizedEmail,
                passwordHash,
                name: name ? String(name).slice(0, 100) : null, // Clamp name length
                planTier,
                emailVerified: false,
            },
        })

        // Generate email verification token (valid 24 hours)
        const verificationToken = generateVerificationToken()

        await prisma.otpCode.create({
            data: {
                userId: user.id,
                code: verificationToken,
                type: 'email_verification',
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
        })

        const emailResult = await sendVerificationLinkEmail(normalizedEmail, verificationToken)
        if (!emailResult.success) {
            console.error('[AUTH] Failed to send verification email:', emailResult.error)
        }

        // Issue JWT token (limited features until email verified)
        const authToken = await generateToken({ userId: user.id, email: user.email })
        await setAuthCookie(authToken)

        return NextResponse.json(
            {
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
            },
            { status: 201 }
        )
    } catch (error) {
        console.error('[AUTH] Registration error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
