import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'

export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const body = await req.json()

        const config = await prisma.alertConfig.findFirst({
            where: { id, userId: session.userId },
        })

        if (!config) {
            return NextResponse.json({ error: 'Alert not found' }, { status: 404 })
        }

        await prisma.alertConfig.update({
            where: { id },
            data: {
                ...(typeof body.isEnabled === 'boolean' && { isEnabled: body.isEnabled }),
            },
        })

        return NextResponse.json({ message: 'Alert updated' })
    } catch (error) {
        console.error('Error updating alert:', error)
        return NextResponse.json({ error: 'Failed to update alert' }, { status: 500 })
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        const config = await prisma.alertConfig.findFirst({
            where: { id, userId: session.userId },
        })

        if (!config) {
            return NextResponse.json({ error: 'Alert not found' }, { status: 404 })
        }

        await prisma.alertConfig.delete({
            where: { id },
        })

        return NextResponse.json({ message: 'Alert deleted' })
    } catch (error) {
        console.error('Error deleting alert:', error)
        return NextResponse.json({ error: 'Failed to delete alert' }, { status: 500 })
    }
}
