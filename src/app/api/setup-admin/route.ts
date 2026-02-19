
import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { hash } from 'bcryptjs'

export async function GET() {
    try {
        const email = 'test@SilentPulse.com'
        const passwordHash = await hash('Test@123', 10)

        const user = await prisma.user.upsert({
            where: { email },
            update: { isAdmin: true },
            create: {
                email,
                name: 'Test Admin',
                passwordHash,
                isAdmin: true,
                emailVerified: true,
            }
        })
        return NextResponse.json({ success: true, user })
    } catch (error) {
        console.error('Setup admin error:', error)
        return NextResponse.json({ error: String(error) }, { status: 500 })
    }
}
