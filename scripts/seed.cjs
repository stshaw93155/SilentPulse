require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
    const prisma = new PrismaClient({
        datasourceUrl: process.env.DATABASE_URL,
    });

    console.log('Connecting to database...');

    // Create test user
    const passwordHash = await bcrypt.hash('Test@123', 12);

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
    });

    console.log('✅ Test user created:');
    console.log('   Email: test@brokfinder.com');
    console.log('   Password: Test@123');
    console.log('   User ID:', user.id);

    await prisma.$disconnect();
}

main().catch(e => {
    console.error('❌ Error:', e);
    process.exit(1);
});
