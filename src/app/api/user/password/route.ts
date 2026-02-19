import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession, hashPassword, verifyPassword } from '@/lib/auth'

// PUT /api/user/password - Change password
export async function PUT(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { currentPassword, newPassword } = await req.json()

        if (!currentPassword || !newPassword) {
            return NextResponse.json({ error: 'Both passwords are required' }, { status: 400 })
        }

        if (newPassword.length < 8) {
            return NextResponse.json({ error: 'New password must be at least 8 characters' }, { status: 400 })
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId },
        })

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        if (!user.passwordHash) {
            return NextResponse.json({ error: 'Account uses alternate sign-in method; password cannot be changed here' }, { status: 400 })
        }

        const isValid = await verifyPassword(currentPassword, user.passwordHash)
        if (!isValid) {
            return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 })
        }

        const newHash = await hashPassword(newPassword)
        await prisma.user.update({
            where: { id: session.userId },
            data: { passwordHash: newHash },
        })

        return NextResponse.json({ message: 'Password changed successfully' })
    } catch (error) {
        console.error('Error changing password:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
