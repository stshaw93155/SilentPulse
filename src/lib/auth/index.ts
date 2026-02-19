import { cookies } from 'next/headers'
import { jwtVerify, SignJWT } from 'jose'
import bcrypt from 'bcryptjs'
import prisma from '../database'

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || 'your-secret-key-change-in-production'
)

export interface SessionData {
    userId: string
    email: string
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12)
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash)
}

/**
 * Generate a JWT token
 */
export async function generateToken(payload: SessionData): Promise<string> {
    const token = await new SignJWT(payload as Record<string, any>)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('30d') // Token expires in 30 days
        .sign(JWT_SECRET)

    return token
}

/**
 * Verify and decode a JWT token
 */
export async function verifyToken(token: string): Promise<SessionData | null> {
    try {
        const { payload } = await jwtVerify(token, JWT_SECRET)

        // Extract and validate required fields
        if (typeof payload.userId === 'string' && typeof payload.email === 'string') {
            return {
                userId: payload.userId,
                email: payload.email
            }
        }
        return null
    } catch (error) {
        console.error('Token verification failed:', error)
        return null
    }
}

/**
 * Set authentication cookie
 */
export async function setAuthCookie(token: string): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.set('auth-token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30, // 30 days - persistent session
        path: '/',
    })
}

/**
 * Clear authentication cookie
 */
export async function clearAuthCookie(): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.delete('auth-token')
}

/**
 * Get current session from cookie
 */
export async function getSession(): Promise<SessionData | null> {
    try {
        const cookieStore = await cookies()
        const token = cookieStore.get('auth-token')?.value

        if (!token) {
            return null
        }

        const session = await verifyToken(token)
        if (!session) {
            return null
        }

        // Verify user still exists in database
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { id: true, email: true }
        })

        if (!user) {
            return null
        }

        return {
            userId: user.id,
            email: user.email
        }
    } catch (error) {
        console.error('Session retrieval failed:', error)
        return null
    }
}

/**
 * Require authentication - throws if not authenticated
 */
export async function requireAuth(): Promise<SessionData> {
    const session = await getSession()

    if (!session) {
        throw new Error('Unauthorized')
    }

    return session
}
