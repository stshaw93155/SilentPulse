/**
 * Monitor Engine — Two-Tier Crawl Architecture
 *
 * TIER 1: Quick Checks (every 20 min)
 *   HEAD-check all cached links. No crawling, just status verification.
 *
 * TIER 2: Deep Scans (on website add + every 12 hours)
 *   Full crawl → discover all links → cache them in CachedLink table.
 *
 * Uptime checks remain unchanged (plan-based intervals).
 */

import prisma from '@/lib/database'
import { checkUptime, discoverLinks, discoverLinksForSite, checkLink, type LinkInfo, type BrokenLinkResult } from '@/lib/monitoring'
import { checkLinkSmart } from '@/lib/monitoring/link-checker'
import { detectSiteType, type SiteType } from '@/lib/monitoring/detect-site-type'
import { crawlViaSitemap } from '@/lib/monitoring/crawlers/sitemap-crawler'
import { dispatchAlerts } from '@/lib/alerts/dispatcher'
import { PLAN_LIMITS, type PlanTier } from '@/lib/payment/plans'

// ─── Types ───────────────────────────────────────────────

interface MonitorResult {
    websiteId: string
    websiteName: string
    action: 'uptime' | 'quick_check' | 'deep_scan' | 'skipped'
    status: string
    details?: Record<string, any>
}

// ─── TIER 1: Quick Link Checks (every 20 min) ───────────

/**
 * HEAD-check all cached links for every active website.
 * No crawling — just verify the links we already know about.
 * Super fast because we skip page discovery entirely.
 */
export async function runQuickLinkChecks(): Promise<MonitorResult[]> {
    const results: MonitorResult[] = []

    const websites = await prisma.website.findMany({
        where: { isActive: true },
        include: {
            user: {
                select: { id: true, email: true, name: true, planTier: true },
            },
        },
    })

    console.log(`[QUICK-CHECK] Found ${websites.length} active websites`)

    for (const website of websites) {
        const planTier = (website.user.planTier || 'FREE') as PlanTier
        const planLimits = PLAN_LIMITS[planTier] || PLAN_LIMITS.FREE

        // Skip plans with no crawl access
        if (planLimits.maxPagesPerCrawl <= 0) {
            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'skipped',
                status: `${planTier} plan has no link checking`,
            })
            continue
        }

        // Get cached links for this website
        const cachedLinks = await prisma.cachedLink.findMany({
            where: { websiteId: website.id },
        })

        if (cachedLinks.length === 0) {
            // No cached links = needs deep scan first
            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'skipped',
                status: 'No cached links — needs deep scan first',
            })
            continue
        }

        try {
            console.log(`[QUICK-CHECK] ⚡ Checking ${cachedLinks.length} cached links for ${website.name}`)

            let brokenCount = 0
            let fixedCount = 0
            const BATCH_SIZE = 30

            // Check links in parallel batches
            for (let i = 0; i < cachedLinks.length; i += BATCH_SIZE) {
                const batch = cachedLinks.slice(i, i + BATCH_SIZE)

                const checkResults = await Promise.allSettled(
                    batch.map(async (cached: { id: string; url: string; linkText: string | null; linkType: string; sourceUrl: string; isWorking: boolean }) => {
                        const linkInfo: LinkInfo = {
                            url: cached.url,
                            text: cached.linkText || '',
                            type: cached.linkType === 'INTERNAL' ? 'internal' :
                                cached.linkType === 'EXTERNAL' ? 'external' :
                                    cached.linkType.toLowerCase() as LinkInfo['type'],
                            sourceUrl: cached.sourceUrl,
                        }

                        const result = await checkLink(linkInfo)

                        // Update cached link status
                        await prisma.cachedLink.update({
                            where: { id: cached.id },
                            data: {
                                isWorking: result.isValid,
                                statusCode: result.statusCode,
                                errorType: result.errorType,
                                lastCheckedAt: new Date(),
                            },
                        })

                        return {
                            cached,
                            result,
                            wasBroken: !cached.isWorking,
                            isBroken: !result.isValid,
                        }
                    })
                )

                for (const settledResult of checkResults) {
                    if (settledResult.status !== 'fulfilled') continue
                    const { cached, result, wasBroken, isBroken } = settledResult.value

                    if (isBroken && !wasBroken) {
                        // Newly broken
                        brokenCount++
                    } else if (!isBroken && wasBroken) {
                        // Fixed
                        fixedCount++
                    } else if (isBroken) {
                        brokenCount++
                    }
                }
            }

            // Sync broken links to BrokenLink table
            await syncBrokenLinks(website.id)

            // Update website stats
            const totalBroken = await prisma.cachedLink.count({
                where: { websiteId: website.id, isWorking: false },
            })

            await prisma.website.update({
                where: { id: website.id },
                data: {
                    brokenLinksCount: totalBroken,
                    lastScanBroken: totalBroken,
                    lastScanAt: new Date(),
                },
            })

            // Dispatch broken link alerts if new broken links found
            if (brokenCount > 0) {
                const brokenLinks = await prisma.cachedLink.findMany({
                    where: { websiteId: website.id, isWorking: false },
                })

                await dispatchAlerts(website.user.id, {
                    type: 'broken_links',
                    websiteName: website.name,
                    websiteUrl: website.url,
                    websiteId: website.id,
                    details: {
                        brokenLinks: brokenLinks.map((l: { url: string; errorType: string | null }) => ({
                            url: l.url,
                            errorType: l.errorType || 'unknown',
                        })),
                        timestamp: new Date(),
                    },
                }).catch(err => console.error(`[QUICK-CHECK] Dispatch error:`, err))
            }

            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'quick_check',
                status: `${cachedLinks.length} links checked, ${brokenCount} broken, ${fixedCount} fixed`,
                details: {
                    totalLinks: cachedLinks.length,
                    brokenCount,
                    fixedCount,
                    plan: planTier,
                },
            })

        } catch (error) {
            console.error(`[QUICK-CHECK] Error checking ${website.name}:`, error)
            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'quick_check',
                status: 'ERROR',
                details: { error: error instanceof Error ? error.message : 'Unknown' },
            })
        }
    }

    return results
}

