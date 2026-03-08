import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required')
}
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET)
const JWT_ISSUER = 'silentpulse'
const JWT_AUDIENCE = 'silentpulse-app'

const protectedPaths = ['/dashboard']
const authPaths = ['/login', '/signup']

interface JWTPayload {
    userId?: string
    role?: string
    isAdmin?: boolean
}

async function verifyToken(token: string): Promise<JWTPayload | null> {
    try {
        const { payload } = await jwtVerify(token, JWT_SECRET, {
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
        })
        return payload as JWTPayload
    } catch {
        return null
    }
}

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl
    const token = request.cookies.get('auth-token')?.value

    // ── /founder/* — hard 404 for anyone who isn't FOUNDER / isAdmin ──
    if (pathname.startsWith('/founder')) {
        if (!token) return NextResponse.json({}, { status: 404 })
        const payload = await verifyToken(token)
        if (!payload) return NextResponse.json({}, { status: 404 })
        if (payload.role !== 'FOUNDER' && !payload.isAdmin) return NextResponse.json({}, { status: 404 })
        // Valid founder — refresh cookie and continue
        const response = NextResponse.next()
        response.cookies.set('auth-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        })
        return response
    }

    const isProtected = protectedPaths.some(p => pathname.startsWith(p))
    const isAuthPage = authPaths.some(p => pathname.startsWith(p))

    if (isProtected) {
        if (!token) {
            const loginUrl = new URL('/login', request.url)
            return NextResponse.redirect(loginUrl)
        }
        const payload = await verifyToken(token)
        if (!payload) {
            const loginUrl = new URL('/login', request.url)
            const response = NextResponse.redirect(loginUrl)
            response.cookies.delete('auth-token')
            return response
        }
        const response = NextResponse.next()
        response.cookies.set('auth-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        })
        return response
    }

    if (isAuthPage && token) {
        const payload = await verifyToken(token)
        if (payload) {
            return NextResponse.redirect(new URL('/dashboard', request.url))
        }
    }

    return NextResponse.next()
}

export const config = {
    matcher: [
        '/dashboard/:path*',
        '/founder/:path*',
        '/login',
        '/signup',
    ],
}
