import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'

// POST /api/broken-links/[id]/resolve - Mark link as resolved
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        // Verify ownership through website
        const link = await prisma.brokenLink.findFirst({
            where: { id },
            include: { website: { select: { userId: true } } },
        })

        if (!link || link.website.userId !== session.userId) {
            return NextResponse.json({ error: 'Link not found' }, { status: 404 })
        }

        await prisma.brokenLink.update({
            where: { id },
            data: { isResolved: true, resolvedAt: new Date() },
        })

        return NextResponse.json({ message: 'Link marked as resolved' })
    } catch (error) {
        console.error('Error resolving link:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