// ─── TIER 2: Deep Scan (on add + every 12h) ─────────────

/**
 * Full crawl of a single website to discover ALL links.
 * Replaces old cached links with freshly discovered ones.
 * Also checks each discovered link for broken status.
 */
export async function runDeepScan(websiteId: string): Promise<MonitorResult> {
    const website = await prisma.website.findUnique({
        where: { id: websiteId },
        include: {
            user: {
                select: { id: true, email: true, name: true, planTier: true },
            },
        },
    })

    if (!website) {
        return {
            websiteId,
            websiteName: 'Unknown',
            action: 'deep_scan',
            status: 'Website not found',
        }
    }

    const planTier = (website.user.planTier || 'FREE') as PlanTier
    const planLimits = PLAN_LIMITS[planTier] || PLAN_LIMITS.FREE
    const maxPages = Math.max(planLimits.maxPagesPerCrawl, 10) // Allow at least 10 pages for deep scan

    console.log(`[DEEP-SCAN] 🔍 Starting deep scan for ${website.name} (max ${maxPages} pages)`)

    try {
        // Track all discovered URLs in this scan to clean up stale ones at the end
        const discoveredUrls = new Set<string>()
        const visited = new Set<string>()
        const toVisit: string[] = [website.url]
        const baseDomain = new URL(website.url).hostname

        let pagesScanned = 0
        let totalLinksChecked = 0
        let brokenCount = 0
        const CONCURRENT_PAGES = 5
        const BATCH_SIZE = 30

        // ── Detect (or load cached) site type ──────────────────────────────
        let siteType: SiteType = (website as any).scanType as SiteType || null
        if (!siteType) {
            console.log(`[DEEP-SCAN] 🔍 Detecting site type for ${website.name}…`)
            siteType = await detectSiteType(website.url)
            await prisma.website.update({
                where: { id: website.id },
                data: { scanType: siteType } as any,
            })
            console.log(`[DEEP-SCAN] 🏷️  Detected: ${siteType}`)
        } else {
            console.log(`[DEEP-SCAN] 🏷️  Using cached site type: ${siteType}`)
        }

        // ── For CMS sites, seed queue from sitemap ──────────────────────────
        if (siteType === 'wordpress' || siteType === 'shopify') {
            const sitemapUrls = await crawlViaSitemap(website.url)
            if (sitemapUrls.length > 0) {
                // Replace the homepage as the only seed with actual page URLs
                toVisit.length = 0
                sitemapUrls.forEach(u => {
                    toVisit.push(u)
                    discoveredUrls.add(u)
                })
                console.log(`[DEEP-SCAN] 🗺️  Sitemap seeded ${sitemapUrls.length} pages for ${website.name}`)
            }
        }

        while (toVisit.length > 0 && pagesScanned < maxPages) {
            const pageBatch = toVisit.splice(0, Math.min(CONCURRENT_PAGES, maxPages - pagesScanned))

            await Promise.all(pageBatch.map(async (currentUrl) => {
                if (visited.has(currentUrl) || pagesScanned >= maxPages) return
                visited.add(currentUrl)

                try {
                    const links = await discoverLinksForSite(currentUrl, website.url, siteType, website.id)
                    pagesScanned++

                    console.log(`[DEEP-SCAN] 📄 Page ${pagesScanned}/${maxPages}: ${currentUrl} (${links.length} links)`)

                    // Deduplicate within this page
                    const uniquePageLinks = new Map<string, LinkInfo>()
                    for (const link of links) {
                        if (!discoveredUrls.has(link.url)) {
                            discoveredUrls.add(link.url)
                            uniquePageLinks.set(link.url, link)
                        }
                    }

                    // Check links in this page batch and insert immediately
                    const pageLinksArray = Array.from(uniquePageLinks.values())
                    for (let i = 0; i < pageLinksArray.length; i += BATCH_SIZE) {
                        const batch = pageLinksArray.slice(i, i + BATCH_SIZE)
                        const results = await Promise.allSettled(
                            batch.map(link => checkLinkSmart(link, website.url))
                        )

                        const upsertData: Array<{
                            url: string; sourceUrl: string; linkText: string | null;
                            linkType: string; isWorking: boolean; statusCode: number | null;
                            errorType: string | null;
                        }> = []

                        // Confirmed broken = 404, 410, soft_404, or network error
                        // Unverified (bot-blocked, rate-limited) = isValid:true → NOT counted as broken
                        const CONFIRMED_BROKEN_TYPES = new Set(['404', '410', 'soft_404', 'dns', 'timeout', 'conn_refused', 'ssl_error'])

                        for (let j = 0; j < results.length; j++) {
                            const result = results[j]
                            const link = batch[j]
                            const isValid = result.status === 'fulfilled' ? result.value.isValid : false
                            const statusCode = result.status === 'fulfilled' ? result.value.statusCode : null
                            const errorType = result.status === 'fulfilled' ? result.value.errorType : 'CHECK_FAILED'

                            // Only count as broken if it's a confirmed error type
                            const isConfirmedBroken = !isValid && CONFIRMED_BROKEN_TYPES.has(errorType || '')
                            if (isConfirmedBroken) brokenCount++
                            totalLinksChecked++

                            upsertData.push({
                                url: link.url,
                                sourceUrl: link.sourceUrl,
                                linkText: link.text || null,
                                linkType: link.type === 'internal' ? 'INTERNAL' :
                                    link.type === 'external' ? 'EXTERNAL' :
                                        link.type.toUpperCase(),
                                isWorking: isValid,
                                statusCode,
                                errorType,
                            })
                        }

                        // Insert/update cached links immediately so UI shows live counts
                        if (upsertData.length > 0) {
                            await prisma.cachedLink.createMany({
                                data: upsertData.map(d => ({
                                    websiteId: website.id,
                                    ...d,
                                    lastCheckedAt: new Date(),
                                })),
                                skipDuplicates: true,
                            })
                        }
                    }

                    // Update website stats incrementally so the UI can poll fresh numbers
                    await prisma.website.update({
                        where: { id: website.id },
                        data: {
                            lastScanTotal: totalLinksChecked,
                            lastScanWorking: totalLinksChecked - brokenCount,
                            lastScanBroken: brokenCount,
                            brokenLinksCount: brokenCount,
                            lastScanAt: new Date(),
                        },
                    })

                    // Add internal links to crawl queue
                    for (const link of links) {
                        if (link.type === 'internal') {
                            try {
                                const linkDomain = new URL(link.url).hostname
                                if (linkDomain === baseDomain && !visited.has(link.url)) {
                                    toVisit.push(link.url)
                                }
                            } catch { /* invalid URL */ }
                        }
                    }
                } catch (error) {
                    console.error(`[DEEP-SCAN] Error crawling ${currentUrl}:`, error)
                }
            }))
        }

        console.log(`[DEEP-SCAN] 🔗 Checked ${totalLinksChecked} unique links across ${pagesScanned} pages`)

        // ── Clean up stale cached links (from previous scans, no longer present) ──
        if (discoveredUrls.size > 0) {
            await prisma.cachedLink.deleteMany({
                where: {
                    websiteId: website.id,
                    url: { notIn: Array.from(discoveredUrls) },
                },
            })
        }

        // ── Sync broken links to BrokenLink table ──
        await syncBrokenLinks(website.id)

        // ── Final website stats update ──
        await prisma.website.update({
            where: { id: website.id },
            data: {
                lastScanAt: new Date(),
                lastScanTotal: totalLinksChecked,
                lastScanWorking: totalLinksChecked - brokenCount,
                lastScanBroken: brokenCount,
                brokenLinksCount: brokenCount,
            },
        })

        // ── Dispatch alerts if broken links found ──
        if (brokenCount > 0) {
            const brokenCached = await prisma.cachedLink.findMany({
                where: { websiteId: website.id, isWorking: false },
                select: { url: true, errorType: true },
            })
            await dispatchAlerts(website.user.id, {
                type: 'broken_links',
                websiteName: website.name,
                websiteUrl: website.url,
                websiteId: website.id,
                details: {
                    brokenLinks: brokenCached.map((bl: { url: string; errorType: string | null }) => ({
                        url: bl.url,
                        errorType: bl.errorType || 'unknown',
                    })),
                    timestamp: new Date(),
                },
            }).catch(err => console.error(`[DEEP-SCAN] Dispatch error:`, err))
        }

        console.log(`[DEEP-SCAN] ✅ Complete: ${pagesScanned} pages, ${totalLinksChecked} links cached, ${brokenCount} broken`)

        return {
            websiteId: website.id,
            websiteName: website.name,
            action: 'deep_scan',
            status: `${pagesScanned} pages crawled, ${totalLinksChecked} links cached, ${brokenCount} broken`,
            details: {
                pagesScanned,
                totalLinks: totalLinksChecked,
                brokenCount,
                plan: planTier,
            },
        }

    } catch (error) {
        console.error(`[DEEP-SCAN] Error scanning ${website.name}:`, error)
        return {
            websiteId: website.id,
            websiteName: website.name,
            action: 'deep_scan',
            status: 'ERROR',
            details: { error: error instanceof Error ? error.message : 'Unknown' },
        }
    }
}

