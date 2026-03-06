/**
 * Apdex Score Calculator
 *
 * Pure DB aggregation — no HTTP requests.
 * Reads the last hour of UptimeCheck records per website,
 * calculates Apdex score (0.0–1.0), and stores it hourly.
 *
 * Thresholds:
 *   Satisfied  : response_time <= T       (T = 500ms by default)
 *   Tolerating : T < response_time <= 4T  (500ms–2000ms)
 *   Frustrated : response_time > 4T       (> 2000ms)
 *
 * Formula: (Satisfied + Tolerating/2) / Total
 */

import prisma from '@/lib/database'

const T_MS = 500          // baseline threshold in ms
const ALERT_THRESHOLD = 0.7 // alert if score drops below this

export interface ApdexResult {
    websiteId: string
    score: number
    satisfied: number
    tolerating: number
    frustrated: number
    total: number
    periodStart: Date
}

// ─── Calculate for one website ──────────────────────────────

async function calcApdex(websiteId: string, periodStart: Date): Promise<ApdexResult | null> {
    const periodEnd = new Date(periodStart.getTime() + 60 * 60 * 1000) // +1 hour

    const checks = await prisma.uptimeCheck.findMany({
        where: {
            websiteId,
            checkedAt: { gte: periodStart, lt: periodEnd },
        },
        select: { responseTime: true, isUp: true },
    })

    if (checks.length === 0) return null

    let satisfied = 0, tolerating = 0, frustrated = 0

    for (const c of checks) {
        const rt = c.responseTime ?? 0
        if (rt <= T_MS) satisfied++
        else if (rt <= T_MS * 4) tolerating++
        else frustrated++
    }

    const total = checks.length
    const score = parseFloat(((satisfied + tolerating / 2) / total).toFixed(4))

    return { websiteId, score, satisfied, tolerating, frustrated, total, periodStart }
}

// ─── Run for all active websites ────────────────────────────

export async function calcAllApdex(): Promise<{ computed: number; alerts: number }> {
    const websites = await prisma.website.findMany({
        where: { isActive: true },
        select: { id: true, name: true, url: true },
    })

    // Calculate for the LAST complete hour
    const now = new Date()
    const periodStart = new Date(now)
    periodStart.setMinutes(0, 0, 0)
    periodStart.setHours(periodStart.getHours() - 1) // last full hour

    let computed = 0, alerts = 0

    await Promise.allSettled(websites.map(async (site) => {
        try {
            const result = await calcApdex(site.id, periodStart)
            if (!result) return // no data for this window

            // Upsert — idempotent so re-runs are safe
            await prisma.apdexScore.upsert({
                where: { websiteId_periodStart: { websiteId: site.id, periodStart } },
                create: {
                    websiteId: site.id,
                    score: result.score,
                    satisfied: result.satisfied,
                    tolerating: result.tolerating,
                    frustrated: result.frustrated,
                    total: result.total,
                    periodStart,
                },
                update: {
                    score: result.score,
                    satisfied: result.satisfied,
                    tolerating: result.tolerating,
                    frustrated: result.frustrated,
                    total: result.total,
                },
            })

            computed++

            // Alert if Apdex falls below threshold
            if (result.score < ALERT_THRESHOLD) {
                alerts++
                const cooldownKey = 'APDEX_LOW'
                const existing = await prisma.alertCooldown.findUnique({
                    where: { websiteId_alertType: { websiteId: site.id, alertType: cooldownKey } },
                })
                const cooldownExpired = !existing || (Date.now() - existing.lastSentAt.getTime()) > 60 * 60 * 1000

                if (cooldownExpired) {
                    await prisma.alertIncident.create({
                        data: {
                            websiteId: site.id,
                            incidentType: 'DEGRADATION',
                            severity: result.score < 0.5 ? 'HIGH' : 'MEDIUM',
                            errorMessage: `Apdex score dropped to ${result.score} (threshold: ${ALERT_THRESHOLD}). ${result.frustrated} frustrated requests out of ${result.total}.`,
                            affectedUrl: site.url,
                            detectedAt: new Date(),
                        },
                    })

                    await prisma.alertCooldown.upsert({
                        where: { websiteId_alertType: { websiteId: site.id, alertType: cooldownKey } },
                        create: { websiteId: site.id, alertType: cooldownKey, lastSentAt: new Date() },
                        update: { lastSentAt: new Date() },
                    })

                    console.warn(`[Apdex] Low score for ${site.name}: ${result.score} (${result.frustrated}/${result.total} frustrated)`)
                }
            }
        } catch (err) {
            console.error(`[Apdex] Error for ${site.name}:`, err)
        }
    }))

    return { computed, alerts }
}

// ─── Get latest Apdex for a website ─────────────────────────

export async function getLatestApdex(websiteId: string) {
    return prisma.apdexScore.findFirst({
        where: { websiteId },
        orderBy: { periodStart: 'desc' },
    })
}

// ─── Get Apdex trend (last 24 hours) ────────────────────────

export async function getApdexTrend(websiteId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
    return prisma.apdexScore.findMany({
        where: { websiteId, periodStart: { gte: since } },
        orderBy: { periodStart: 'asc' },
    })
}
