import { NextRequest, NextResponse } from 'next/server'
import { runScheduledUptimeChecks } from '@/lib/monitoring/monitor-engine'

/**
 * GET /api/cron/uptime-check
 * Runs plan-based uptime checks for all active websites.
 * Called by external cron service every 30 seconds (engine skips sites not yet due).
 */
export async function GET(req: NextRequest) {
    try {
        // Verify cron secret
        const authHeader = req.headers.get('authorization')
        const cronSecret = process.env.CRON_SECRET
        if (!cronSecret) {
            return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
        }

        if (authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        console.log('[Cron] Starting plan-based uptime checks...')

        const results = await runScheduledUptimeChecks()

        const checked = results.filter(r => r.action === 'uptime').length
        const skipped = results.filter(r => r.action === 'skipped').length

        console.log(`[Cron] Done: ${checked} checked, ${skipped} skipped (not yet due)`)

        return NextResponse.json({
            success: true,
            checked,
            skipped,
            results,
        })

    } catch (error) {
        console.error('[Cron] Uptime check error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
