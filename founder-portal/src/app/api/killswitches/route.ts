import { NextRequest, NextResponse } from 'next/server'
import { assertFounder } from '@/lib/founder-auth'

const KILL_SWITCHES = [
    { key: 'ENABLE_CRON_JOBS', label: 'Cron Jobs (all background workers)' },
    { key: 'ENABLE_EMAIL_SENDING', label: 'Email Sending (all emails)' },
    { key: 'ENABLE_UPTIME_CHECKS', label: 'Uptime Checks' },
    { key: 'ENABLE_BROKEN_LINK_SCANS', label: 'Broken Link Scans' },
    { key: 'ENABLE_NEW_SIGNUPS', label: 'New Signups' },
    { key: 'ENABLE_BETA_SIGNUPS', label: 'Beta Signups' },
]

export async function GET() {
    const { error } = await assertFounder()
    if (error) return error
    const switches = KILL_SWITCHES.map(sw => ({ ...sw, enabled: process.env[sw.key] !== 'false' }))
    return NextResponse.json({ switches })
}

export async function POST(req: NextRequest) {
    const { error } = await assertFounder()
    if (error) return error
    const { key, enabled } = await req.json()
    if (!KILL_SWITCHES.find(s => s.key === key)) return NextResponse.json({ error: 'Unknown key' }, { status: 400 })
    console.log(`[KillSwitch] Intent: SET ${key}=${enabled}. Update .env manually.`)
    return NextResponse.json({ ok: true, message: `Toggle logged. Manually set ${key}=${enabled} in .env and restart.` })
}