/**
 * Run deep scans for all websites that are due (lastDeepScanAt > 12h ago or null).
 */
export async function runScheduledDeepScans(): Promise<MonitorResult[]> {
    const results: MonitorResult[] = []

    const DEEP_SCAN_INTERVAL_MS = 12 * 60 * 60 * 1000 // 12 hours
    const cutoff = new Date(Date.now() - DEEP_SCAN_INTERVAL_MS)

    // Find websites that need a deep scan
    const websites = await prisma.website.findMany({
        where: {
            isActive: true,
            OR: [
                { lastScanAt: null },
                { lastScanAt: { lt: cutoff } },
            ],
        },
        include: {
            user: {
                select: { id: true, planTier: true },
            },
        },
    })

    console.log(`[DEEP-SCAN] Found ${websites.length} websites due for deep scan`)

    for (const website of websites) {
        const planTier = (website.user.planTier || 'FREE') as PlanTier
        const planLimits = PLAN_LIMITS[planTier] || PLAN_LIMITS.FREE

        // Skip plans with no crawl access
        if (planLimits.maxPagesPerCrawl <= 0) {
            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'skipped',
                status: `${planTier} plan has no crawl access`,
            })
            continue
        }

        const result = await runDeepScan(website.id)
        results.push(result)
    }

    return results
}

