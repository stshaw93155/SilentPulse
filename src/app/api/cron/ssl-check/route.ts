import { NextRequest, NextResponse } from 'next/server'
import { checkAllSslCerts } from '@/lib/monitoring/ssl-check'

/**
 * GET /api/cron/ssl-check
 * Schedule: 0 *\/12 * * *  (twice daily)
 * Checks SSL certificate validity for all active HTTPS websites.
 */
export async function GET(req: NextRequest) {
    try {
        const authHeader = req.headers.get('authorization')
        const cronSecret = process.env.CRON_SECRET
        if (!cronSecret) return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
        if (authHeader !== `Bearer ${cronSecret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        console.log('[Cron] SSL cert check starting...')
        const result = await checkAllSslCerts()
        console.log(`[Cron] SSL check done: ${result.checked} checked, ${result.expiringSoon} expiring soon, ${result.failed} failed`)

        return NextResponse.json({ success: true, ...result })
    } catch (err) {
        console.error('[Cron] SSL check error:', err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
