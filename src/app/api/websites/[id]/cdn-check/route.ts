import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { runCdnCheck, getRegionalHealth, PLAN_CDN_REGIONS } from '@/lib/monitoring/cdn-check'
import type { PlanTier } from '@/lib/payment/plans'

// ─── Cooldown map (in-memory, resets on server restart) ──
const lastCheckMap = new Map<string, number>()
const COOLDOWN_MS = 55 * 1000 // 55s — just under the 60s client auto-check

// GET /api/websites/[id]/cdn-check — fetch latest regional health from DB
export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params

        // Verify ownership
        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
            include: { user: { select: { planTier: true } } },
        })
        if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        const regions = await getRegionalHealth(id)
        const planTier = (website.user.planTier || 'FREE') as PlanTier
        const allowedRegions = PLAN_CDN_REGIONS[planTier] ?? 0

        return NextResponse.json({
            regions,
            allowedRegions,
            planTier,
            lastCooldownMs: lastCheckMap.has(id)
                ? Math.max(0, COOLDOWN_MS - (Date.now() - (lastCheckMap.get(id) ?? 0)))
                : 0,
        })
    } catch (err) {
        console.error('[CDN-CHECK GET]', err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// POST /api/websites/[id]/cdn-check — trigger on-demand CDN check
export async function POST(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params

        // Verify ownership and get plan
        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
            include: { user: { select: { planTier: true } } },
        })
        if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        const planTier = (website.user.planTier || 'FREE') as PlanTier
        const allowedRegions = PLAN_CDN_REGIONS[planTier] ?? 0

        if (allowedRegions === 0) {
            return NextResponse.json(
                { error: 'CDN monitoring requires SOLO plan or higher. Upgrade at /pricing' },
                { status: 403 }
            )
        }

        // Enforce 10-minute cooldown
        const last = lastCheckMap.get(id)
        if (last && Date.now() - last < COOLDOWN_MS) {
            const remaining = Math.ceil((COOLDOWN_MS - (Date.now() - last)) / 1000)
            return NextResponse.json(
                { error: `Please wait ${remaining}s before running another CDN check` },
                { status: 429 }
            )
        }

        lastCheckMap.set(id, Date.now())

        // Run the check
        const result = await runCdnCheck(website.url, id, planTier)

        // Fetch fresh db records to return to client
        const regions = await getRegionalHealth(id)

        return NextResponse.json({
            success: true,
            regions,
            liveRegions: Object.fromEntries(
                result.regions.map(r => [r.regionId, { responseTime: r.responseTime, ttfb: r.ttfb ?? 0, isUp: r.isUp }])
            ),
            regionsUp: result.regionsUp,
            regionsDown: result.regionsDown,
            avgResponseTime: result.avgResponseTime,
            regionsChecked: result.regionsChecked,
        })
    } catch (err) {
        console.error('[CDN-CHECK POST]', err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
