import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { checkUptime } from '@/lib/monitoring'
import { getRegionalHealth } from '@/lib/monitoring/cdn-check'
import { checkRateLimit } from '@/lib/rate-limiter'

// POST /api/websites/[id]/check-now — full analytics check + Telegram report
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        // Rate limit: 10 check-now scans per minute per user (expensive operation)
        const rl = checkRateLimit(`check-now:${session.userId}`, 10, 60 * 1000)
        if (!rl.allowed) {
            return NextResponse.json(
                { error: 'Too many scan requests. Please wait before scanning again.' },
                { status: 429 }
            )
        }

        const { id } = await params

        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
            include: { user: { select: { planTier: true } } },
        })
        if (!website) return NextResponse.json({ error: 'Website not found' }, { status: 404 })

        // ── 1. Uptime Check ──────────────────────────────────────
        const uptimeResult = await checkUptime(website.url)

        const uptimeCheck = await prisma.uptimeCheck.create({
            data: {
                websiteId: website.id,
                isUp: uptimeResult.isUp,
                statusCode: uptimeResult.statusCode,
                responseTime: uptimeResult.responseTime,
                errorMessage: uptimeResult.errorMessage,
            },
        })

        // Handle incidents
        if (!uptimeResult.isUp) {
            const lastCheck = await prisma.uptimeCheck.findFirst({
                where: { websiteId: website.id, id: { not: uptimeCheck.id } },
                orderBy: { checkedAt: 'desc' },
            })
            if (lastCheck?.isUp) {
                await prisma.incident.create({
                    data: { websiteId: website.id, status: 'OPEN', incidentType: 'DOWNTIME' },
                })
            }
        } else {
            const activeIncident = await prisma.incident.findFirst({
                where: { websiteId: website.id, status: 'OPEN' },
                orderBy: { startedAt: 'desc' },
            })
            if (activeIncident) {
                const duration = Math.floor((Date.now() - new Date(activeIncident.startedAt).getTime()) / 1000)
                await prisma.incident.update({
                    where: { id: activeIncident.id },
                    data: { status: 'RESOLVED', duration },
                })
            }
        }

        // ── 2. Gather all analytics in parallel ──────────────────
        const [brokenLinks, sslCheck, dnsCheck, uptimeHistory, cdnRegions] = await Promise.all([
            // Real BrokenLink model with all fields
            prisma.brokenLink.findMany({
                where: { websiteId: website.id, isResolved: false },
                select: {
                    url: true,
                    sourceUrl: true,
                    statusCode: true,
                    errorType: true,
                    discoveredAt: true,
                    lastCheckedAt: true,
                },
                orderBy: { discoveredAt: 'desc' },
                take: 15,
            }),
            // SSL — try to get from DB, fallback gracefully
            (prisma as any).sSLCheck?.findFirst({
                where: { websiteId: website.id },
                orderBy: { checkedAt: 'desc' },
            }).catch(() => null),
            // DNS
            (prisma as any).dNSCheck?.findFirst({
                where: { websiteId: website.id },
                orderBy: { checkedAt: 'desc' },
            }).catch(() => null),
            // 24h uptime history
            prisma.uptimeCheck.findMany({
                where: {
                    websiteId: website.id,
                    checkedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
                },
                select: { isUp: true, responseTime: true },
            }),
            // CDN regional health (best-effort, won't throw)
            getRegionalHealth(website.id).catch(() => []),
        ])

        // Uptime stats
        const uptime24h = uptimeHistory.length > 0
            ? Math.round((uptimeHistory.filter((c: { isUp: boolean }) => c.isUp).length / uptimeHistory.length) * 100)
            : null
        const avgResponse24h = uptimeHistory.length > 0
            ? Math.round(uptimeHistory.reduce((a: number, c: { responseTime: number }) => a + (c.responseTime || 0), 0) / uptimeHistory.length)
            : null

        // ── 3. Find Telegram alert configs ───────────────────────
        const alertConfigs = await prisma.alertConfig.findMany({
            where: {
                userId: session.userId,
                isEnabled: true,
                channel: 'TELEGRAM',
                OR: [{ websiteId: website.id }, { websiteId: null }],
            },
        })

        // ── 4. Send rich Telegram report ─────────────────────────
        const dashboardLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/websites/${website.id}`

        let telegramsSent = 0
        for (const config of alertConfigs) {
            const sent = await sendDetailedTelegramReport(config.destination, {
                websiteName: website.name,
                websiteUrl: website.url,
                dashboardLink,
                isUp: uptimeResult.isUp,
                statusCode: uptimeResult.statusCode,
                responseTime: uptimeResult.responseTime,
                errorMessage: uptimeResult.errorMessage,
                uptime24h,
                avgResponse24h,
                brokenLinks: brokenLinks.map(l => ({
                    url: l.url,
                    sourceUrl: l.sourceUrl,
                    statusCode: l.statusCode,
                    errorType: l.errorType,
                    discoveredAt: l.discoveredAt,
                    lastCheckedAt: l.lastCheckedAt,
                })),
                ssl: sslCheck ?? null,
                dns: dnsCheck ?? null,
                cdnRegions: cdnRegions as Array<{ regionId: string; isUp: boolean; responseTime: number | null; country?: string }>,
            })
            if (sent) telegramsSent++
        }

        return NextResponse.json({
            isUp: uptimeResult.isUp,
            responseTime: uptimeResult.responseTime,
            statusCode: uptimeResult.statusCode,
            brokenLinksCount: brokenLinks.length,
            uptime24h,
            telegramsSent,
            alertConfigsFound: alertConfigs.length,
        })

    } catch (error) {
        console.error('[CHECK-NOW]', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// ────────────────────────────────────────────────────────────
// Full detailed Telegram analytics report
// ────────────────────────────────────────────────────────────
async function sendDetailedTelegramReport(destination: string, data: {
    websiteName: string
    websiteUrl: string
    dashboardLink: string
    isUp: boolean
    statusCode: number | null
    responseTime: number
    errorMessage: string | null
    uptime24h: number | null
    avgResponse24h: number | null
    brokenLinks: Array<{
        url: string
        sourceUrl: string | null
        statusCode: number | null
        errorType: string | null
        discoveredAt: Date | null
        lastCheckedAt: Date | null
    }>
    ssl: any
    dns: any
    cdnRegions: Array<{ regionId: string; isUp: boolean; responseTime: number | null; country?: string }>
}): Promise<boolean> {
    try {
        let botToken: string, chatId: string
        if (destination.includes('|')) {
            const parts = destination.split('|')
            botToken = parts[0]; chatId = parts[1]
        } else {
            botToken = process.env.TELEGRAM_BOT_TOKEN || ''
            chatId = destination
        }
        if (!botToken || !chatId) return false

        // MarkdownV2 escape
        const esc = (s: string | null | undefined) =>
            (s || '').replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&')

        const ts = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true })

        // Response time grade
        const rtGrade = (ms: number) =>
            ms < 300 ? '🟢 Excellent' : ms < 800 ? '🟡 Good' : ms < 2000 ? '🟠 Acceptable' : '🔴 Slow'

        // Error type → human readable + who to contact
        const errorExplain = (errorType: string | null, statusCode: number | null): { what: string; contact: string } => {
            const code = statusCode || 0
            if (errorType === 'TIMEOUT') return { what: 'Request timed out — server too slow', contact: 'Contact: Server/Hosting team or DevOps' }
            if (errorType === 'DNS_ERROR' || errorType === 'ENOTFOUND') return { what: 'Domain not found — DNS/domain issue', contact: 'Contact: Domain registrar or DNS provider' }
            if (errorType === 'SSL_ERROR' || errorType === 'CERT_ERROR') return { what: 'SSL certificate error', contact: 'Contact: SSL provider or Hosting team' }
            if (errorType === 'REDIRECT_LOOP') return { what: 'Redirect loop detected', contact: 'Contact: Web developer to fix redirect config' }
            if (code === 404) return { what: 'Page not found \\(404\\)', contact: 'Contact: Content/Web team to fix or remove link' }
            if (code === 403) return { what: 'Access forbidden \\(403\\)', contact: 'Contact: Server admin for permissions' }
            if (code === 401) return { what: 'Requires authentication \\(401\\)', contact: 'Contact: Developer to check auth config' }
            if (code === 429) return { what: 'Rate limited \\(429\\)', contact: 'Contact: DevOps to whitelist crawler IP' }
            if (code === 500) return { what: 'Server error \\(500\\)', contact: 'Contact: Backend developer or Hosting support' }
            if (code === 502 || code === 503) return { what: `Gateway/Service error \\(${code}\\)`, contact: 'Contact: Hosting support immediately' }
            if (code === 301 || code === 302) return { what: 'Redirect \\(may be a chain\\)', contact: 'Contact: Developer to update link in CMS' }
            if (code >= 400) return { what: `HTTP ${code} error`, contact: 'Contact: Web developer to investigate' }
            return { what: errorType || 'Unknown error', contact: 'Contact: Web developer' }
        }

        const lines: string[] = []

        // ── Header ──
        lines.push(`🔍 *Full Analytics Report*`)
        lines.push(`🕐 ${esc(ts)}`)
        lines.push(``)

        // ── Uptime Status ──
        const statusEmoji = data.isUp ? '🟢' : '🔴'
        lines.push(`${statusEmoji} *${esc(data.websiteName)}* — ${data.isUp ? 'ONLINE' : 'OFFLINE'}`)
        lines.push(`🌐 ${esc(data.websiteUrl)}`)
        lines.push(``)

        // ── Performance ──
        lines.push(`*━━━ PERFORMANCE ━━━*`)
        lines.push(`⏱ Response Time: \`${data.responseTime}ms\` — ${esc(rtGrade(data.responseTime))}`)
        if (data.avgResponse24h) lines.push(`📊 Avg 24h: \`${data.avgResponse24h}ms\``)
        if (data.statusCode) lines.push(`📡 HTTP Status: \`${data.statusCode}\``)
        if (data.uptime24h !== null) lines.push(`📈 Uptime \\(24h\\): \`${data.uptime24h}%\`${data.uptime24h < 95 ? ' ⚠️ Below threshold' : ' ✅'}`)
        if (!data.isUp && data.errorMessage) lines.push(`❗ Error: ${esc(data.errorMessage)}`)
        lines.push(``)

        // ── CDN / Regional Health ──
        if (data.cdnRegions.length > 0) {
            lines.push(`*━━━ REGIONAL HEALTH \\(CDN\\) ━━━*`)
            data.cdnRegions.slice(0, 8).forEach(r => {
                const rEmoji = r.isUp ? '🟢' : '🔴'
                const rt = r.responseTime ? ` \`${r.responseTime}ms\`` : ''
                lines.push(`${rEmoji} ${esc(r.regionId.toUpperCase().replace('-', ' '))}${rt}`)
            })
            const upCount = data.cdnRegions.filter(r => r.isUp).length
            lines.push(`📍 ${upCount}/${data.cdnRegions.length} regions operational`)
            lines.push(``)
        }

        // ── Security ──
        lines.push(`*━━━ SECURITY ━━━*`)
        if (data.ssl) {
            const sslValid = data.ssl.isValid || data.ssl.valid
            const days = data.ssl.daysUntilExpiry ?? data.ssl.daysRemaining ?? null
            const issuer = data.ssl.issuer || null
            lines.push(`🔒 SSL Certificate: ${sslValid ? '✅ Valid' : '❌ INVALID \\— Urgent action needed'}`)
            if (days !== null) lines.push(`   ↳ Expires in: \`${days} days\`${days < 14 ? ' ⚠️ Renew soon\\!' : days < 30 ? ' 🟡 Plan renewal' : ''}`)
            if (issuer) lines.push(`   ↳ Issued by: ${esc(issuer)}`)
            if (!sslValid) lines.push(`   ↳ 📞 Contact: SSL/TLS provider or Hosting support`)
        } else {
            lines.push(`🔒 SSL: ℹ️ Run a full scan to check SSL`)
        }

        if (data.dns) {
            const dnsOk = !data.dns.hasMismatch
            lines.push(`🌐 DNS: ${dnsOk ? '✅ Configured correctly' : '⚠️ Mismatch detected'}`)
            if (!dnsOk) lines.push(`   ↳ 📞 Contact: Domain registrar or DNS manager`)
        } else {
            lines.push(`🌐 DNS: ℹ️ Run a full scan to check DNS`)
        }
        lines.push(``)

        // ── Broken Links ──
        lines.push(`*━━━ BROKEN LINKS ━━━*`)
        if (data.brokenLinks.length === 0) {
            lines.push(`🔗 ✅ No broken links detected`)
        } else {
            lines.push(`🔗 ❌ *${data.brokenLinks.length} broken link${data.brokenLinks.length > 1 ? 's' : ''} found*`)
            lines.push(``)

            data.brokenLinks.slice(0, 8).forEach((link, i) => {
                const exp = errorExplain(link.errorType, link.statusCode)
                const shortUrl = link.url.length > 50 ? link.url.slice(0, 48) + '…' : link.url
                const shortSrc = link.sourceUrl
                    ? (link.sourceUrl.length > 40 ? '…' + link.sourceUrl.slice(-37) : link.sourceUrl)
                    : null

                lines.push(`*${i + 1}\\. Broken Link*`)
                lines.push(`   🔴 URL: \`${esc(shortUrl)}\``)
                lines.push(`   ❗ Error: ${esc(exp.what)}`)
                if (link.statusCode) lines.push(`   📡 Code: \`${link.statusCode}\``)
                if (shortSrc) lines.push(`   📄 Found on: ${esc(shortSrc)}`)
                lines.push(`   ${esc(exp.contact)}`)
                lines.push(``)
            })

            if (data.brokenLinks.length > 8) {
                lines.push(`_…and ${data.brokenLinks.length - 8} more\\. View all in dashboard_`)
                lines.push(``)
            }
        }

        // ── Action Required ──
        const actions: string[] = []
        if (!data.isUp) {
            actions.push(`🔴 *SITE DOWN* — Restart server immediately`)
            actions.push(`   📞 Contact: Hosting provider support`)
        }
        if (data.responseTime > 3000) {
            actions.push(`🐢 *Very slow response* \\(${data.responseTime}ms\\)`)
            actions.push(`   📞 Contact: DevOps/SRE team — check server load, enable caching`)
        }
        if (data.ssl && !(data.ssl.isValid || data.ssl.valid)) {
            actions.push(`🔒 *SSL Certificate INVALID*`)
            actions.push(`   📞 Contact: Hosting team or Let's Encrypt support`)
        }
        const sslDays = data.ssl?.daysUntilExpiry ?? data.ssl?.daysRemaining ?? null
        if (sslDays !== null && sslDays < 14) {
            actions.push(`⏰ *SSL expires in ${sslDays} days* — Renew immediately`)
            actions.push(`   📞 Contact: SSL provider or Hosting support`)
        }
        if (data.cdnRegions.length > 0 && data.cdnRegions.some(r => !r.isUp)) {
            const downRegions = data.cdnRegions.filter(r => !r.isUp).map(r => r.regionId).join(', ')
            actions.push(`🌍 *CDN issues in:* ${esc(downRegions)}`)
            actions.push(`   📞 Contact: CDN provider \\(Cloudflare/Fastly\\)`)
        }

        if (actions.length > 0) {
            lines.push(`*━━━ ACTION REQUIRED ━━━*`)
            actions.forEach(a => lines.push(a))
            lines.push(``)
        } else if (data.brokenLinks.length === 0) {
            lines.push(`*━━━ STATUS ━━━*`)
            lines.push(`✅ *Everything looks healthy\\!*`)
            lines.push(``)
        }

        // ── Footer ──
        lines.push(`[📊 Open Dashboard ↗](${data.dashboardLink})`)

        const message = lines.join('\n')

        const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: message,
                parse_mode: 'MarkdownV2',
                disable_web_page_preview: true,
            }),
        })
        const json = await res.json() as { ok: boolean; description?: string }
        if (!json.ok) {
            console.error(`[CHECK-NOW:TG] ${json.description}`)
            // Try plain text fallback  
            await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: `📊 Analytics Report — ${data.websiteName}\n${data.isUp ? '✅ Online' : '❌ OFFLINE'}\nResponse: ${data.responseTime}ms\nBroken Links: ${data.brokenLinks.length}\nUptime 24h: ${data.uptime24h ?? 'N/A'}%\n\nDashboard: ${data.dashboardLink}`,
                }),
            })
        }
        return true
    } catch (err) {
        console.error('[CHECK-NOW:TG]', err)
        return false
    }
}
