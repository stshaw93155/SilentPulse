import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'

// GET /api/websites/[id] - Get website details
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        const website = await prisma.website.findFirst({
            where: {
                id,
                userId: session.userId,
            },
            include: {
                uptimeChecks: {
                    orderBy: { checkedAt: 'desc' },
                    take: 100,
                },
                brokenLinks: {
                    where: { isResolved: false },
                    orderBy: { discoveredAt: 'desc' },
                },
                incidents: {
                    orderBy: { startedAt: 'desc' },
                    take: 10,
                },
            },
        })

        if (!website) {
            return NextResponse.json({ error: 'Website not found' }, { status: 404 })
        }

        return NextResponse.json({ website })
    } catch (error) {
        console.error('Error fetching website:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// PUT /api/websites/[id] - Update website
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
        const { name, url, checkInterval, isActive } = await req.json()

        // Verify ownership
        const existing = await prisma.website.findFirst({
            where: { id, userId: session.userId },
        })

        if (!existing) {
            return NextResponse.json({ error: 'Website not found' }, { status: 404 })
        }

        const website = await prisma.website.update({
            where: { id },
            data: {
                name: name ?? existing.name,
                url: url ?? existing.url,
                checkInterval: checkInterval ?? existing.checkInterval,
                isActive: isActive ?? existing.isActive,
            },
        })

        // Cron jobs will automatically pick up the new interval

        return NextResponse.json({ website })
    } catch (error) {
        console.error('Error updating website:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// DELETE /api/websites/[id] - Delete website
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
        const existing = await prisma.website.findFirst({
            where: { id, userId: session.userId },
        })

        if (!existing) {
            return NextResponse.json({ error: 'Website not found' }, { status: 404 })
        }

        // Delete website (cascade handles cleanup)

        await prisma.website.delete({
            where: { id },
        })

        return NextResponse.json({ message: 'Website deleted' })
    } catch (error) {
        console.error('Error deleting website:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
