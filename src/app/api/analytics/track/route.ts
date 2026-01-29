
import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { headers } from 'next/headers'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const { websiteId, url, referrer } = body

        if (!websiteId || !url) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        // Get User Agent (headers() is async in Next.js 15+)
        const headersList = await headers()
        const userAgent = headersList.get('user-agent') || 'Unknown'

        // Get IP for unique visitor hashing (Privacy friendly)
        const forwardedFor = headersList.get('x-forwarded-for')
        const ip = forwardedFor ? forwardedFor.split(',')[0] : '127.0.0.1'

        // Create a daily salt to rotate hashes (optional privacy enhancement) 
        // For simple unique visitor counting we just hash the IP + websiteId
        const ipHash = crypto
            .createHash('sha256')
            .update(`${ip}-${websiteId}-${new Date().toISOString().split('T')[0]}`) // Rotate daily -> Daily Active Users
            .digest('hex')

        // Try to guess country from headers (Vercel/Cloudflare specific)
        const country = headersList.get('x-vercel-ip-country') || headersList.get('cf-ipcountry') || null

        await prisma.pageView.create({
            data: {
                websiteId,
                url,
                referrer: referrer || null,
                userAgent,
                ipHash,
                country
            }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Tracking error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

export async function OPTIONS() {
    return new NextResponse(null, {
        status: 200,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
    })
}
