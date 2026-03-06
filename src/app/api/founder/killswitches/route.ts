import { NextRequest, NextResponse } from 'next/server'
import { assertFounder, logFounderAction } from '@/lib/founder-auth'

const SWITCHES = [
    { key: 'ENABLE_CRON_JOBS', label: 'All Cron Jobs' },
    { key: 'ENABLE_EMAIL_SENDING', label: 'Email Sending' },
    { key: 'ENABLE_UPTIME_CHECKS', label: 'Uptime Checks' },
    { key: 'ENABLE_BROKEN_LINK_SCANS', label: 'Broken Link Scans' },
    { key: 'ENABLE_NEW_SIGNUPS', label: 'New Signups' },
    { key: 'ENABLE_BETA_SIGNUPS', label: 'Beta Signups' },
]

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error

    const switches = SWITCHES.map(s => ({
        key: s.key,
        label: s.label,
        enabled: process.env[s.key] !== 'false',
    }))

    return NextResponse.json({ switches })
}

export async function POST(req: NextRequest) {
    const { error, user: founder } = await assertFounder()
    if (error) return error

    const { key, enabled } = await req.json() as { key: string; enabled: boolean }

    const valid = SWITCHES.find(s => s.key === key)
    if (!valid) return NextResponse.json({ error: 'Unknown switch' }, { status: 400 })

    // We can't modify env vars at runtime on all platforms, so we log and return the desired state.
    // The frontend shows the current env state + pending changes from this log.
    // On Vercel: use their API to update env vars. For now log the action.
    await logFounderAction(
        enabled ? 'KILL_SWITCH_ENABLE' : 'KILL_SWITCH_DISABLE',
        undefined,
        { key, enabled, founderId: founder!.id, label: valid.label }
    )

    return NextResponse.json({
        success: true,
        message: `${valid.label} ${enabled ? 'enabled' : 'disabled'}. Update ${key}=${enabled ? 'true' : 'false'} in your environment to apply permanently.`,
        key,
        enabled,
    })
}
