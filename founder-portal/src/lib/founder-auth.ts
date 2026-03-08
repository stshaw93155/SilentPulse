import { NextResponse } from 'next/server'
import { getSession } from './auth'
import prisma from './db'

export async function assertFounder() {
    const session = await getSession()
    if (!session) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 404 }) }
    return { session, error: null }
}

export async function logFounderAction(
    userId: string,
    action: string,
    details: Record<string, unknown>,
    targetUserId?: string
) {
    try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (prisma as any).founderAuditLog.create({
            data: { founderId: userId, action, details: JSON.stringify(details), targetUserId },
        })
    } catch {
        // non-fatal
    }
}
