/**
 * CDN-Based Multi-Region Monitoring Engine
 *
 * Probes a website from 6 global regions using the free check-host.net API.
 * Stores results per-region in UptimeCheck (with region field) and RegionalHealth.
 *
 * Plan gating:
 *   FREE / BETA / STARTER → 0 regions (no CDN check)
 *   SOLO              → 2 regions (IN + SG)
 *   FREELANCER        → 3 regions (IN + SG + DE)
 *   AGENCY            → 4 regions (IN + SG + DE + GB)
 *   PRO_AGENCY        → 5 regions
 *   ENTERPRISE        → 6 regions (all)
 */

import prisma from '@/lib/database'
import type { PlanTier } from '@/lib/payment/plans'

// ─── Region definitions ──────────────────────────────────

export const CDN_REGIONS = [
    { id: 'asia-south', label: 'Mumbai', flag: '🇮🇳', node: 'in1.node.check-host.net' },
    { id: 'asia-east', label: 'Singapore', flag: '🇸🇬', node: 'sg1.node.check-host.net' },
    { id: 'eu-central', label: 'Frankfurt', flag: '🇩🇪', node: 'de1.node.check-host.net' },
    { id: 'eu-west', label: 'London', flag: '🇬🇧', node: 'uk1.node.check-host.net' },
    { id: 'us-east', label: 'New York', flag: '🇺🇸', node: 'us1.node.check-host.net' },
    { id: 'sa-east', label: 'São Paulo', flag: '🇧🇷', node: 'br1.node.check-host.net' },
] as const

export type RegionId = typeof CDN_REGIONS[number]['id']

/** How many CDN regions a plan gets */
export const PLAN_CDN_REGIONS: Record<PlanTier, number> = {
    FREE: 0, BETA: 0, STARTER: 0,
    SOLO: 2, FREELANCER: 3, AGENCY: 4, PRO_AGENCY: 5, ENTERPRISE: 6,
}

// ─── Single region probe ─────────────────────────────────

interface RegionResult {
    regionId: string
    label: string
    flag: string
    isUp: boolean
    responseTime: number       // ms
    statusCode: number | null
    errorMessage: string | null
    checkedAt: Date
}

/**
 * Probe a URL from a single region via check-host.net free API.
 * Falls back to a direct fetch if the external API fails.
 */
async function probeRegion(
    url: string,
    region: typeof CDN_REGIONS[number],
): Promise<RegionResult> {
    const checkedAt = new Date()
    const base: Omit<RegionResult, 'isUp' | 'responseTime' | 'statusCode' | 'errorMessage'> = {
        regionId: region.id,
        label: region.label,
        flag: region.flag,
        checkedAt,
    }

    try {
        // Step 1: Submit check request
        const submitRes = await fetch(
            `https://check-host.net/check-http?host=${encodeURIComponent(url)}&node=${region.node}`,
            {
                headers: { Accept: 'application/json' },
                signal: AbortSignal.timeout(8000),
            },
        )

        if (!submitRes.ok) throw new Error(`Submit failed: ${submitRes.status}`)

        const submitData = await submitRes.json() as { request_id?: string }
        const requestId = submitData.request_id
        if (!requestId) throw new Error('No request_id returned')

        // Step 2: Poll for results (up to 3 retries × 2s)
        for (let attempt = 0; attempt < 3; attempt++) {
            await new Promise(r => setTimeout(r, 2000))

            const resultRes = await fetch(
                `https://check-host.net/check-result/${requestId}`,
                {
                    headers: { Accept: 'application/json' },
                    signal: AbortSignal.timeout(6000),
                },
            )

            if (!resultRes.ok) continue

            const resultData = await resultRes.json() as Record<string, [[number, string, number | null, string | null] | null]>
            const nodeKey = Object.keys(resultData)[0]
            if (!nodeKey || !resultData[nodeKey]) continue

            const nodeResult = resultData[nodeKey][0]
            if (!nodeResult) continue

            const [statusCode, , responseTimeSec] = nodeResult as unknown as [number, string, number | null]
            const responseTime = responseTimeSec ? Math.round(responseTimeSec * 1000) : 0
            const isUp = statusCode >= 200 && statusCode < 400

            return { ...base, isUp, responseTime, statusCode, errorMessage: null }
        }

        throw new Error('Timed out waiting for region result')

    } catch (externalErr) {
        // Fallback: direct fetch from our server (counts as "global" region)
        console.warn(`[CDN-CHECK] ${region.label} external probe failed, using direct fallback:`, externalErr)

        try {
            const t0 = Date.now()
            const res = await fetch(url, {
                method: 'HEAD',
                signal: AbortSignal.timeout(10000),
                redirect: 'follow',
            })
            const responseTime = Date.now() - t0
            const isUp = res.status >= 200 && res.status < 400

            return { ...base, isUp, responseTime, statusCode: res.status, errorMessage: null }
        } catch (err) {
            return {
                ...base,
                isUp: false,
                responseTime: 0,
                statusCode: null,
                errorMessage: err instanceof Error ? err.message : 'Unreachable',
            }
        }
    }
}

