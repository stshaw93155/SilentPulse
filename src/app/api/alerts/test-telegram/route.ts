import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { sendTelegramAlert } from '@/lib/alerts/channels'

/**
 * POST /api/alerts/test-telegram
 * Body: { chatId: string }
 * GET  /api/alerts/test-telegram → returns bot info (username)
 */
export async function GET() {
    return NextResponse.json({
        botUsername: process.env.TELEGRAM_BOT_USERNAME || 'SilentPulse_alerts_bot',
        configured: !!process.env.TELEGRAM_BOT_TOKEN,
    })
}

export async function POST(req: NextRequest) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const { chatId } = await req.json()
        if (!chatId) {
            return NextResponse.json({ error: 'chatId is required' }, { status: 400 })
        }

        if (!process.env.TELEGRAM_BOT_TOKEN) {
            return NextResponse.json({ error: 'Telegram bot not configured on server' }, { status: 500 })
        }

        // destination is just the chatId — sendTelegramAlert uses env bot token
        const ok = await sendTelegramAlert(chatId, {
            type: 'recovery',
            websiteName: 'Test Website',
            websiteUrl: 'https://example.com',
            dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
            details: {
                timestamp: new Date(),
                responseTime: 142,
                statusCode: 200,
            },
        })

        if (ok) {
            return NextResponse.json({ success: true, message: '✅ Test message sent! Check your Telegram.' })
        } else {
            return NextResponse.json({ success: false, error: 'Failed to send. Make sure you started the bot and your Chat ID is correct.' }, { status: 400 })
        }
    } catch (err) {
        console.error('[TEST-TELEGRAM]', err)
        return NextResponse.json({ error: 'Internal error' }, { status: 500 })
    }
}

