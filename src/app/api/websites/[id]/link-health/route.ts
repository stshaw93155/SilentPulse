import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'

/**
 * GET /api/websites/[id]/link-health
 * Returns real-time link health data for the Link Health Analysis component.
 * When a CrawlJob is RUNNING, returns isScanning: true + scanStartedAt so the
 * client can animate a time-based progress bar.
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

        // Also get the most recent completed job for context
        const lastCompletedJob = await prisma.crawlJob.findFirst({
            where: { websiteId: id, status: 'COMPLETED' },
            orderBy: { finishedAt: 'desc' },
            select: { pagesScanned: true, linksFound: true, finishedAt: true },
        })

        const isScanning = !!runningJob

        return NextResponse.json({
            total: website.lastScanTotal || 0,
            working: website.lastScanWorking || 0,
            broken: website.lastScanBroken || 0,
            lastUpdated: website.lastScanAt || new Date(),
            isScanning,
            // When scanning: send start time so client can compute elapsed-based progress
            scanStartedAt: runningJob?.startedAt ?? null,
            // Estimated duration hint (seconds) — used by client for progress animation
            // We use the last completed job's duration as a baseline, default 120s
            estimatedDurationSeconds: lastCompletedJob?.finishedAt && lastCompletedJob.pagesScanned
                ? null  // client will use elapsed time vs a fixed cap
                : null,
        })

    } catch (error) {
        console.error('Error fetching link health:', error)
        return NextResponse.json(
            { error: 'Failed to fetch link health data' },
            { status: 500 }
        )
    }
}
