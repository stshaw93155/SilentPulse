import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { checkUptime } from '@/lib/monitoring'

// POST /api/websites/[id]/check-now - Trigger immediate uptime check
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

        // Perform uptime check
        const result = await checkUptime(website.url)

        // Save check result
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
        if (!result.isUp) {
            const lastCheck = await prisma.uptimeCheck.findFirst({
                where: { websiteId: website.id, id: { not: uptimeCheck.id } },
                orderBy: { checkedAt: 'desc' },
            })

            if (lastCheck?.isUp) {
                await prisma.incident.create({
                    data: {
                        websiteId: website.id,
                        incidentType: 'DOWNTIME',
                        details: { errorMessage: result.errorMessage },
                    },
                })
            }
        } else {
            // If site came back up, resolve incident
            const activeIncident = await prisma.incident.findFirst({
                where: { websiteId: website.id, resolvedAt: null },
                orderBy: { startedAt: 'desc' },
            })

            if (activeIncident) {
                const duration = Math.floor((Date.now() - new Date(activeIncident.startedAt).getTime()) / 1000)
                await prisma.incident.update({
                    where: { id: activeIncident.id },
                    data: { resolvedAt: new Date(), duration },
                })
            }
        }

        return NextResponse.json({
            check: uptimeCheck,
            isUp: result.isUp,
            responseTime: result.responseTime,
        })
    } catch (error) {
        console.error('Error checking website:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
