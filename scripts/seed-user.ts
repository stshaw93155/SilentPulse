import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'

async function main() {
    console.log('Connecting to database...')

    const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
    const prisma = new PrismaClient({ adapter })

    // Create test user
    const passwordHash = await bcrypt.hash('Test@123', 12)

    const user = await prisma.user.upsert({
        where: { email: 'test@brokfinder.com' },
        update: {},
        create: {
            email: 'test@brokfinder.com',
            name: 'Test User',
            passwordHash: passwordHash,
            planTier: 'FREE',
            emailVerified: true,
        },
    })

    console.log('✅ Test user created:')
    console.log('   Email: test@brokfinder.com')
    console.log('   Password: Test@123')
    console.log('   User ID:', user.id)

    await prisma.$disconnect()
}

main().catch(e => {
    console.error('❌ Error:', e)
    process.exit(1)
})
