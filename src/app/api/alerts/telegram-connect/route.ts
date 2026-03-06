import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'

/**
 * GET /api/alerts/telegram-connect?offset=<lastUpdateId>
 *
 * Calls Telegram's getUpdates with a 5-second long poll.
 * Returns { chatId, username, firstName } of the first new message received,
 * or { chatId: null } if the timeout expired with no new messages.
 *
 * The frontend calls this repeatedly after the user clicks "Connect on Telegram".
 * When a non-null chatId is returned, auto-fill the field.
 */
export async function GET(req: NextRequest) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const botToken = process.env.TELEGRAM_BOT_TOKEN
    if (!botToken) {
        return NextResponse.json({ error: 'Telegram bot not configured' }, { status: 500 })
    }

    const { searchParams } = new URL(req.url)
    const offset = searchParams.get('offset') // last known update_id + 1

    // Long-poll up to 10 seconds for a new message
    const params = new URLSearchParams({
        timeout: '10',
        allowed_updates: JSON.stringify(['message']),
        ...(offset ? { offset } : {}),
    })

    try {
        const res = await fetch(
            `https://api.telegram.org/bot${botToken}/getUpdates?${params.toString()}`,
            {
                // Node fetch: allow up to 15s to account for 10s Telegram timeout + latency
                signal: AbortSignal.timeout(15_000),
            }
        )
        const json = await res.json() as {
            ok: boolean
            result: Array<{
                update_id: number
                message?: {
                    chat: { id: number; username?: string; first_name?: string; type: string }
                    text?: string
                }
            }>
        }

        if (!json.ok) {
            return NextResponse.json({ chatId: null, nextOffset: offset })
        }

        if (json.result.length === 0) {
            return NextResponse.json({ chatId: null, nextOffset: offset })
        }

        // Find the first message (preferably a /start command or any message)
        const update = json.result.find(u => u.message)
        const nextOffset = String(json.result[json.result.length - 1].update_id + 1)

        if (!update?.message) {
            return NextResponse.json({ chatId: null, nextOffset })
        }

        const chat = update.message.chat
        return NextResponse.json({
            chatId: String(chat.id),
            username: chat.username ? `@${chat.username}` : null,
            firstName: chat.first_name || null,
            chatType: chat.type,
            nextOffset,
        })

    } catch (err: any) {
        // Timeout or network error — just tell frontend to retry
        return NextResponse.json({ chatId: null, nextOffset: offset })
    }
}
