import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

async function main() {
    const prisma = new PrismaClient()

    const passwordHash = await bcrypt.hash('Reset@123', 12)

    const user = await prisma.user.upsert({
        where: { email: 'stshaw112@gmail.com' },
        update: {
            passwordHash,
            emailVerified: true,
            planTier: 'SOLO',
        },
        create: {
            email: 'stshaw112@gmail.com',
            name: 'Aarya',
            passwordHash,
            planTier: 'SOLO',
            emailVerified: true,
        },
    })

    console.log('✅ Account restored:')
    console.log('   Email:    stshaw112@gmail.com')
    console.log('   Password: Reset@123')
    console.log('   Plan:     SOLO')
    console.log('   User ID:', user.id)

    await prisma.$disconnect()
}

main().catch(e => {
    console.error('❌ Error:', e)
    process.exit(1)
})
