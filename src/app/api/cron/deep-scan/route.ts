import { NextRequest, NextResponse } from 'next/server'
import { runScheduledDeepScans } from '@/lib/monitoring/monitor-engine'

/**
 * GET /api/cron/deep-scan
 * Full website crawl — discover all links and cache them in the DB.
 * Called every 12 hours. Finds websites that haven't been deep-scanned recently.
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

        console.log('[Cron] Starting scheduled deep scans...')

        const results = await runScheduledDeepScans()

        const scanned = results.filter(r => r.action === 'deep_scan').length
        const skipped = results.filter(r => r.action === 'skipped').length

        console.log(`[Cron] Deep scan done: ${scanned} scanned, ${skipped} skipped`)

        return NextResponse.json({
            success: true,
            scanned,
            skipped,
            results,
        })

    } catch (error) {
        console.error('[Cron] Deep scan error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
