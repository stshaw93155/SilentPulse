import { NextRequest, NextResponse } from 'next/server'
import { runQuickLinkChecks } from '@/lib/monitoring/monitor-engine'

/**
 * GET /api/cron/link-scan
 * Quick link checks — HEAD-check all cached links for active websites.
 * Called every 20 minutes. Only checks links already discovered by deep scans.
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

        console.log('[Cron] Starting quick link checks...')

        const results = await runQuickLinkChecks()

        const checked = results.filter(r => r.action === 'quick_check').length
        const skipped = results.filter(r => r.action === 'skipped').length

        console.log(`[Cron] Quick check done: ${checked} checked, ${skipped} skipped`)

        return NextResponse.json({
            success: true,
            checked,
            skipped,
            results,
        })

    } catch (error) {
        console.error('[Cron] Quick link check error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
