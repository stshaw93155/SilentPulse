import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { sendDiscordAlert } from '@/lib/alerts/channels'

export async function POST(req: NextRequest) {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { webhookUrl } = await req.json()

    if (!webhookUrl || !webhookUrl.startsWith('https://discord.com/api/webhooks/')) {
        return NextResponse.json({
            success: false,
            error: 'Invalid Discord webhook URL. It should start with https://discord.com/api/webhooks/'
        }, { status: 400 })
    }

    const ok = await sendDiscordAlert(webhookUrl, {
        type: 'recovery',
        websiteName: 'Test Website',
        websiteUrl: 'https://example.com',
        dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
        details: {
            timestamp: new Date(),
            responseTime: 142,
        },
    })

    if (ok) {
        return NextResponse.json({ success: true, message: 'Test alert sent to your Discord channel! ✅' })
    } else {
        return NextResponse.json({
            success: false,
            error: 'Failed to send. Check your webhook URL is correct and the webhook is still active.'
        }, { status: 500 })
    }
}
