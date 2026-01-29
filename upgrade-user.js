
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const email = 'stshaw112@gmail.com'
    console.log(`Upgrading ${email} to ENTERPRISE...`)

    try {
        const user = await prisma.user.upsert({
            where: { email },
            update: {
                planTier: 'ENTERPRISE',
                isAdmin: true,
                emailVerified: true
            },
            create: {
                email,
                name: 'Enterprise User',
                passwordHash: '$2a$10$X7...', // Dummy hash, they should reset or use login
                planTier: 'ENTERPRISE',
                isAdmin: true,
                emailVerified: true,
            }
        })
        console.log(`Success! User ${user.email} is now on ${user.planTier} plan.`)
    } catch (e) {
        console.error('Error:', e)
        process.exit(1)
    } finally {
        await prisma.$disconnect()
    }
}

main()
