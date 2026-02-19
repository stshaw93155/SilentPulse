import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { formatDistanceToNow } from 'date-fns'

export async function GET(request: NextRequest) {
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Fetch recent incidents for user's websites
        const incidents = await prisma.incident.findMany({
            where: {
                website: {
                    userId: session.userId
                },
                startedAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
                }
            },
            include: {
                website: {
                    select: {
                        name: true,
                        url: true
                    }
                }
            },
            orderBy: {
                startedAt: 'desc'
            },
            take: 10
        })

        // Fetch recent broken links
        const brokenLinks = await prisma.brokenLink.findMany({
            where: {
                website: {
                    userId: session.userId
                },
                discoveredAt: {
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
                }
            },
            include: {
                website: {
                    select: {
                        name: true,
                        url: true,
                        id: true
                    }
                }
            },
            orderBy: {
                discoveredAt: 'desc'
            },
            take: 50
        })

        // Transform incidents into notifications
        const incidentNotifications = incidents.map(incident => {
            const isResolved = incident.resolvedAt !== null

            return {
                id: `incident-${incident.id}`,
                type: isResolved ? 'success' : 'down',
                title: isResolved ? 'Website Recovered' : 'Website Down',
                message: isResolved
                    ? `${incident.website.name} is back online`
                    : `${incident.website.name} is currently unreachable`,
                time: formatDistanceToNow(incident.startedAt, { addSuffix: true }),
                read: false, // You could add a read status to the database later
                timestamp: incident.startedAt
            }
        })

        // Group broken links by website
        const brokenLinksByWebsite = brokenLinks.reduce((acc: Record<string, any>, link) => {
            const websiteId = link.websiteId
            if (!acc[websiteId]) {
                acc[websiteId] = {
                    website: link.website,
                    count: 0,
                    lastFound: link.discoveredAt
                }
            }
            acc[websiteId].count++
            return acc
        }, {})

        // Transform broken links into notifications
        const brokenLinkNotifications = Object.values(brokenLinksByWebsite)
            .map((data: any) => ({
                id: `broken-links-${data.website.id}`,
                type: 'warning',
                title: 'Broken Links Found',
                message: `${data.count} broken link${data.count > 1 ? 's' : ''} detected on ${data.website.name}`,
                time: formatDistanceToNow(data.lastFound, { addSuffix: true }),
                read: false,
                timestamp: data.lastFound
            }))
            .slice(0, 5)

        // Combine and sort all notifications by timestamp
        const allNotifications = [...incidentNotifications, ...brokenLinkNotifications]
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, 10)

        return NextResponse.json({
            notifications: allNotifications,
            unreadCount: allNotifications.filter(n => !n.read).length
        })
    } catch (error) {
        console.error('Error fetching notifications:', error)
        return NextResponse.json(
            { error: 'Failed to fetch notifications' },
            { status: 500 }
        )
    }
}
