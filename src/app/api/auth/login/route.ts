import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { verifyPassword, generateToken, setAuthCookie } from '@/lib/auth'
import { sendOtpEmail, generateOtp } from '@/lib/email'
import { checkRateLimit, lockKey, clearRateLimit, getAttemptCount } from '@/lib/rate-limiter'

// Minimum 200ms response to prevent timing attacks that reveal whether an
// email exists in the database.
const MIN_RESPONSE_MS = 200

// Dummy hash to run bcrypt against when user is not found (prevents timing leak)
const DUMMY_HASH = '$2a$12$dummy.hash.value.to.prevent.timing.attacks.aaaaaaaaaaa'

function getClientIp(req: NextRequest): string {
    return (
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip') ||
        'unknown'
    )
}

export async function POST(req: NextRequest) {
    const startTime = Date.now()

    // Helper to enforce minimum response time
    async function respond(body: object, status: number) {
        const elapsed = Date.now() - startTime
        if (elapsed < MIN_RESPONSE_MS) {
            await new Promise(res => setTimeout(res, MIN_RESPONSE_MS - elapsed))
        }
        return NextResponse.json(body, { status })
    }

    try {
        const { email, password, loginOtp } = await req.json()

        if (!email || !password) {
            return respond({ error: 'Email and password are required' }, 400)
        }

        const ip = getClientIp(req)
        const normalizedEmail = email.toLowerCase().trim()

        // ── 1. IP-level rate limit: 5 attempts per 15 min ────────────────────
        const ipKey = `login:ip:${ip}`
        const ipLimit = checkRateLimit(ipKey, 5, 15 * 60 * 1000)
        if (!ipLimit.allowed) {
            return respond(
                { error: 'Too many login attempts. Please try again in 15 minutes.' },
                429
            )
        }

        // ── 2. Email-level rate limit: 10 attempts → account lock ────────────
        const emailKey = `login:email:${normalizedEmail}`
        const emailCount = getAttemptCount(emailKey, 60 * 60 * 1000)
        const EMAIL_LOCK_LIMIT = 10 // lock account after 10 failures

        // Check email-level rate limit separately (it's cumulative over 1hr)
        const emailLimit = checkRateLimit(emailKey, EMAIL_LOCK_LIMIT, 60 * 60 * 1000)
        if (!emailLimit.allowed) {
            return respond(
                { error: 'Account temporarily locked due to too many failed attempts. Please try again later or reset your password.' },
                429
            )
        }

        // ── 3. Fetch user — always do this even if not found ─────────────────
        // This prevents timing attacks that reveal whether email exists.
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        })

        // ── 4. Always run password verification to maintain constant time ─────
        const hashToVerify = user?.passwordHash ?? DUMMY_HASH
        const passwordValid = await verifyPassword(password, hashToVerify)

        if (!user || !user.passwordHash || !passwordValid) {
            // Record failed attempt for both IP and email keys
            // (ipLimit.allowed check already recorded one — this increments email count)
            checkRateLimit(emailKey, EMAIL_LOCK_LIMIT, 60 * 60 * 1000)
            return respond(
                { error: 'Invalid email or password' },
                401
            )
        }

        // ── 5. Password valid — clear IP rate limit counter ───────────────────
        clearRateLimit(ipKey)

        // ── 6. 2FA / OTP flow ─────────────────────────────────────────────────
        if (user.twoFactorEnabled) {
            if (!loginOtp) {
                const otp = generateOtp()
                const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 min

                await prisma.otpCode.create({
                    data: {
                        userId: user.id,
                        code: otp,
                        type: 'LOGIN_VERIFICATION',
                        expiresAt,
                    },
                })

                await sendOtpEmail(normalizedEmail, otp, 'login')

                return respond(
                    { requiresOtp: true, message: 'Verification code sent to your email' },
                    200
                )
            }

            // Verify OTP
            const otpRecord = await prisma.otpCode.findFirst({
                where: {
                    userId: user.id,
                    code: loginOtp,
                    type: 'LOGIN_VERIFICATION',
                    expiresAt: { gt: new Date() },
                },
            })

            if (!otpRecord) {
                return respond(
                    { error: 'Invalid or expired verification code' },
                    400
                )
            }

            // Consume OTP (one-time use)
            await prisma.otpCode.delete({ where: { id: otpRecord.id } })
        }

        // ── 7. Issue JWT and set cookie ────────────────────────────────────────
        const token = await generateToken({
            userId: user.id,
            email: user.email,
            role: user.role,
            isAdmin: user.isAdmin,
        })
        await setAuthCookie(token)

        return respond(
            {
                message: 'Login successful',
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    planTier: user.planTier,
                },
            },
            200
        )
    } catch (error) {
        // Log internally but never expose error details to client
        console.error('[AUTH] Login error:', error)
        return respond({ error: 'Internal server error' }, 500)
    }
}
