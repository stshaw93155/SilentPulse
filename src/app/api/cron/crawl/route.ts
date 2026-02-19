import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { crawlForBrokenLinks } from '@/lib/monitoring'
import { sendAlertEmail } from '@/lib/email'
import { canSendEmail, trackEmailSent } from '@/lib/email/quota'
import { canSendAlertType, PLAN_LIMITS } from '@/lib/payment/plans'

/**
 * ⚠️ DEPRECATED: This endpoint is being phased out in favor of queue-based workers
 * 
 * Broken link crawling is now handled by BullMQ workers that process URLs asynchronously.
 * This endpoint remains for backwards compatibility but should not be used for new deployments.
 * 
 * See: src/lib/queue/workers/crawl-worker.ts
 */

// GET /api/cron/crawl - Run scheduled crawls
export async function GET() {
    // Return deprecation notice
    return NextResponse.json({
        deprecated: true,
        message: 'This endpoint has been replaced by queue-based workers. Link crawling now runs via BullMQ.',
        migration: 'Remove any cron job triggers for this endpoint. Workers start automatically with the application.',
        timestamp: new Date().toISOString(),
    }, { status: 410 }) // 410 Gone
}
