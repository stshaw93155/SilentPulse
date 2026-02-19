import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required')
}
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET)

// Routes that require authentication
const protectedPaths = ['/dashboard']

// Routes that should redirect to dashboard if already logged in
const authPaths = ['/login', '/signup']

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl
    const token = request.cookies.get('auth-token')?.value

    // Check if the path is protected
    const isProtected = protectedPaths.some(path => pathname.startsWith(path))
    const isAuthPage = authPaths.some(path => pathname.startsWith(path))

    if (isProtected) {
        // No token → redirect to login
        if (!token) {
            const loginUrl = new URL('/login', request.url)
            loginUrl.searchParams.set('redirect', pathname)
            return NextResponse.redirect(loginUrl)
        }

        // Verify token is valid
        try {
            await jwtVerify(token, JWT_SECRET)
        } catch {
            // Invalid/expired token → clear cookie and redirect to login
            const loginUrl = new URL('/login', request.url)
            loginUrl.searchParams.set('redirect', pathname)
            const response = NextResponse.redirect(loginUrl)
            response.cookies.delete('auth-token')
            return response
        }
    }

    // If user is already logged in and visits login/signup, redirect to dashboard
    if (isAuthPage && token) {
        try {
            await jwtVerify(token, JWT_SECRET)
            return NextResponse.redirect(new URL('/dashboard', request.url))
        } catch {
            // Token invalid — let them through to login/signup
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
