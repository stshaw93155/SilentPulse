import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { checkUptime } from '@/lib/monitoring'
import { sendAlertEmail } from '@/lib/email'
import { calculateUptimePercentage } from '@/lib/monitoring'
import { canSendEmail, trackEmailSent, shouldThrottleAlert, updateAlertCooldown } from '@/lib/email/quota'
import { canSendAlertType } from '@/lib/payment/plans'
import { isUptimeChecksEnabled } from '@/lib/feature-flags'

/**
 * ⚠️ DEPRECATED: This endpoint is being phased out in favor of queue-based workers
 * 
 * Uptime checks are now handled by BullMQ workers that run continuously.
 * This endpoint remains for backwards compatibility but should not be used for new deployments.
 * 
 * See: src/lib/queue/workers/uptime-worker.ts
 */

// GET /api/cron/uptime - Run scheduled uptime checks
export async function GET() {
    // Return deprecation notice
    return NextResponse.json({
        deprecated: true,
        message: 'This endpoint has been replaced by queue-based workers. Uptime checks now run continuously via BullMQ.',
        migration: 'Remove any cron job triggers for this endpoint. Workers start automatically with the application.',
        timestamp: new Date().toISOString(),
    }, { status: 410 }) // 410 Gone
}