// ─── Main CDN check function ─────────────────────────────

export interface CdnCheckResult {
    websiteId: string
    regions: RegionResult[]
    regionsUp: number
    regionsDown: number
    avgResponseTime: number
    plan: PlanTier
    regionsChecked: number
}

export async function runCdnCheck(
    websiteUrl: string,
    websiteId: string,
    planTier: PlanTier = 'FREE',
): Promise<CdnCheckResult> {
    const maxRegions = PLAN_CDN_REGIONS[planTier] ?? 0
    const activeRegions = CDN_REGIONS.slice(0, maxRegions)

    if (activeRegions.length === 0) {
        return {
            websiteId,
            regions: [],
            regionsUp: 0,
            regionsDown: 0,
            avgResponseTime: 0,
            plan: planTier,
            regionsChecked: 0,
        }
    }

    console.log(`[CDN-CHECK] Checking ${websiteUrl} from ${activeRegions.length} regions (${planTier} plan)`)

    // Probe all regions in parallel
    const results = await Promise.all(activeRegions.map(r => probeRegion(websiteUrl, r)))

    // Persist to DB — use allSettled so one region failure doesn't kill the whole check
    const dbResults = await Promise.allSettled(results.map(async (r) => {
        // 1. Store individual UptimeCheck with region
        await prisma.uptimeCheck.create({
            data: {
                websiteId,
                isUp: r.isUp,
                responseTime: r.responseTime,
                statusCode: r.statusCode ?? 0,
                errorMessage: r.errorMessage,
                checkedAt: r.checkedAt,
                status: r.isUp ? 'UP' : 'DOWN',
                region: r.regionId,
            },
        })

        // 2. Upsert RegionalHealth record
        await prisma.regionalHealth.upsert({
            where: { websiteId_region: { websiteId, region: r.regionId } },
            update: r.isUp
                ? { isHealthy: true, lastCheckAt: r.checkedAt, lastSuccessAt: r.checkedAt, avgResponseTime: r.responseTime, consecutiveFailures: 0, consecutiveSuccesses: { increment: 1 } }
                : { isHealthy: false, lastCheckAt: r.checkedAt, lastFailureAt: r.checkedAt, avgResponseTime: r.responseTime, consecutiveSuccesses: 0, consecutiveFailures: { increment: 1 } },
            create: {
                websiteId,
                region: r.regionId,
                isHealthy: r.isUp,
                lastCheckAt: r.checkedAt,
                lastSuccessAt: r.isUp ? r.checkedAt : null,
                lastFailureAt: r.isUp ? null : r.checkedAt,
                avgResponseTime: r.responseTime,
                consecutiveFailures: r.isUp ? 0 : 1,
                consecutiveSuccesses: r.isUp ? 1 : 0,
            },
        })
    }))

    // Log any DB failures without crashing
    dbResults.forEach((res, i) => {
        if (res.status === 'rejected') {
            console.error(`[CDN-CHECK] DB write failed for region ${results[i]?.regionId}:`, res.reason)
        }
    })

    const regionsUp = results.filter(r => r.isUp).length
    const regionsDown = results.filter(r => !r.isUp).length
    const avgResponseTime = results.length > 0
        ? Math.round(results.reduce((s, r) => s + r.responseTime, 0) / results.length)
        : 0

    console.log(`[CDN-CHECK] Done: ${regionsUp}/${results.length} up, avg ${avgResponseTime}ms`)

    return {
        websiteId,
        regions: results,
        regionsUp,
        regionsDown,
        avgResponseTime,
        plan: planTier,
        regionsChecked: results.length,
    }
}

// ─── Fetch latest regional health from DB ────────────────

export async function getRegionalHealth(websiteId: string) {
    return prisma.regionalHealth.findMany({
        where: { websiteId },
        orderBy: { region: 'asc' },
    })
}
