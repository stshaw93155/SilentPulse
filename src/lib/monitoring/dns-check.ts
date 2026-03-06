/**
 * DNS Resolution Monitor
 *
 * Uses Node's built-in `dns.promises` — no external packages.
 * On first check: stores resolved IPs as baseline.
 * On subsequent checks: compares against baseline and alerts on mismatch.
 */

import { promises as dns } from 'dns'
import prisma from '@/lib/database'

export interface DnsResult {
    websiteId: string
    resolvedIps: string[]
    expectedIps: string[] | null
    isMatch: boolean
    resolveTimeMs: number
    errorMessage: string | null
}

// ─── Resolve DNS for a hostname ─────────────────────────────

async function resolveHostname(hostname: string): Promise<{ ips: string[]; resolveTimeMs: number; error?: string }> {
    const t0 = Date.now()
    try {
        const ips = await dns.resolve4(hostname)
        return { ips, resolveTimeMs: Date.now() - t0 }
    } catch (err) {
        return { ips: [], resolveTimeMs: Date.now() - t0, error: err instanceof Error ? err.message : 'DNS lookup failed' }
    }
}

function extractHostname(url: string): string | null {
    try {
        return new URL(url.startsWith('http') ? url : `https://${url}`).hostname
    } catch { return null }
}

// ─── Check all active websites ──────────────────────────────

export async function checkAllDns(): Promise<{ checked: number; mismatches: number; errors: number }> {
    const websites = await prisma.website.findMany({
        where: { isActive: true },
        include: { user: { select: { email: true } } },
    })

    let checked = 0, mismatches = 0, errors = 0

    await Promise.allSettled(websites.map(async (site) => {
        const hostname = extractHostname(site.url)
        if (!hostname) return

        const { ips, resolveTimeMs, error } = await resolveHostname(hostname)

        if (error || ips.length === 0) {
            errors++
            await prisma.dnsCheck.create({
                data: {
                    websiteId: site.id,
                    resolvedIps: JSON.stringify([]),
                    resolveTimeMs,
                    errorMessage: error || 'No IPs resolved',
                    isMatch: false,
                    checkedAt: new Date(),
                },
            })
            return
        }

        // Get baseline from last check
        const lastCheck = await prisma.dnsCheck.findFirst({
            where: { websiteId: site.id },
            orderBy: { checkedAt: 'desc' },
        })

        let expectedIps: string[] | null = null
        let isMatch = true

        if (!lastCheck) {
            // First ever check — this IS the baseline
            expectedIps = ips
        } else {
            expectedIps = lastCheck.expectedIps ? JSON.parse(lastCheck.expectedIps) as string[] : JSON.parse(lastCheck.resolvedIps) as string[]
            // Compare sorted IP arrays
            const current = [...ips].sort().join(',')
            const expected = [...(expectedIps as string[])].sort().join(',')
            isMatch = current === expected
        }

        await prisma.dnsCheck.create({
            data: {
                websiteId: site.id,
                resolvedIps: JSON.stringify(ips),
                expectedIps: JSON.stringify(expectedIps),
                isMatch,
                resolveTimeMs,
                checkedAt: new Date(),
            },
        })

        checked++

        // Alert on mismatch
        if (!isMatch) {
            mismatches++
            const cooldownKey = 'DNS_MISMATCH'
            const existing = await prisma.alertCooldown.findUnique({
                where: { websiteId_alertType: { websiteId: site.id, alertType: cooldownKey } },
            })
            const cooldownExpired = !existing || (Date.now() - existing.lastSentAt.getTime()) > 60 * 60 * 1000 // 1h

            if (cooldownExpired) {
                await prisma.alertIncident.create({
                    data: {
                        websiteId: site.id,
                        incidentType: 'DOWNTIME',
                        severity: 'HIGH',
                        errorMessage: `DNS mismatch for ${hostname}. Expected: ${expectedIps?.join(', ')} | Got: ${ips.join(', ')}`,
                        affectedUrl: site.url,
                        detectedAt: new Date(),
                    },
                })

                await prisma.alertCooldown.upsert({
                    where: { websiteId_alertType: { websiteId: site.id, alertType: cooldownKey } },
                    create: { websiteId: site.id, alertType: cooldownKey, lastSentAt: new Date() },
                    update: { lastSentAt: new Date() },
                })

                console.warn(`[DNS] Mismatch for ${site.name} (${hostname}): expected ${expectedIps?.join(', ')}, got ${ips.join(', ')}`)
            }
        }
    }))

    return { checked, mismatches, errors }
}

// ─── Get latest DNS check for a website ────────────────────

export async function getLatestDnsCheck(websiteId: string) {
    return prisma.dnsCheck.findFirst({
        where: { websiteId },
        orderBy: { checkedAt: 'desc' },
    })
}
