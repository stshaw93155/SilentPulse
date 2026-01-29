import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { checkUptime } from '@/lib/monitoring'

// POST /api/websites/[id]/check - Manually trigger uptime check
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        // Verify ownership
        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
        })

        if (!website) {
            return NextResponse.json({ error: 'Website not found' }, { status: 404 })
        }

        // Run uptime check
        const result = await checkUptime(website.url)

        // Save the check
        const uptimeCheck = await prisma.uptimeCheck.create({
            data: {
                websiteId: website.id,
                isUp: result.isUp,
                statusCode: result.statusCode,
                responseTime: result.responseTime,
                errorMessage: result.errorMessage,
            },
        })

        // If site went down, create incident
        const previousCheck = await prisma.uptimeCheck.findFirst({
            where: { websiteId: website.id, id: { not: uptimeCheck.id } },
            orderBy: { checkedAt: 'desc' },
        })

        if (!result.isUp && (previousCheck?.isUp ?? true)) {
            await prisma.incident.create({
                data: {
                    websiteId: website.id,
                    incidentType: 'DOWNTIME',
                    details: { errorMessage: result.errorMessage },
                },
            })
        } else if (result.isUp && previousCheck && !previousCheck.isUp) {
            // Resolve any active incident
            const activeIncident = await prisma.incident.findFirst({
                where: { websiteId: website.id, resolvedAt: null },
                orderBy: { startedAt: 'desc' },
            })

            if (activeIncident) {
                const duration = Math.floor(
                    (Date.now() - new Date(activeIncident.startedAt).getTime()) / 1000
                )
                await prisma.incident.update({
                    where: { id: activeIncident.id },
                    data: { resolvedAt: new Date(), duration },
                })
            }
        }

        return NextResponse.json({
            success: true,
            isUp: result.isUp,
            statusCode: result.statusCode,
            responseTime: result.responseTime,
            message: result.isUp ? 'Website is up!' : `Website is down: ${result.errorMessage}`,
        })
    } catch (error) {
        console.error('Manual check error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
