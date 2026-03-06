import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id: websiteId } = await params

        // Verify ownership
        const website = await prisma.website.findFirst({
            where: { id: websiteId, userId: session.userId },
            select: { id: true },
        })
        if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        const { searchParams } = new URL(req.url)
        const filter = searchParams.get('filter') || 'all'    // all | broken | working
        const type = searchParams.get('type') || 'all'    // all | internal | external
        const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1)
        const PAGE_SIZE = 50

        // Build where clause
        const where: Record<string, unknown> = { websiteId }
        if (filter === 'broken') where.isWorking = false
        if (filter === 'working') where.isWorking = true
        if (type === 'internal') where.linkType = 'INTERNAL'
        if (type === 'external') where.linkType = 'EXTERNAL'

        const [total, links, workingCount, brokenCount, unverifiedCount, internalCount, externalCount] =
            await Promise.all([
                prisma.cachedLink.count({ where }),
                prisma.cachedLink.findMany({
                    where,
                    orderBy: [{ isWorking: 'asc' }, { discoveredAt: 'desc' }],
                    skip: (page - 1) * PAGE_SIZE,
                    take: PAGE_SIZE,
                    select: {
                        id: true,
                        url: true,
                        sourceUrl: true,
                        linkText: true,
                        linkType: true,
                        isWorking: true,
                        statusCode: true,
                        errorType: true,
                        lastCheckedAt: true,
                        discoveredAt: true,
                    },
                }),
                // Working = isWorking:true AND NOT an unverified link
                prisma.cachedLink.count({ where: { websiteId, isWorking: true, NOT: { errorType: 'unverified' } } }),
                // Broken = confirmed broken only (not unverified)
                prisma.cachedLink.count({ where: { websiteId, isWorking: false } }),
                // Unverified = bot-blocked, rate-limited (stored as isWorking:true with errorType=unverified)
                prisma.cachedLink.count({ where: { websiteId, errorType: 'unverified' } }),
                prisma.cachedLink.count({ where: { websiteId, linkType: 'INTERNAL' } }),
                prisma.cachedLink.count({ where: { websiteId, linkType: 'EXTERNAL' } }),
            ])

        return NextResponse.json({
            summary: {
                total: workingCount + brokenCount + unverifiedCount,
                working: workingCount,
                broken: brokenCount,
                unverified: unverifiedCount,
                internal: internalCount,
                external: externalCount,
            },
            links,
            page,
            totalPages: Math.ceil(total / PAGE_SIZE),
            total,
        })

    } catch (error) {
        console.error('Error fetching links:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
