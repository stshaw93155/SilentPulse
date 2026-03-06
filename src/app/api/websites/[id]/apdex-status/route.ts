import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'

const T_MS = 500

/**
 * GET /api/websites/[id]/apdex-status
 * Computes Apdex from last 24h of uptime checks (not just the last hour).
 * Falls back to saved apdexScore record if recent checks are insufficient.
 */
export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params
        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
            select: { id: true },
        })
        if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        // Try DB record first (fresh within 30 min)
        const existing = await prisma.apdexScore.findFirst({
            where: { websiteId: id },
            orderBy: { periodStart: 'desc' },
        })
        if (existing && (Date.now() - new Date(existing.periodStart).getTime()) < 30 * 60 * 1000) {
            return NextResponse.json(existing)
        }

        // Compute from last 24h of uptime checks for a richer score
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
        const checks = await prisma.uptimeCheck.findMany({
            where: { websiteId: id, checkedAt: { gte: since } },
            select: { responseTime: true, isUp: true },
        })

        if (checks.length === 0) {
            // No check data at all
            return NextResponse.json({ noData: true, message: 'No uptime check data yet — checks available after first monitoring run' })
        }

        let satisfied = 0, tolerating = 0, frustrated = 0
        for (const c of checks) {
            const rt = c.responseTime ?? 0
            if (rt <= T_MS) satisfied++
            else if (rt <= T_MS * 4) tolerating++
            else frustrated++
        }
        const total = checks.length
        const score = parseFloat(((satisfied + tolerating / 2) / total).toFixed(4))
        const periodStart = since

        // Upsert so subsequent refreshes update the record
        const record = await prisma.apdexScore.upsert({
            where: { websiteId_periodStart: { websiteId: id, periodStart } },
            create: { websiteId: id, score, satisfied, tolerating, frustrated, total, periodStart },
            update: { score, satisfied, tolerating, frustrated, total },
        })

        return NextResponse.json(record)
    } catch (err) {
        console.error('[APDEX-STATUS]', err)
        return NextResponse.json({ error: 'Check failed' }, { status: 500 })
    }
}
