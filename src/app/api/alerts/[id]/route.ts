import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'

// PUT /api/alerts/[id] - Update alert config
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
        const data = await req.json()

        // Verify ownership
        const existing = await prisma.alertConfig.findFirst({
            where: { id, userId: session.userId },
        })

        if (!existing) {
            return NextResponse.json({ error: 'Alert not found' }, { status: 404 })
        }

        const alert = await prisma.alertConfig.update({
            where: { id },
            data: {
                isEnabled: data.isEnabled ?? existing.isEnabled,
                destination: data.destination ?? existing.destination,
                alertTypes: data.alertTypes ?? existing.alertTypes,
                quietStart: data.quietStart ?? existing.quietStart,
                quietEnd: data.quietEnd ?? existing.quietEnd,
            },
        })

        return NextResponse.json({ alert })
    } catch (error) {
        console.error('Error updating alert:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// DELETE /api/alerts/[id] - Delete alert config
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

        // Verify ownership
        const existing = await prisma.alertConfig.findFirst({
            where: { id, userId: session.userId },
        })

        if (!existing) {
            return NextResponse.json({ error: 'Alert not found' }, { status: 404 })
        }

        await prisma.alertConfig.delete({ where: { id } })

        return NextResponse.json({ message: 'Alert deleted' })
    } catch (error) {
        console.error('Error deleting alert:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
