import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { promises as dnsPromises } from 'dns'

/**
 * GET /api/websites/[id]/dns-status
 * Returns latest DNS check from DB, or runs a live check if none exists / stale.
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
            select: { id: true, url: true },
        })
        if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        // Fresh within 6h
        const existing = await prisma.dnsCheck.findFirst({
            where: { websiteId: id },
            orderBy: { checkedAt: 'desc' },
        })
        if (existing && (Date.now() - new Date(existing.checkedAt).getTime()) < 6 * 60 * 60 * 1000) {
            return NextResponse.json(existing)
        }

        // Live check
        const hostname = new URL(website.url.startsWith('http') ? website.url : `https://${website.url}`).hostname
        const t0 = Date.now()
        let ips: string[] = []
        let error: string | null = null

        try {
            ips = await dnsPromises.resolve4(hostname)
        } catch (e: any) {
            error = e.message || 'DNS lookup failed'
        }
        const resolveTimeMs = Date.now() - t0

        // First check: store as baseline. Subsequent: compare.
        const previousBest = await prisma.dnsCheck.findFirst({
            where: { websiteId: id, isMatch: true },
            orderBy: { checkedAt: 'desc' },
        })
        const expectedIps = previousBest?.resolvedIps || JSON.stringify(ips)
        const expectedArr: string[] = JSON.parse(expectedIps)
        const isMatch = ips.length > 0 && JSON.stringify([...ips].sort()) === JSON.stringify([...expectedArr].sort())

        const record = await prisma.dnsCheck.create({
            data: {
                websiteId: id,
                resolvedIps: JSON.stringify(ips),
                expectedIps: expectedIps,
                isMatch: error ? false : isMatch,
                resolveTimeMs,
                errorMessage: error,
                checkedAt: new Date(),
            },
        })
        return NextResponse.json(record)
    } catch (err) {
        console.error('[DNS-STATUS]', err)
        return NextResponse.json({ error: 'Check failed' }, { status: 500 })
    }
}
