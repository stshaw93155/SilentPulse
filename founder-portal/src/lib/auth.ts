import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import prisma from './db'

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET ?? 'founder-secret')
const COOKIE = 'founder_session'

export async function signIn(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } })
    // Allow isAdmin OR role === 'FOUNDER'
    if (!user || (!user.isAdmin && (user as unknown as { role?: string }).role !== 'FOUNDER')) return null

    const hash = user.passwordHash || user.password || ''
    const ok = await bcrypt.compare(password, hash)
    if (!ok) return null

    const token = await new SignJWT({ userId: user.id, email: user.email, isAdmin: user.isAdmin })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('12h')
        .sign(SECRET)

    return token
}

export async function getSession() {
    try {
        const jar = await cookies()
        const token = jar.get(COOKIE)?.value
        if (!token) return null
        const { payload } = await jwtVerify(token, SECRET)
        return payload as { userId: string; email: string; isAdmin: boolean }
    } catch {
        return null
    }
}

export { COOKIE }