// ─── Helper: Sync CachedLink → BrokenLink table ─────────

/**
 * Sync broken status from CachedLink into the BrokenLink table.
 * - Mark previously broken links as resolved if now working
 * - Add newly broken links
 */
async function syncBrokenLinks(websiteId: string): Promise<void> {
    // CDN/proxy-injected URLs that should never count as broken links
    const CDN_PATTERNS = [/\/cdn-cgi\//i, /email-protection/i, /email-decode/i, /challenge-platform/i]
    const isCdnUrl = (url: string) => CDN_PATTERNS.some(p => p.test(url))

    // Mark existing cdn-cgi broken links as resolved (clean up old data)
    const existingCdnBroken = await prisma.brokenLink.findMany({
        where: { websiteId, isResolved: false },
        select: { id: true, url: true },
    })
    const cdnIds = existingCdnBroken.filter(b => isCdnUrl(b.url)).map(b => b.id)
    if (cdnIds.length > 0) {
        await prisma.brokenLink.updateMany({
            where: { id: { in: cdnIds } },
            data: { isResolved: true },
        })
    }

    // Get current broken cached links — excluding cdn-cgi URLs
    const brokenCached = (await prisma.cachedLink.findMany({
        where: { websiteId, isWorking: false },
    })).filter((bl: { url: string }) => !isCdnUrl(bl.url))

    // Mark all existing broken links as resolved first
    await prisma.brokenLink.updateMany({
        where: { websiteId, isResolved: false },
        data: { isResolved: true },
    })

    // Re-create broken link records for currently broken links
    if (brokenCached.length > 0) {
        // Check which URLs already have BrokenLink records (to preserve history)
        const existingBroken = await prisma.brokenLink.findMany({
            where: {
                websiteId,
                url: { in: brokenCached.map((bl: { url: string }) => bl.url) },
            },
            select: { id: true, url: true },
        })

        const existingUrls = new Set(existingBroken.map(eb => eb.url))

        // Un-resolve existing broken links that are still broken
        if (existingBroken.length > 0) {
            await prisma.brokenLink.updateMany({
                where: {
                    id: { in: existingBroken.map(eb => eb.id) },
                },
                data: {
                    isResolved: false,
                    lastCheckedAt: new Date(),
                    checkCount: { increment: 1 },
                },
            })
        }

        // Create new broken link records for newly discovered broken links
        const newBroken = brokenCached.filter(bl => !existingUrls.has(bl.url))
        if (newBroken.length > 0) {
            await prisma.brokenLink.createMany({
                data: newBroken.map((bl: { url: string; sourceUrl: string; statusCode: number | null; errorType: string | null }) => ({
                    websiteId,
                    url: bl.url,
                    sourceUrl: bl.sourceUrl,
                    statusCode: bl.statusCode,
                    errorType: bl.errorType,
                })),
            })
        }
    }
}

// ─── Uptime Monitor (unchanged) ─────────────────────────

/**
 * Run uptime checks for all websites that are due, based on plan intervals.
 */
export async function runScheduledUptimeChecks(): Promise<MonitorResult[]> {
    const results: MonitorResult[] = []

    const websites = await prisma.website.findMany({
        where: { isActive: true },
        include: {
            user: {
                select: { id: true, email: true, name: true, planTier: true },
            },
        },
    })

    console.log(`[MONITOR] Found ${websites.length} active websites`)

    for (const website of websites) {
        const planTier = (website.user.planTier || 'FREE') as PlanTier
        const planLimits = PLAN_LIMITS[planTier] || PLAN_LIMITS.FREE
        const checkIntervalMs = planLimits.checkInterval * 60 * 1000

        // Skip if checked within this plan's interval
        if (website.lastCheck) {
            const timeSinceLastCheck = Date.now() - new Date(website.lastCheck).getTime()
            if (timeSinceLastCheck < checkIntervalMs) {
                results.push({
                    websiteId: website.id,
                    websiteName: website.name,
                    action: 'skipped',
                    status: `Checked ${Math.round(timeSinceLastCheck / 1000)}s ago (interval: ${planLimits.checkInterval}min)`,
                })
                continue
            }
        }

        try {
            const check = await checkUptime(website.url, 10000)

            await prisma.uptimeCheck.create({
                data: {
                    websiteId: website.id,
                    isUp: check.isUp,
                    responseTime: check.responseTime,
                    statusCode: check.statusCode || 0,
                    errorMessage: check.errorMessage,
                    checkedAt: new Date(),
                    status: check.isUp ? 'UP' : 'DOWN',
                    executionTime: check.responseTime,
                },
            })

            const previousStatus = website.status

            await prisma.website.update({
                where: { id: website.id },
                data: {
                    lastCheck: new Date(),
                    status: check.isUp ? 'ACTIVE' : 'DOWN',
                    responseTime: check.responseTime,
                    isUp: check.isUp,
                },
            })

            // ─── Downtime detection ───
            if (!check.isUp && previousStatus === 'ACTIVE') {
                console.log(`[MONITOR] 🔴 ${website.name} is DOWN → dispatching alerts`)

                try {
                    await prisma.alertIncident.create({
                        data: {
                            websiteId: website.id,
                            incidentType: 'DOWNTIME',
                            severity: 'HIGH',
                            errorCode: check.statusCode,
                            errorMessage: check.errorMessage || `HTTP ${check.statusCode}`,
                            affectedUrl: website.url,
                            responseTime: check.responseTime,
                            detectedAt: new Date(),
                        },
                    })
                } catch (e) {
                    console.error(`[MONITOR] Failed to create incident:`, e)
                }

                await dispatchAlerts(website.user.id, {
                    type: 'downtime',
                    websiteName: website.name,
                    websiteUrl: website.url,
                    websiteId: website.id,
                    details: {
                        errorMessage: check.errorMessage || undefined,
                        statusCode: check.statusCode,
                        responseTime: check.responseTime,
                        timestamp: new Date(),
                    },
                }).catch(err => console.error(`[MONITOR] Dispatch error:`, err))
            }

            // ─── Recovery detection ───
            if (check.isUp && previousStatus === 'DOWN') {
                console.log(`[MONITOR] 🟢 ${website.name} is RECOVERED → dispatching alerts`)

                const openIncident = await prisma.alertIncident.findFirst({
                    where: {
                        websiteId: website.id,
                        incidentType: 'DOWNTIME',
                        resolvedAt: null,
                    },
                    orderBy: { detectedAt: 'desc' },
                })

                if (openIncident) {
                    const resolvedAt = new Date()
                    const resolutionTimeSeconds = Math.floor(
                        (resolvedAt.getTime() - new Date(openIncident.detectedAt).getTime()) / 1000
                    )
                    await prisma.alertIncident.update({
                        where: { id: openIncident.id },
                        data: { resolvedAt, resolutionTimeSeconds, autoResolved: true },
                    })
                }

                await dispatchAlerts(website.user.id, {
                    type: 'recovery',
                    websiteName: website.name,
                    websiteUrl: website.url,
                    websiteId: website.id,
                    details: {
                        statusCode: check.statusCode,
                        responseTime: check.responseTime,
                        timestamp: new Date(),
                    },
                }).catch(err => console.error(`[MONITOR] Dispatch error:`, err))
            }

            // ─── Slow response detection ───
            if (check.isUp && check.responseTime > 5000) {
                console.log(`[MONITOR] 🟡 ${website.name} is SLOW (${check.responseTime}ms)`)

                await dispatchAlerts(website.user.id, {
                    type: 'slow_response',
                    websiteName: website.name,
                    websiteUrl: website.url,
                    websiteId: website.id,
                    details: {
                        responseTime: check.responseTime,
                        statusCode: check.statusCode,
                        timestamp: new Date(),
                    },
                }).catch(err => console.error(`[MONITOR] Dispatch error:`, err))
            }

            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'uptime',
                status: check.isUp ? 'UP' : 'DOWN',
                details: {
                    statusCode: check.statusCode,
                    responseTime: check.responseTime,
                    plan: planTier,
                    interval: `${planLimits.checkInterval}min`,
                },
            })

        } catch (error) {
            console.error(`[MONITOR] Error checking ${website.name}:`, error)

            await prisma.uptimeCheck.create({
                data: {
                    websiteId: website.id,
                    isUp: false,
                    responseTime: 0,
                    statusCode: 0,
                    errorMessage: error instanceof Error ? error.message : 'Unknown error',
                    checkedAt: new Date(),
                    status: 'DOWN',
                },
            })

            await prisma.website.update({
                where: { id: website.id },
                data: {
                    status: 'DOWN',
                    isUp: false,
                    lastCheck: new Date(),
                },
            })

            results.push({
                websiteId: website.id,
                websiteName: website.name,
                action: 'uptime',
                status: 'ERROR',
                details: { error: error instanceof Error ? error.message : 'Unknown' },
            })
        }
    }

    return results
}
