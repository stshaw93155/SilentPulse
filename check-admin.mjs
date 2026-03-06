import { PrismaClient } from '@prisma/client'
const p = new PrismaClient()
const admins = await p.user.findMany({ where: { isAdmin: true }, select: { email: true, name: true, createdAt: true } })
if (admins.length === 0) {
    console.log('⚠️  No admin accounts found! Run make-admin.ts to set one.')
} else {
    console.log('✅ Admin accounts:')
    admins.forEach(u => console.log(`   📧 ${u.email}  |  Name: ${u.name || '(none)'}  |  Joined: ${u.createdAt.toDateString()}`))
}
await p.$disconnect()
