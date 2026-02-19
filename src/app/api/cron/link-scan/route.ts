import { NextRequest, NextResponse } from 'next/server'
import { runScheduledLinkScans } from '@/lib/monitoring/monitor-engine'

/**
 * GET /api/cron/link-scan
 * Runs plan-based broken link scans for all active websites.
 * Called by external cron service (e.g. daily). Engine skips sites not yet due.
 */
export async function GET(req: NextRequest) {
    try {
        // Verify cron secret
        const authHeader = req.headers.get('authorization')
        const cronSecret = process.env.CRON_SECRET || 'dev-secret-change-in-production'

        if (authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        console.log('[Cron] Starting plan-based link scans...')

        const results = await runScheduledLinkScans()

        const scanned = results.filter(r => r.action === 'link_scan').length
        const skipped = results.filter(r => r.action === 'skipped').length

        console.log(`[Cron] Done: ${scanned} scanned, ${skipped} skipped (not yet due)`)

        return NextResponse.json({
            success: true,
            scanned,
            skipped,
            results,
        })

    } catch (error) {
        console.error('[Cron] Link scan error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
