import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { sendDiscordDmAlert } from '@/lib/alerts/channels'

export async function POST(req: NextRequest) {
    const session = await getSession()
    if (!session) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { discordUserId } = await req.json()

    if (!discordUserId || !/^\d{17,20}$/.test(discordUserId.trim())) {
        return NextResponse.json({
            success: false,
            error: 'Invalid Discord User ID. It should be a 17-20 digit number. Enable Developer Mode in Discord → right-click your name → Copy User ID.',
        }, { status: 400 })
    }

    if (!process.env.DISCORD_BOT_TOKEN) {
        return NextResponse.json({
            success: false,
            error: 'Bot token not configured on server. Set DISCORD_BOT_TOKEN in your .env file.',
        }, { status: 500 })
    }

    const ok = await sendDiscordDmAlert(discordUserId.trim(), {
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
        return NextResponse.json({
            success: true,
            message: '✅ Test DM sent! Check your Discord direct messages from SilentPulse bot.',
        })
    } else {
        return NextResponse.json({
            success: false,
            error: 'Failed to send DM. Make sure you have DMs enabled from server members, or have messaged the bot first.',
        }, { status: 500 })
    }
}
