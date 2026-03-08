import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    // Check if user exists
    let user = await prisma.user.findUnique({
        where: { email: 'stshaw112@gmail.com' },
        select: { id: true, email: true, name: true, isAdmin: true, role: true, planTier: true, passwordHash: true }
    })

    if (user) {
        console.log('User found:', JSON.stringify({ id: user.id, email: user.email, name: user.name, isAdmin: user.isAdmin, role: user.role, planTier: user.planTier, hasHash: !!user.passwordHash }))

        // Update to admin and reset password
        const hash = await bcrypt.hash('Disha@2008', 12)
        await prisma.user.update({
            where: { email: 'stshaw112@gmail.com' },
            data: { isAdmin: true, passwordHash: hash, role: 'FOUNDER' }
        })
        console.log('Updated: isAdmin=true, role=FOUNDER, password reset to Disha@2008')
    } else {
        console.log('User NOT found in DB. Creating admin account...')
        const hash = await bcrypt.hash('Disha@2008', 12)
        user = await prisma.user.create({
            data: {
                email: 'stshaw112@gmail.com',
                name: 'Founder',
                passwordHash: hash,
                isAdmin: true,
                role: 'FOUNDER',
                planTier: 'ENTERPRISE',
                emailVerified: true,
            }
        })
        console.log('Created admin user:', user.id)
    }

    await prisma.$disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
