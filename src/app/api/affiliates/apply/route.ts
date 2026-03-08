import { NextResponse } from 'next/server'
import prisma from '@/lib/database'

export async function POST(req: Request) {
    try {
        const { name, email, website, promotion } = await req.json()
        if (!name || !email || !email.includes('@')) {
            return NextResponse.json({ error: 'Name and valid email are required.' }, { status: 400 })
        }

        await prisma.$executeRawUnsafe(
            `INSERT INTO "AffiliateApplication" (id, name, email, website, promotion, status, "appliedAt")
             VALUES (gen_random_uuid(), $1, $2, $3, $4, 'PENDING', NOW())
             ON CONFLICT (email) DO NOTHING`,
            name,
            email,
            website || null,
            promotion || 'Other'
        )

        return NextResponse.json({ success: true })
    } catch (err) {
        console.error('Affiliate apply error:', err)
        return NextResponse.json({ error: 'Failed to submit application.' }, { status: 500 })
    }
}
