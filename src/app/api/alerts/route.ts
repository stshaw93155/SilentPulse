import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'

// GET /api/alerts - List user's alert configs
export async function GET() {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const alerts = await prisma.alertConfig.findMany({
            where: { userId: session.userId },
            include: { website: { select: { id: true, name: true } } },
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({ alerts })
    } catch (error) {
        console.error('Error fetching alerts:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// POST /api/alerts - Create new alert config
export async function POST(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { channel, destination, websiteId, alertTypes } = await req.json()

        if (!channel || !destination) {
            return NextResponse.json(
                { error: 'Channel and destination are required' },
                { status: 400 }
            )
        }

        // Validate channel based on plan
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
        })

        const channelsByPlan: Record<string, string[]> = {
            FREE: ['EMAIL'],
            STARTER: ['EMAIL', 'SLACK'],
            PRO: ['EMAIL', 'SLACK', 'DISCORD', 'SMS', 'WEBHOOK'],
            AGENCY: ['EMAIL', 'SLACK', 'DISCORD', 'SMS', 'WEBHOOK'],
        }

        const allowedChannels = channelsByPlan[user?.planTier || 'FREE'] || ['EMAIL']
        if (!allowedChannels.includes(channel)) {
            return NextResponse.json(
                { error: `${channel} is not available on your plan` },
                { status: 403 }
            )
        }

        const alert = await prisma.alertConfig.create({
            data: {
                userId: session.userId,
                websiteId: websiteId || null,
                channel,
                destination,
                alertTypes: alertTypes || ['critical', 'recovery'],
            },
        })

        return NextResponse.json({ alert }, { status: 201 })
    } catch (error) {
        console.error('Error creating alert:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
