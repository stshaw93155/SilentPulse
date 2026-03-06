/**
 * Discord OAuth2 Callback Handler
 * GET /api/alerts/discord-connect?code=XXX&state=SESSION_ID
 *
 * Exchanges the OAuth code for an access token, fetches the user's
 * Discord ID + username, stores it temporarily in memory keyed by
 * the state (session ID), then serves a self-closing HTML page that
 * posts a message to the opener so the dashboard can auto-fill.
 */

import { NextRequest, NextResponse } from 'next/server'

// ── In-memory store: state → { discordId, username, avatarUrl } ──────────────
// Lives for the lifetime of the server process (~5 min expiry enforced)
interface PendingConnect {
    discordId: string
    username: string
    avatarUrl: string | null
    expiresAt: number
}
const pending = new Map<string, PendingConnect>()

// Clean up entries older than 10 minutes
function cleanExpired() {
    const now = Date.now()
    pending.forEach((v, k) => { if (v.expiresAt < now) pending.delete(k) })
}

export async function GET(req: NextRequest) {
    cleanExpired()

    const { searchParams } = new URL(req.url)
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const error = searchParams.get('error')

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const redirectUri = `${appUrl}/api/alerts/discord-connect`

    // ── User denied access ────────────────────────────────────────────────────
    if (error) {
        return closePopup({ error: 'User denied Discord authorization.' })
    }

    // ── Missing params ────────────────────────────────────────────────────────
    if (!code || !state) {
        return closePopup({ error: 'Missing code or state' })
    }

    const clientId = process.env.DISCORD_CLIENT_ID
    const clientSecret = process.env.DISCORD_CLIENT_SECRET

    if (!clientId || !clientSecret) {
        return closePopup({ error: 'Discord OAuth not configured on server (missing DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET).' })
    }

    try {
        // ── Exchange code for access token ────────────────────────────────────
        const tokenRes = await fetch('https://discord.com/api/v10/oauth2/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                client_id: clientId,
                client_secret: clientSecret,
                grant_type: 'authorization_code',
                code,
                redirect_uri: redirectUri,
            }),
        })

        if (!tokenRes.ok) {
            const err = await tokenRes.text()
            console.error('[DISCORD-CONNECT] Token exchange failed:', err)
            return closePopup({ error: 'OAuth token exchange failed' })
        }

        const tokenData = await tokenRes.json() as { access_token: string }

        // ── Fetch Discord user info ───────────────────────────────────────────
        const userRes = await fetch('https://discord.com/api/v10/users/@me', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
        })

        if (!userRes.ok) {
            return closePopup({ error: 'Failed to fetch Discord user info' })
        }

        const user = await userRes.json() as {
            id: string
            username: string
            discriminator: string
            avatar: string | null
        }

        const username = user.discriminator === '0'
            ? `@${user.username}`
            : `${user.username}#${user.discriminator}`

        const avatarUrl = user.avatar
            ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
            : null

        // ── Store result (expires in 5 min) ───────────────────────────────────
        pending.set(state, {
            discordId: user.id,
            username,
            avatarUrl,
            expiresAt: Date.now() + 5 * 60 * 1000,
        })

        console.log(`[DISCORD-CONNECT] ✅ Connected ${username} (${user.id})`)
        return closePopup({ ok: true, username })

    } catch (err) {
        console.error('[DISCORD-CONNECT] Exception:', err)
        return closePopup({ error: 'Unexpected error during OAuth flow' })
    }
}

// ── GET /api/alerts/discord-connect?poll=1&state=SESSION_ID ──────────────────
// The dashboard polls this to detect when the OAuth flow is complete.
export async function POST(req: NextRequest) {
    cleanExpired()
    const { state } = await req.json()
    if (!state) return NextResponse.json({ found: false })

    const entry = pending.get(state)
    if (!entry) return NextResponse.json({ found: false })

    // Delete after first successful read
    pending.delete(state)
    return NextResponse.json({
        found: true,
        discordId: entry.discordId,
        username: entry.username,
        avatarUrl: entry.avatarUrl,
    })
}

// ── Helper: emit self-closing popup page ──────────────────────────────────────
function closePopup(data: object) {
    const json = JSON.stringify(data)
    return new NextResponse(
        `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Connecting…</title></head>
<body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;background:#1a1a2e;color:#e5e7eb">
${'ok' in data
            ? '<div style="text-align:center"><div style="font-size:3rem">✅</div><p style="color:#5865F2;font-weight:700">Discord connected!</p><p style="font-size:.85rem;color:#9ca3af">You can close this window.</p></div>'
            : `<div style="text-align:center"><div style="font-size:3rem">❌</div><p style="color:#ef4444;font-weight:700">Connection failed</p><p style="font-size:.85rem;color:#9ca3af">${(data as any).error}</p><p style="font-size:.85rem;color:#9ca3af">Close this window and try again.</p></div>`
        }
<script>
  try { window.opener && window.opener.postMessage(${json}, '*') } catch(e){}
  setTimeout(() => window.close(), 2000)
</script>
</body></html>`,
        { headers: { 'Content-Type': 'text/html' } }
    )
}
