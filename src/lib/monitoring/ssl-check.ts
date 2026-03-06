/**
 * SSL Certificate Monitor
 *
 * Uses Node's built-in `tls` module — no external packages needed.
 * Connects via TLS to extract cert details, calculates days remaining,
 * and triggers alerts at 14-day, 7-day, and 1-day thresholds.
 */

import * as tls from 'tls'
import prisma from '@/lib/database'

// Alert thresholds (days remaining)
const ALERT_THRESHOLDS = [14, 7, 1]

export interface SslResult {
    websiteId: string
    websiteUrl: string
    isValid: boolean
    daysRemaining: number | null
    issuer: string | null
    validFrom: Date | null
    validTo: Date | null
    errorMessage: string | null
}

// ─── Probe SSL cert for a single host ──────────────────────

export function checkSsl(hostname: string, port = 443): Promise<SslResult & { websiteId: string; websiteUrl: string }> {
    return new Promise((resolve) => {
        const websiteUrl = `https://${hostname}`

        const socket = tls.connect(
            { host: hostname, port, servername: hostname, rejectUnauthorized: false, timeout: 10000 },
            () => {
                try {
                    const cert = socket.getPeerCertificate()
                    socket.end()

                    if (!cert || !cert.valid_to) {
                        resolve({ websiteId: '', websiteUrl, isValid: false, daysRemaining: null, issuer: null, validFrom: null, validTo: null, errorMessage: 'No certificate returned' })
                        return
                    }

                    const validTo = new Date(cert.valid_to)
                    const validFrom = new Date(cert.valid_from)
                    const now = Date.now()
                    const daysRemaining = Math.floor((validTo.getTime() - now) / (1000 * 60 * 60 * 24))
                    const isValid = daysRemaining > 0

                    const issuer = cert.issuer
                        ? [cert.issuer.O, cert.issuer.CN].filter(Boolean).join(' / ')
                        : null

                    resolve({ websiteId: '', websiteUrl, isValid, daysRemaining, issuer, validFrom, validTo, errorMessage: null })
                } catch (err) {
                    socket.end()
                    resolve({ websiteId: '', websiteUrl, isValid: false, daysRemaining: null, issuer: null, validFrom: null, validTo: null, errorMessage: err instanceof Error ? err.message : 'Parse error' })
                }
            }
        )

        socket.on('error', (err) => {
            resolve({ websiteId: '', websiteUrl, isValid: false, daysRemaining: null, issuer: null, validFrom: null, validTo: null, errorMessage: err.message })
        })

        socket.on('timeout', () => {
            socket.destroy()
            resolve({ websiteId: '', websiteUrl, isValid: false, daysRemaining: null, issuer: null, validFrom: null, validTo: null, errorMessage: 'Connection timeout' })
        })
    })
}

// ─── Helpers ───────────────────────────────────────────────

function extractHostname(url: string): string | null {
    try {
        const parsed = new URL(url.startsWith('http') ? url : `https://${url}`)
        return parsed.hostname
    } catch {
        return null
    }
}

function needsAlert(daysRemaining: number): boolean {
    return ALERT_THRESHOLDS.includes(daysRemaining) ||
        (daysRemaining <= 1 && daysRemaining >= 0)
}

// ─── Check all active HTTPS websites ───────────────────────

export async function checkAllSslCerts(): Promise<{ checked: number; failed: number; expiringSoon: number }> {
    const websites = await prisma.website.findMany({
        where: { isActive: true },
        include: { user: { select: { email: true, name: true } } },
    })

    let checked = 0, failed = 0, expiringSoon = 0

    await Promise.allSettled(websites.map(async (site) => {
        // Only check HTTPS sites
        if (!site.url.startsWith('https')) {
            await prisma.sslCheck.create({
                data: { websiteId: site.id, isValid: false, errorMessage: 'Not an HTTPS site', checkedAt: new Date() },
            })
            return
        }

        const hostname = extractHostname(site.url)
        if (!hostname) return

        try {
            const result = await checkSsl(hostname)
            result.websiteId = site.id

            // Save check record
            await prisma.sslCheck.create({
                data: {
                    websiteId: site.id,
                    isValid: result.isValid,
                    daysRemaining: result.daysRemaining,
                    issuer: result.issuer,
                    validFrom: result.validFrom,
                    validTo: result.validTo,
                    errorMessage: result.errorMessage,
                    checkedAt: new Date(),
                },
            })

            checked++

            // Alert logic — expiring or invalid
            if (!result.isValid || (result.daysRemaining !== null && needsAlert(result.daysRemaining))) {
                expiringSoon++

                const daysStr = result.daysRemaining !== null ? `${result.daysRemaining} day(s)` : 'unknown'
                const severity = (result.daysRemaining ?? 999) <= 1 ? 'CRITICAL'
                    : (result.daysRemaining ?? 999) <= 7 ? 'HIGH' : 'MEDIUM'

                // Check cooldown — don't re-alert same severity within 24h
                const cooldownKey = `SSL_EXPIRY_${severity}`
                const existing = await prisma.alertCooldown.findUnique({
                    where: { websiteId_alertType: { websiteId: site.id, alertType: cooldownKey } },
                })
                const cooldownHours = 24
                const expired = !existing || (Date.now() - existing.lastSentAt.getTime()) > cooldownHours * 60 * 60 * 1000

                if (expired) {
                    // Create incident
                    await prisma.alertIncident.create({
                        data: {
                            websiteId: site.id,
                            incidentType: 'SSL_EXPIRY',
                            severity,
                            errorMessage: result.isValid
                                ? `SSL certificate expires in ${daysStr}`
                                : `SSL certificate is invalid: ${result.errorMessage}`,
                            affectedUrl: site.url,
                            detectedAt: new Date(),
                        },
                    })

                    // Upsert cooldown
                    await prisma.alertCooldown.upsert({
                        where: { websiteId_alertType: { websiteId: site.id, alertType: cooldownKey } },
                        create: { websiteId: site.id, alertType: cooldownKey, lastSentAt: new Date() },
                        update: { lastSentAt: new Date() },
                    })

                    console.log(`[SSL] Alert: ${site.name} — cert expires in ${daysStr} (${severity})`)
                }
            }
        } catch (err) {
            failed++
            console.error(`[SSL] Error checking ${site.name}:`, err)
            await prisma.sslCheck.create({
                data: { websiteId: site.id, isValid: false, errorMessage: err instanceof Error ? err.message : 'Unknown error', checkedAt: new Date() },
            })
        }
    }))

    return { checked, failed, expiringSoon }
}

// ─── Get latest SSL check for a website ────────────────────

export async function getLatestSslCheck(websiteId: string) {
    return prisma.sslCheck.findFirst({
        where: { websiteId },
        orderBy: { checkedAt: 'desc' },
    })
}
