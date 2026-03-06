import { NextRequest, NextResponse } from 'next/server'
import { calcAllApdex } from '@/lib/monitoring/apdex-calc'

/**
 * GET /api/cron/apdex-calc
 * Schedule: 0 * * * *  (every hour)
 * Calculates Apdex scores from existing UptimeCheck data — no HTTP calls.
 */
export async function GET(req: NextRequest) {
    try {
        const authHeader = req.headers.get('authorization')
        const cronSecret = process.env.CRON_SECRET
        if (!cronSecret) return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
        if (authHeader !== `Bearer ${cronSecret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        console.log('[Cron] Apdex calc starting...')
        const result = await calcAllApdex()
        console.log(`[Cron] Apdex done: ${result.computed} computed, ${result.alerts} alerts triggered`)

        return NextResponse.json({ success: true, ...result })
    } catch (err) {
        console.error('[Cron] Apdex calc error:', err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
