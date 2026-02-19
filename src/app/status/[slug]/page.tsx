import { notFound } from 'next/navigation'
import prisma from '@/lib/database'
import PublicStatusPage from '@/components/PublicStatusPage'

async function getStatusPageData(slug: string) {
    const website = await prisma.website.findFirst({
        where: {
            id: slug,
            isActive: true,
        },
        include: {
            uptimeChecks: {
                orderBy: { checkedAt: 'desc' },
                take: 90 * 24, // ~90 days of hourly data
            },
            incidents: {
                where: {
                    startedAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
                },
                orderBy: { startedAt: 'desc' },
                take: 50,
            },
        },
    })

    if (!website) return null

    // Calculate uptime for different periods
    const calculateUptime = (days: number) => {
        const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        const checks = website.uptimeChecks.filter(c => new Date(c.checkedAt) >= cutoff)
        if (checks.length === 0) return 100
        return Math.round((checks.filter(c => c.isUp).length / checks.length) * 10000) / 100
    }

    // Generate daily uptime for last 90 days
    const dailyUptime = []
    for (let i = 89; i >= 0; i--) {
        const dayStart = new Date()
        dayStart.setHours(0, 0, 0, 0)
        dayStart.setDate(dayStart.getDate() - i)
        const dayEnd = new Date(dayStart)
        dayEnd.setDate(dayEnd.getDate() + 1)

        const dayChecks = website.uptimeChecks.filter(c => {
            const checkDate = new Date(c.checkedAt)
            return checkDate >= dayStart && checkDate < dayEnd
        })

        const uptime = dayChecks.length > 0
            ? dayChecks.filter(c => c.isUp).length / dayChecks.length
            : 1

        dailyUptime.push({
            date: dayStart.toISOString().split('T')[0],
            uptime: Math.round(uptime * 100),
        })
    }

    return {
        name: website.name,
        url: website.url,
        isUp: website.uptimeChecks[0]?.isUp ?? true,
        lastCheck: website.uptimeChecks[0]?.checkedAt ?? null,
        uptime: {
            day: calculateUptime(1),
            week: calculateUptime(7),
            month: calculateUptime(30),
            quarter: calculateUptime(90),
        },
        dailyUptime,
        incidents: website.incidents.map(i => ({
            id: i.id,
            type: i.incidentType ?? 'DOWNTIME',
            startedAt: i.startedAt,
            resolvedAt: i.resolvedAt,
            duration: i.duration,
        })),
    }
}

export default async function StatusPage({
    params,
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = await params
    const data = await getStatusPageData(slug)

    if (!data) {
        notFound()
    }

    return <PublicStatusPage data={data} />
}
