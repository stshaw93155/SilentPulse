import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'

/**
 * GET /api/websites/[id]/link-health
 * Returns real-time link health data for the Link Health Analysis component.
 * When a CrawlJob is RUNNING, returns isScanning: true + scanStartedAt so the
 * client can animate a time-based progress bar.
 * Also returns live cached link counts so the UI updates in real-time.
 */
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session?.userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        // Verify ownership
        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
            select: {
                url: true,
                lastScanTotal: true,
                lastScanWorking: true,
                lastScanBroken: true,
                lastScanAt: true,
            },
        })

        if (!website) {
            return NextResponse.json({ error: 'Website not found' }, { status: 404 })
        }

        // Check for an active (RUNNING) crawl job
        const runningJob = await prisma.crawlJob.findFirst({
            where: { websiteId: id, status: 'RUNNING' },
            orderBy: { startedAt: 'desc' },
            select: { startedAt: true, pagesScanned: true },
        })

        const isScanning = !!runningJob

        // Get real-time cached link counts for live progress during scans
        const cachedLinkCounts = await prisma.cachedLink.groupBy({
            by: ['isWorking'],
            where: { websiteId: id },
            _count: true,
        })

        const cachedTotal = cachedLinkCounts.reduce((sum, g) => sum + g._count, 0)
        const cachedWorking = cachedLinkCounts.find(g => g.isWorking)?._count || 0
        const cachedBroken = cachedLinkCounts.find(g => !g.isWorking)?._count || 0

        // Use cached link counts if available (more up-to-date), otherwise fall back to website fields
        const total = cachedTotal > 0 ? cachedTotal : (website.lastScanTotal || 0)
        const working = cachedTotal > 0 ? cachedWorking : (website.lastScanWorking || 0)
        const broken = cachedTotal > 0 ? cachedBroken : (website.lastScanBroken || 0)

        return NextResponse.json({
            total,
            working,
            broken,
            lastUpdated: website.lastScanAt || new Date(),
            isScanning,
            scanStartedAt: runningJob?.startedAt ?? null,
        })

    } catch (error) {
        console.error('Error fetching link health:', error)
        return NextResponse.json(
            { error: 'Failed to fetch link health data' },
            { status: 500 }
        )
    }
}
