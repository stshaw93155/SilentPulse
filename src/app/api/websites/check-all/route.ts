import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { checkUptime } from '@/lib/monitoring'

/**
 * POST /api/websites/check-all
 * Checks every website and sends one rich, consolidated Telegram report.
 */
export async function POST(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const websites = await prisma.website.findMany({
            where: { userId: session.userId },
            select: { id: true, name: true, url: true },
        })

        if (websites.length === 0) {
            return NextResponse.json({ message: 'No websites to check', summary: [] })
        }

        const alertConfigs = await prisma.alertConfig.findMany({
            where: { userId: session.userId, isEnabled: true, channel: 'TELEGRAM' },
        })

        // ── Check all sites + fetch broken links in parallel ────────
        const siteStats = await Promise.all(
            websites.map(async (website) => {
                const [uptimeResult, brokenLinks] = await Promise.all([
                    checkUptime(website.url),
                    prisma.brokenLink.findMany({
                        where: { websiteId: website.id, isResolved: false },
                        select: { url: true, statusCode: true, errorType: true, sourceUrl: true },
                        take: 5,
                        orderBy: { discoveredAt: 'desc' },
                    }),
                ])

                // Save uptime check
                await prisma.uptimeCheck.create({
                    data: {
                        websiteId: website.id,
                        isUp: uptimeResult.isUp,
                        statusCode: uptimeResult.statusCode,
                        responseTime: uptimeResult.responseTime,
                        errorMessage: uptimeResult.errorMessage,
                    },
                })

                return {
                    id: website.id,
                    name: website.name,
                    url: website.url,
                    isUp: uptimeResult.isUp,
                    responseTime: uptimeResult.responseTime,
                    statusCode: uptimeResult.statusCode,
                    errorMessage: uptimeResult.errorMessage,
                    brokenLinks,
                }
            })
        )

        // ── Summary numbers ─────────────────────────────────────────
        const sitesUp = siteStats.filter(s => s.isUp).length
        const sitesDown = siteStats.filter(s => !s.isUp).length
        const totalBrokenLinks = siteStats.reduce((acc, s) => acc + s.brokenLinks.length, 0)
        const avgResponse = siteStats.length > 0
            ? Math.round(siteStats.reduce((acc, s) => acc + s.responseTime, 0) / siteStats.length)
            : 0

        // ── Format + send Telegram ──────────────────────────────────
        const dashboardLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`
        const ts = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true })

        const esc = (s: string | null | undefined) =>
            (s || '').replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&')

        const rtGrade = (ms: number) =>
            ms < 300 ? '🟢 Excellent' : ms < 800 ? '🟡 Good' : ms < 2000 ? '🟠 Acceptable' : '🔴 Slow'

        const errorLabel = (errorType: string | null, statusCode: number | null): string => {
            const code = statusCode || 0
            if (errorType === 'TIMEOUT') return 'Timeout'
            if (errorType === 'DNS_ERROR' || errorType === 'ENOTFOUND') return 'DNS Error'
            if (errorType === 'SSL_ERROR') return 'SSL Error'
            if (code === 404) return '404 Not Found'
            if (code === 403) return '403 Forbidden'
            if (code === 500) return '500 Server Error'
            if (code === 502 || code === 503) return `${code} Gateway Error`
            if (code >= 400) return `HTTP ${code}`
            return errorType || 'Unknown'
        }

        const overallEmoji = sitesDown === 0 ? '✅' : sitesDown === websites.length ? '🔴' : '⚠️'
        const overallStatus = sitesDown === 0 ? 'All systems operational' : `${sitesDown} site${sitesDown > 1 ? 's' : ''} DOWN`

        const lines: string[] = [
            `📊 *Full Scan Report* — ${esc(ts)}`,
            ``,
            `${overallEmoji} *${esc(overallStatus)}*`,
            ``,
            `*━━━ SUMMARY ━━━*`,
            `🟢 Up: \`${sitesUp}/${websites.length}\``,
            sitesDown > 0 ? `🔴 Down: \`${sitesDown}\`` : '',
            `⏱ Avg Response: \`${avgResponse}ms\` — ${esc(rtGrade(avgResponse))}`,
            totalBrokenLinks > 0 ? `🔗 Total Broken Links: \`${totalBrokenLinks}\`` : `🔗 Broken Links: ✅ None`,
            ``,
        ].filter(l => l !== '')

        // ── Per-site details ────────────────────────────────────────
        lines.push(`*━━━ SITE DETAILS ━━━*`)
        lines.push(``)

        for (const s of siteStats) {
            const icon = s.isUp ? '🟢' : '🔴'
            const nameShort = s.name.length > 22 ? s.name.slice(0, 20) + '…' : s.name
            lines.push(`${icon} *${esc(nameShort)}*`)
            lines.push(`   🌐 ${esc(s.url)}`)
            lines.push(`   ⏱ Response: \`${s.responseTime}ms\` — ${esc(rtGrade(s.responseTime))}`)
            if (s.statusCode) lines.push(`   📡 HTTP: \`${s.statusCode}\``)
            if (!s.isUp && s.errorMessage) lines.push(`   ❗ ${esc(s.errorMessage)}`)

            if (s.brokenLinks.length === 0) {
                lines.push(`   🔗 Broken Links: ✅ None`)
            } else {
                lines.push(`   🔗 *${s.brokenLinks.length} broken link${s.brokenLinks.length > 1 ? 's' : ''}:*`)
                s.brokenLinks.slice(0, 3).forEach(l => {
                    const shortUrl = l.url.length > 45 ? l.url.slice(0, 42) + '…' : l.url
                    const label = errorLabel(l.errorType, l.statusCode)
                    lines.push(`      • \`${esc(shortUrl)}\``)
                    lines.push(`        ↳ ${esc(label)}`)
                })
                if (s.brokenLinks.length > 3) {
                    lines.push(`      \\+${s.brokenLinks.length - 3} more`)
                }
            }
            lines.push(``)
        }

        // ── Action items ────────────────────────────────────────────
        const actions: string[] = []
        siteStats.filter(s => !s.isUp).forEach(s => {
            actions.push(`🔴 *${esc(s.name)}* is DOWN — Check hosting immediately`)
            actions.push(`   📞 Contact: Hosting provider support`)
        })
        siteStats.filter(s => s.responseTime > 3000).forEach(s => {
            actions.push(`🐢 *${esc(s.name)}* response > 3s — Check server load`)
            actions.push(`   📞 Contact: DevOps or backend developer`)
        })
        const brokenSites = siteStats.filter(s => s.brokenLinks.length > 0)
        if (brokenSites.length > 0) {
            brokenSites.forEach(s => {
                actions.push(`🔗 *${esc(s.name)}* — Fix ${s.brokenLinks.length} broken link${s.brokenLinks.length > 1 ? 's' : ''}`)
                actions.push(`   📞 Contact: Content/Web team to update links in CMS`)
            })
        }

        if (actions.length > 0) {
            lines.push(`*━━━ ACTION REQUIRED ━━━*`)
            actions.forEach(a => lines.push(a))
            lines.push(``)
        }

        lines.push(`[📊 Open Dashboard ↗](${dashboardLink})`)

        const message = lines.join('\n')

        let telegramsSent = 0
        for (const config of alertConfigs) {
            let botToken: string, chatId: string
            if (config.destination.includes('|')) {
                const parts = config.destination.split('|')
                botToken = parts[0]; chatId = parts[1]
            } else {
                botToken = process.env.TELEGRAM_BOT_TOKEN || ''
                chatId = config.destination
            }
            if (!botToken || !chatId) continue

            const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: 'MarkdownV2', disable_web_page_preview: true }),
            })
            const json = await res.json() as { ok: boolean; description?: string }
            if (json.ok) {
                telegramsSent++
            } else {
                // Plain text fallback
                console.warn('[CHECK-ALL:TG] MarkdownV2 failed, sending plain text:', json.description)
                const plainRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        chat_id: chatId,
                        text: `📊 Full Scan Report — ${ts}\n\n${overallStatus}\n\nSites checked: ${websites.length}\nUp: ${sitesUp} | Down: ${sitesDown}\nAvg Response: ${avgResponse}ms\nTotal Broken Links: ${totalBrokenLinks}\n\nDashboard: ${dashboardLink}`,
                    }),
                })
                const plainJson = await plainRes.json() as { ok: boolean }
                if (plainJson.ok) telegramsSent++
            }
        }

        return NextResponse.json({
            sitesChecked: websites.length,
            sitesUp,
            sitesDown,
            totalBrokenLinks,
            avgResponseTime: avgResponse,
            telegramsSent,
            summary: siteStats.map(s => ({ name: s.name, isUp: s.isUp, responseTime: s.responseTime, brokenLinksCount: s.brokenLinks.length })),
        })
    } catch (error) {
        console.error('[CHECK-ALL]', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
