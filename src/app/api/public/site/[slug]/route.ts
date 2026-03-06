import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { checkRateLimit } from '@/lib/rate-limiter'

// Simple in-memory cache (5 min TTL)
const cache = new Map<string, { data: unknown; expiresAt: number }>()

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const { slug } = await params

    // Rate limit by IP
    const ip = _req.headers.get('x-forwarded-for') ?? 'unknown'
    const rl = checkRateLimit(`public-health:${ip}`, 60, 60 * 1000)
    if (!rl.allowed) {
        return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    // Check cache
    const cached = cache.get(slug)
    if (cached && cached.expiresAt > Date.now()) {
        return NextResponse.json(cached.data, {
            headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' },
        })
    }

    // Use findFirst with any type assertion to handle potential stale generated client
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any

    const website = await db.website.findFirst({
        where: {
            OR: [{ publicSlug: slug }, { statusPageSlug: slug }],
            healthPageEnabled: true,
        },
        include: {
            uptimeChecks: {
                orderBy: { checkedAt: 'desc' },
                take: 60,
            },
            sslChecks: {
                orderBy: { checkedAt: 'desc' },
                take: 1,
            },
            dnsChecks: {
                orderBy: { checkedAt: 'desc' },
                take: 1,
            },
        },
    })

    if (!website) {
        return NextResponse.json({ error: 'Health page not found' }, { status: 404 })
    }

    const uptimeChecks = (website.uptimeChecks ?? []) as Array<{ isUp: boolean; responseTime: number; checkedAt: Date }>
    const sslChecks = (website.sslChecks ?? []) as Array<{ isValid: boolean; daysRemaining: number | null; issuer: string | null; validTo: Date | null; errorMessage: string | null }>
    const dnsChecks = (website.dnsChecks ?? []) as Array<{ isMatch: boolean; resolvedIps: string; errorMessage: string | null; checkedAt: Date }>

    // Compute 30-day uptime
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const recentChecks30d = uptimeChecks.filter((c) => new Date(c.checkedAt) >= thirtyDaysAgo)
    const uptime30d = recentChecks30d.length > 0
        ? (recentChecks30d.filter(c => c.isUp).length / recentChecks30d.length) * 100
        : 100

    // Average response time
    const validChecks = uptimeChecks.filter(c => c.isUp && c.responseTime)
    const avgResponseTime = validChecks.length
        ? Math.round(validChecks.reduce((s, c) => s + (c.responseTime ?? 0), 0) / validChecks.length)
        : null

    // APDEX T=500ms
    const T = 500
    let satisfied = 0, tolerated = 0
    for (const c of uptimeChecks.filter(c => c.isUp)) {
        if ((c.responseTime ?? 0) <= T) satisfied++
        else if ((c.responseTime ?? 0) <= T * 4) tolerated++
    }
    const apdex = uptimeChecks.length
        ? Math.round(((satisfied + tolerated / 2) / Math.max(1, uptimeChecks.length)) * 100) / 100
        : null

    // Latest bars for sparkline (30 checks)
    const sparkline = uptimeChecks.slice(0, 30).reverse().map(c => c.isUp)

    const data = {
        site: {
            name: website.name as string,
            url: website.url as string,
            isUp: website.isUp as boolean,
            lastCheck: website.lastCheck as Date | null,
            responseTime: website.responseTime as number | null,
        },
        uptime: {
            uptime30d: Math.round(uptime30d * 100) / 100,
            uptime24h: Math.round((website.uptime24h as number ?? 100) * 100) / 100,
            avgResponseTime,
            sparkline,
        },
        apdex,
        ssl: sslChecks[0] ?? null,
        dns: dnsChecks[0] ?? null,
        incidents: [],
        regions: {},
        generatedAt: new Date().toISOString(),
    }

    // Cache for 5 minutes
    cache.set(slug, { data, expiresAt: Date.now() + 5 * 60 * 1000 })

    return NextResponse.json(data, {
        headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' },
    })
}
