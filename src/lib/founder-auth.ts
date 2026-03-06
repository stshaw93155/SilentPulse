import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import { NextResponse } from 'next/server'

/**
 * Assert that the current session belongs to a FOUNDER or admin.
 * Returns the user record on success.
 * Returns a NextResponse 404 on failure (don't reveal the route exists).
 */
export async function assertFounder() {
    const session = await getSession()
    if (!session) {
        return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) }
    }

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, email: true, isAdmin: true, role: true },
    })

    if (!user || (!user.isAdmin && user.role !== 'FOUNDER')) {
        return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) }
    }

    return { user }
}

/**
 * Log a founder action to FounderAuditLog
 */
export async function logFounderAction(
    action: string,
    targetId?: string,
    details?: Record<string, unknown>
) {
    try {
        await prisma.founderAuditLog.create({
            data: { action, targetId, details },
        })
    } catch {
        // Non-fatal — don't block the main action if logging fails
        console.error('[FounderAuditLog] Failed to log action:', action)
    }
}
