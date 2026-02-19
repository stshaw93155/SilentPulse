import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'

// PUT /api/user/profile - Update user profile
export async function PUT(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { name, email } = await req.json()

        // Check if email is already taken
        if (email) {
            const existing = await prisma.user.findFirst({
                where: { email, id: { not: session.userId } },
            })
            if (existing) {
                return NextResponse.json({ error: 'Email already in use' }, { status: 400 })
            }
        }

        const user = await prisma.user.update({
            where: { id: session.userId },
            data: {
                name: name || null,
                email: email || undefined,
            },
        })

        return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } })
    } catch (error) {
        console.error('Error updating profile:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
