import { NextResponse } from 'next/server'
import prisma from '@/lib/database'

export async function GET() {
    try {
        const result = await prisma.$queryRawUnsafe<[{ count: bigint }]>(
            `SELECT COUNT(*) as count FROM "WaitlistEntry"`
        )
        const count = Number(result[0]?.count ?? 0)
        return NextResponse.json({ count })
    } catch {
        return NextResponse.json({ count: 0 })
    }
}

export async function POST(req: Request) {
    try {
        const { email, name } = await req.json()
        if (!email || !email.includes('@')) {
            return NextResponse.json({ error: 'Invalid email' }, { status: 400 })
        }

        // Use raw SQL so this works even before prisma generate runs
        await prisma.$executeRawUnsafe(
            `INSERT INTO "WaitlistEntry" (id, email, name, "joinedAt")
             VALUES (gen_random_uuid(), $1, $2, NOW())
             ON CONFLICT (email) DO NOTHING`,
            email,
            name || null
        )

        const result = await prisma.$queryRawUnsafe<[{ count: bigint }]>(
            `SELECT COUNT(*) as count FROM "WaitlistEntry"`
        )
        const count = Number(result[0]?.count ?? 0)
        return NextResponse.json({ success: true, count })
    } catch (err) {
        console.error('Waitlist error:', err)
        return NextResponse.json({ error: 'Failed to join waitlist' }, { status: 500 })
    }
}
