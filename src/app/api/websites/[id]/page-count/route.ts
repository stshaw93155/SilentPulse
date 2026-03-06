import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { countPages } from '@/lib/monitoring/page-counter'

export async function GET(
    _req: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const website = await prisma.website.findFirst({
        where: { id: params.id, userId: session.userId },
        select: { id: true, url: true, lastDeepScanAt: true },
    })
    if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Only use the value set by our own page-counter (raw query until prisma generate)
    const rows = await prisma.$queryRaw<Array<{ totalPages: number }>>`
        SELECT "totalPages" FROM "Website" WHERE id = ${params.id} LIMIT 1
    `
    const totalPages = rows[0]?.totalPages ?? 0

    return NextResponse.json({
        websiteId: params.id,
        websiteUrl: website.url,           // pass URL to card so user can verify
        totalPages,
        lastScannedAt: website.lastDeepScanAt,
    })
}

export async function POST(
    _req: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const website = await prisma.website.findFirst({
        where: { id: params.id, userId: session.userId },
        select: { id: true, url: true },
    })
    if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const result = await countPages(website.id, website.url)

    return NextResponse.json({
        success: true,
        totalPages: result.totalPages,
        pagesDiscovered: result.pages,
        scanDurationMs: result.durationMs,
        source: result.source,
        websiteUrl: website.url,
        message: `Found ${result.totalPages} pages on ${website.url}`,
    })
}
