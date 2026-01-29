
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const email = 'test@brokfinder.com'
    console.log(`Making ${email} an admin...`)

    try {
        const user = await prisma.user.update({
            where: { email },
            data: { isAdmin: true },
        })
        console.log(`Successfully made ${user.name} (${user.email}) an admin!`)
    } catch (e) {
        console.error('Error updating user:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
