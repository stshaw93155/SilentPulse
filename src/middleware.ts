import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required')
}
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET)

// Must match values in src/lib/auth/index.ts
const JWT_ISSUER = 'silentpulse'
const JWT_AUDIENCE = 'silentpulse-app'

// Routes that require authentication
const protectedPaths = ['/dashboard']

// Routes that should redirect to dashboard if already logged in
const authPaths = ['/login', '/signup']

async function isValidToken(token: string): Promise<boolean> {
    try {
        await jwtVerify(token, JWT_SECRET, {
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
        })
        return true
    } catch {
        return false
    }
}

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl
    const token = request.cookies.get('auth-token')?.value

    const isProtected = protectedPaths.some(path => pathname.startsWith(path))
    const isAuthPage = authPaths.some(path => pathname.startsWith(path))

    if (isProtected) {
        if (!token) {
            const loginUrl = new URL('/login', request.url)
            return NextResponse.redirect(loginUrl)
        }

        const valid = await isValidToken(token)
        if (!valid) {
            const loginUrl = new URL('/login', request.url)
            const response = NextResponse.redirect(loginUrl)
            response.cookies.delete('auth-token')
            return response
        }

        // Issue a fresh token (rolling session) via response Set-Cookie
        // This keeps the session alive on every dashboard navigation.
        const response = NextResponse.next()
        // Re-use existing cookie value — just extend its maxAge
        response.cookies.set('auth-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24 * 7, // 7 days rolling
            path: '/',
        })
        return response
    }

    // Already logged in visiting login/signup → redirect to dashboard
    if (isAuthPage && token) {
        const valid = await isValidToken(token)
        if (valid) {
            return NextResponse.redirect(new URL('/dashboard', request.url))
        }
    }

    return NextResponse.next()
}

export const config = {
    matcher: [
        '/dashboard/:path*',
        '/login',
        '/signup',
    ],
}
