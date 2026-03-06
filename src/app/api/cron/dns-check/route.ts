import { NextRequest, NextResponse } from 'next/server'
import { checkAllDns } from '@/lib/monitoring/dns-check'

/**
 * GET /api/cron/dns-check
 * Schedule: *\/10 * * * *  (every 10 minutes)
 * Checks DNS resolution for all active websites.
 */
export async function GET(req: NextRequest) {
    try {
        const authHeader = req.headers.get('authorization')
        const cronSecret = process.env.CRON_SECRET
        if (!cronSecret) return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
        if (authHeader !== `Bearer ${cronSecret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        console.log('[Cron] DNS check starting...')
        const result = await checkAllDns()
        console.log(`[Cron] DNS check done: ${result.checked} checked, ${result.mismatches} mismatches, ${result.errors} errors`)

        return NextResponse.json({ success: true, ...result })
    } catch (err) {
        console.error('[Cron] DNS check error:', err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
