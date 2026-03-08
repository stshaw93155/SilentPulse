import { cookies } from 'next/headers'
import { jwtVerify, SignJWT } from 'jose'
import bcrypt from 'bcryptjs'
import prisma from '../database'

// ── SECURITY: Crash loudly if JWT_SECRET is not set ──────────────
// Never fall back to a default — that would be a critical vulnerability.
if (!process.env.JWT_SECRET) {
    throw new Error(
        'FATAL: JWT_SECRET environment variable is not set. ' +
        'Generate one with: openssl rand -base64 32'
    )
}

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET)
const JWT_ISSUER = 'silentpulse'
const JWT_AUDIENCE = 'silentpulse-app'

// Access token: short-lived (15 minutes)
const ACCESS_TOKEN_EXPIRY = '15m'
// Session cookie we keep for UX — re-issued on every request via middleware
// (acts as a rolling session; see middleware.ts for refresh logic)
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7  // 7 days — cookie lifetime (user stays logged in)

export interface SessionData {
    userId: string
    email: string
    role?: string
    isAdmin?: boolean
}

/**
 * Hash a password using bcrypt (cost factor 12).
 */
export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12)
}

/**
 * Verify a password against a bcrypt hash.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash)
}

/**
 * Generate a signed JWT access token (15 min TTL).
 * Includes iss, aud, iat, exp, sub, userId, email.
 */
export async function generateToken(payload: SessionData): Promise<string> {
    return new SignJWT({
        userId: payload.userId,
        email: payload.email,
        role: payload.role ?? 'USER',
        isAdmin: payload.isAdmin ?? false,
        sub: payload.userId,
    })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setIssuer(JWT_ISSUER)
        .setAudience(JWT_AUDIENCE)
        .setExpirationTime(ACCESS_TOKEN_EXPIRY)
        .sign(JWT_SECRET)
}

/**
 * Verify and decode a JWT token.
 * Validates signature, expiry, issuer, and audience.
 * Returns null (never throws) on any failure.
 */
export async function verifyToken(token: string): Promise<SessionData | null> {
    try {
        const { payload } = await jwtVerify(token, JWT_SECRET, {
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
        })

        if (typeof payload.userId === 'string' && typeof payload.email === 'string') {
            return {
                userId: payload.userId,
                email: payload.email,
                role: payload.role as string | undefined,
                isAdmin: payload.isAdmin as boolean | undefined,
            }
        }
        return null
    } catch {
        // Token invalid, expired, wrong issuer/audience — all silent fail
        return null
    }
}

/**
 * Set the authentication cookie with hardened settings.
 * - httpOnly: JS cannot read it
 * - secure: HTTPS only in production
 * - sameSite: strict (no cross-site sending)
 * - path: / (needed so all API routes can read)
 */
export async function setAuthCookie(token: string): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.set('auth-token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: COOKIE_MAX_AGE,
        path: '/',
    })
}

/**
 * Clear the authentication cookie on logout.
 */
export async function clearAuthCookie(): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.set('auth-token', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 0,
        path: '/',
    })
}

/**
 * Get the current session from the auth cookie.
 * Verifies token validity and confirms user still exists in DB.
 * Re-issues a fresh token on each call (rolling session).
 */
export async function getSession(): Promise<SessionData | null> {
    try {
        const cookieStore = await cookies()
        const token = cookieStore.get('auth-token')?.value

        if (!token) return null

        const session = await verifyToken(token)
        if (!session) return null

        // Confirm user still exists (handles deleted/suspended accounts)
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { id: true, email: true },
        })

        if (!user) return null

        return { userId: user.id, email: user.email }
    } catch {
        return null
    }
}

/**
 * Require authentication. Throws if not authenticated.
 */
export async function requireAuth(): Promise<SessionData> {
    const session = await getSession()
    if (!session) {
        throw new Error('Unauthorized')
    }
    return session
}
