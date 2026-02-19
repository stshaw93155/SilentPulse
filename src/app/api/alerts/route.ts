import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'

export async function GET() {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { planTier: true },
        })

        const websites = await prisma.website.findMany({
            where: { userId: session.userId },
            select: { id: true, name: true },
        })

        const alertConfigs = await prisma.alertConfig.findMany({
            where: { userId: session.userId },
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({
            planTier: user?.planTier ?? 'FREE',
            alertConfigs: alertConfigs.map((a) => ({
                id: a.id,
                channel: a.channel,
                destination: a.destination,
                alertTypes: (JSON.parse(a.alertTypes || '[]') as string[]) || [],
                isEnabled: a.isEnabled,
                websiteId: a.websiteId,
                websiteName: a.websiteId
                    ? websites.find((w) => w.id === a.websiteId)?.name ?? 'Unknown'
                    : 'All Websites',
                quietStart: a.quietStart,
                quietEnd: a.quietEnd,
            })),
            websites,
        })
    } catch (error) {
        console.error('Error fetching alerts:', error)
        return NextResponse.json({ error: 'Failed to fetch alerts' }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { channel, destination, websiteId, alertTypes } = body

        if (!channel || !destination) {
            return NextResponse.json(
                { error: 'Channel and destination are required' },
                { status: 400 }
            )
        }

        const config = await prisma.alertConfig.create({
            data: {
                userId: session.userId,
                channel,
                destination,
                alertTypes: JSON.stringify(Array.isArray(alertTypes) ? alertTypes : ['critical', 'recovery']),
                websiteId: websiteId || null,
            },
        })

        return NextResponse.json({
            message: 'Alert created',
            id: config.id,
        })
    } catch (error) {
        console.error('Error creating alert:', error)
        return NextResponse.json({ error: 'Failed to create alert' }, { status: 500 })
    }
}
