import { NextRequest, NextResponse } from 'next/server'
import { signIn, COOKIE } from '@/lib/auth'

export async function POST(req: NextRequest) {
    const { email, password } = await req.json()
    if (!email || !password) {
        return NextResponse.json({ error: 'Email and password required' }, { status: 400 })
    }
    const token = await signIn(email, password)
    if (!token) {
        return NextResponse.json({ error: 'Invalid credentials or not an admin account' }, { status: 401 })
    }
    const res = NextResponse.json({ ok: true })
    res.cookies.set(COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 12, // 12 hours
    })
    return res
}
