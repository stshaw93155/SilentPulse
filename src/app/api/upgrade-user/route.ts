
import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { hash } from 'bcryptjs'

export async function GET() {
    try {
        const email = 'stshaw112@gmail.com'

        // Check if user exists first
        const existingUser = await prisma.user.findUnique({ where: { email } })

        let user;
        if (existingUser) {
            user = await prisma.user.update({
                where: { email },
                data: {
                    planTier: 'ENTERPRISE' as any,
                    isAdmin: true,
                    emailVerified: true
                }
            })
        } else {
            const passwordHash = await hash('Enterprise@123', 10)
            user = await prisma.user.create({
                data: {
                    email,
                    name: 'Admin User',
                    passwordHash,
                    planTier: 'ENTERPRISE' as any,
                    isAdmin: true,
                    emailVerified: true,
                }
            })
        }

        return NextResponse.json({
            success: true,
            message: `User ${user.email} upgraded to ENTERPRISE plan`,
            user
        })
    } catch (error) {
        console.error('Upgrade error:', error)
        return NextResponse.json({ error: String(error) }, { status: 500 })
    }
}
