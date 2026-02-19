import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const { websiteId, url, referrer, userAgent } = body

        if (!websiteId || !url) {
            return NextResponse.json(
                { error: 'websiteId and url are required' },
                { status: 400 }
            )
        }

        // Get visitor IP (hash it for privacy)
        const ip = req.headers.get('x-forwarded-for') ||
            req.headers.get('x-real-ip') ||
            'unknown'

        // Hash IP for privacy compliance
        const ipHash = crypto.createHash('sha256').update(ip).digest('hex')

        // Create page view record
        await prisma.pageView.create({
            data: {
                websiteId,
                url,
                referrer: referrer || null,
                userAgent: userAgent || null,
                ipHash,
            }
        })

        return NextResponse.json({ success: true })

    } catch (error) {
        console.error('Analytics tracking error:', error)
        return NextResponse.json(
            { error: 'Failed to track page view' },
            { status: 500 }
        )
    }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
    return new NextResponse(null, {
        status: 200,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
        },
    })
}
