import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { checkSsl } from '@/lib/monitoring/ssl-check'
import { promises as dns } from 'dns'

/**
 * GET /api/websites/[id]/ssl-status
 * Returns latest SSL check from DB, or runs a live check if none exists.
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
            select: { id: true, url: true, name: true },
        })
        if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        // Try DB first
        const existing = await prisma.sslCheck.findFirst({
            where: { websiteId: id },
            orderBy: { checkedAt: 'desc' },
        })

        // If fresh within 6 hours, return cached
        if (existing && (Date.now() - new Date(existing.checkedAt).getTime()) < 6 * 60 * 60 * 1000) {
            return NextResponse.json(existing)
        }

        // Live check
        if (!website.url.startsWith('https')) {
            const record = await prisma.sslCheck.create({
                data: {
                    websiteId: id,
                    isValid: false,
                    errorMessage: 'Not an HTTPS site',
                    checkedAt: new Date(),
                },
            })
            return NextResponse.json(record)
        }

        const hostname = new URL(website.url).hostname
        const result = await checkSsl(hostname)

        const record = await prisma.sslCheck.create({
            data: {
                websiteId: id,
                isValid: result.isValid,
                daysRemaining: result.daysRemaining,
                issuer: result.issuer,
                validFrom: result.validFrom,
                validTo: result.validTo,
                errorMessage: result.errorMessage,
                checkedAt: new Date(),
            },
        })
        return NextResponse.json(record)
    } catch (err) {
        console.error('[SSL-STATUS]', err)
        return NextResponse.json({ error: 'Check failed' }, { status: 500 })
    }
}
