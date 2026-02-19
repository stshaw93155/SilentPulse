import { NextResponse } from 'next/server'
import prisma from '@/lib/database'

export async function POST(req: Request) {
    try {
        const { email } = await req.json()

        if (!email || !email.includes('@')) {
            return NextResponse.json({ error: 'Valid email required' }, { status: 400 })
        }

        // Check if user already exists — if so, just enable marketing emails
        const existingUser = await prisma.user.findUnique({ where: { email } })

        if (existingUser) {
            await prisma.user.update({
                where: { email },
                data: { marketingEmailsEnabled: true },
            })
            return NextResponse.json({ success: true, message: 'You\'re already subscribed!' })
        }

        // Log the subscription as an email event for tracking
        await prisma.emailEvent.create({
            data: {
                email,
                eventType: 'SUBSCRIBED',
                metadata: JSON.stringify({ source: 'blog_newsletter', subscribedAt: new Date().toISOString() }),
            },
        })

        return NextResponse.json({ success: true, message: 'Subscribed! We\'ll be in touch.' })
    } catch (error) {
        console.error('Newsletter subscribe error:', error)
        return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
    }
}
