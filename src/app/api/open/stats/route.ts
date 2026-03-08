import { NextResponse } from 'next/server'
import prisma from '@/lib/database'

export async function GET() {
    try {
        const [users, paying, sitesCount, checksToday] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { planTier: { not: 'FREE' } } }),
            prisma.website.count(),
            prisma.uptimeCheck.count({
                where: {
                    checkedAt: {
                        gte: new Date(new Date().setHours(0, 0, 0, 0)),
                    },
                },
            }),
        ])
        return NextResponse.json({ users, paying, sitesCount, checksToday })
    } catch {
        return NextResponse.json({ users: 0, paying: 0, sitesCount: 0, checksToday: 0 })
    }
}
