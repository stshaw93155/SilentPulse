import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'

// POST /api/websites/[id]/publish-status
// Body: { enable: boolean }
// Returns: { slug, url } if enabling, or { enabled: false } if disabling
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params
        const body = await req.json().catch(() => ({}))
        const { enable } = body as { enable?: boolean }

        // Verify ownership
        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
            select: { id: true, name: true, statusPageSlug: true },
        })
        if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        if (!enable) {
            // Disable status page
            await prisma.website.update({
                where: { id },
                data: { healthPageEnabled: false },
            })
            return NextResponse.json({ enabled: false })
        }

        // ── Generate a collision-safe slug ─────────────────────────────
        // Reuse existing slug if already has one, otherwise generate from name
        let slug = website.statusPageSlug

        if (!slug) {
            const base = website.name
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '')
                .slice(0, 40) || 'site'

            // Check for collisions and add numeric suffix if needed
            let candidate = base
            let attempt = 1
            while (true) {
                const existing = await prisma.website.findFirst({
                    where: {
                        statusPageSlug: candidate,
                        id: { not: id },
                    },
                    select: { id: true },
                })
                if (!existing) { slug = candidate; break }
                attempt++
                candidate = `${base}-${attempt}`
            }
        }

        await prisma.website.update({
            where: { id },
            data: {
                statusPageSlug: slug,
                healthPageEnabled: true,
            },
        })

        const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://veltraps.com'
        return NextResponse.json({
            enabled: true,
            slug,
            url: `${appUrl}/status/${slug}`,
        })
    } catch (err) {
        console.error('[PUBLISH STATUS]', err)
        return NextResponse.json({ error: 'Server error' }, { status: 500 })
    }
}
