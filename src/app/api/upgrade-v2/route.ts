
import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { hash } from 'bcryptjs'
import { enforcePlanLimits } from '@/lib/payment/enforce-limits'

export async function GET() {
    try {
        const email = 'stshaw112@gmail.com'
        console.log('Attempting upgrade for:', email)

        let user = await prisma.user.findUnique({ where: { email } })

        if (user) {
            console.log('Found user, upgrading...')
            user = await prisma.user.update({
                where: { email },
                data: {
                    planTier: 'ENTERPRISE' as any,
                    isAdmin: true,
                    emailVerified: true
                }
            })
        } else {
            console.log('Creating new ENTERPRISE user...')
            // Use a simple password hash for now
            const passwordHash = await hash('Enterprise@123', 10)
            user = await prisma.user.create({
                data: {
                    email,
                    name: 'Enterprise User',
                    passwordHash,
                    planTier: 'ENTERPRISE' as any,
                    isAdmin: true,
                    emailVerified: true,
                }
            })
        }

        return NextResponse.json({
            success: true,
            message: `User ${user.email} upgraded to ENTERPRISE`,
            enforcement: await enforcePlanLimits(user.id),
            user
        })
    } catch (error) {
        console.error('Upgrade v2 error:', error)
        return NextResponse.json({ error: String(error) }, { status: 500 })
    }
}
