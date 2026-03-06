/**
 * Alert Channel Handlers
 * Delivers alerts to Email, Slack, Discord, and Webhook destinations
 */

import { sendAlertEmail, type AlertEmailData } from '@/lib/email'

export interface AlertPayload {
    type: 'downtime' | 'recovery' | 'slow_response' | 'broken_links' | 'ssl_expiry' | 'dns_mismatch' | 'apdex_low'
    websiteName: string
    websiteUrl: string
    dashboardLink: string
    details: {
        errorMessage?: string
        responseTime?: number
        statusCode?: number | null
        uptime?: number
        brokenLinks?: Array<{ url: string; errorType: string }>
        daysRemaining?: number
        apdexScore?: number
        timestamp: Date
    }
}

// ─── Email Channel ───────────────────────────────────────

export async function sendEmailAlert(
    destination: string,
    payload: AlertPayload
): Promise<boolean> {
    try {
        const emailData: AlertEmailData = {
            type: payload.type as AlertEmailData['type'],
            websiteName: payload.websiteName,
            websiteUrl: payload.websiteUrl,
            userEmail: destination,
            details: payload.details,
            dashboardLink: payload.dashboardLink,
        }

        return await sendAlertEmail(emailData)
    } catch (error) {
        console.error(`[ALERT:EMAIL] Failed to send to ${destination}:`, error)
        return false
    }
}

// ─── Slack Channel ───────────────────────────────────────

export async function sendSlackAlert(
    webhookUrl: string,
    payload: AlertPayload
): Promise<boolean> {
    try {
        const emoji = payload.type === 'recovery' ? '✅' : payload.type === 'broken_links' ? '🔗' : '🚨'
        const color = payload.type === 'recovery' ? '#A3FF3F' : payload.type === 'broken_links' ? '#f59e0b' : '#ef4444'

        const blocks: any[] = [
            {
                type: 'header',
                text: {
                    type: 'plain_text',
                    text: `${emoji} ${getAlertTitle(payload)}`,
                },
            },
            {
                type: 'section',
                fields: [
                    { type: 'mrkdwn', text: `*Website:*\n${payload.websiteName}` },
                    { type: 'mrkdwn', text: `*URL:*\n${payload.websiteUrl}` },
                ],
            },
        ]

        // Add details based on type
        if (payload.type === 'downtime' && payload.details.errorMessage) {
            blocks.push({
                type: 'section',
                text: { type: 'mrkdwn', text: `*Error:* ${payload.details.errorMessage}` },
            })
        }

        if (payload.type === 'broken_links' && payload.details.brokenLinks) {
            const linkList = payload.details.brokenLinks
                .slice(0, 5)
                .map(l => `• \`${l.url}\` — ${l.errorType}`)
                .join('\n')
            blocks.push({
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: `*Broken Links (${payload.details.brokenLinks.length}):*\n${linkList}`,
                },
            })
        }

        if (payload.details.statusCode) {
            blocks.push({
                type: 'context',
                elements: [{ type: 'mrkdwn', text: `HTTP ${payload.details.statusCode} • ${new Date().toUTCString()}` }],
            })
        }

        blocks.push({
            type: 'actions',
            elements: [
                {
                    type: 'button',
                    text: { type: 'plain_text', text: 'View Dashboard' },
                    url: payload.dashboardLink,
                },
            ],
        })

        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                attachments: [{ color, blocks }],
            }),
        })

        if (!response.ok) {
            console.error(`[ALERT:SLACK] Webhook returned ${response.status}`)
            return false
        }

        console.log(`[ALERT:SLACK] ✅ Sent to webhook`)
        return true
    } catch (error) {
        console.error(`[ALERT:SLACK] Failed:`, error)
        return false
    }
}

// ─── Discord Channel ─────────────────────────────────────

export async function sendDiscordAlert(
    webhookUrl: string,
    payload: AlertPayload
): Promise<boolean> {
    try {
        // Color integers per type (Discord uses decimal)
        const colorMap: Record<string, number> = {
            downtime: 0xEF4444, // red
            recovery: 0x22C55E, // green
            slow_response: 0xF59E0B, // amber
            broken_links: 0xF97316, // orange
            ssl_expiry: 0x8B5CF6, // purple
            dns_mismatch: 0xEC4899, // pink
            apdex_low: 0x3B82F6, // blue
        }
        const color = colorMap[payload.type] ?? 0x94A3B8

        const emojiMap: Record<string, string> = {
            downtime: '🔴',
            recovery: '🟢',
            slow_response: '🟡',
            broken_links: '🔗',
            ssl_expiry: '🔒',
            dns_mismatch: '⚠️',
            apdex_low: '📉',
        }
        const emoji = emojiMap[payload.type] ?? '📢'
        const ts = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })

        // ── Core fields ──────────────────────────────────
        const fields: Array<{ name: string; value: string; inline?: boolean }> = [
            { name: '🌐 Website', value: `[${payload.websiteName}](${payload.websiteUrl})`, inline: true },
            { name: '🕐 Time (IST)', value: ts, inline: true },
        ]

        if (payload.details.statusCode) fields.push({ name: '📡 HTTP Status', value: `\`${payload.details.statusCode}\``, inline: true })
        if (payload.details.responseTime) fields.push({ name: '⚡ Response Time', value: `${payload.details.responseTime}ms`, inline: true })
        if (payload.details.daysRemaining !== undefined) fields.push({ name: '📅 SSL Days Left', value: `${payload.details.daysRemaining}`, inline: true })
        if (payload.details.apdexScore !== undefined) fields.push({ name: '📊 Apdex Score', value: `${payload.details.apdexScore}`, inline: true })
        if (payload.details.errorMessage) fields.push({ name: '❌ Error', value: `\`\`\`${payload.details.errorMessage.slice(0, 200)}\`\`\``, inline: false })

        // ── Broken links ──────────────────────────────────
        if (payload.type === 'broken_links' && payload.details.brokenLinks && payload.details.brokenLinks.length > 0) {
            const list = payload.details.brokenLinks
                .slice(0, 5)
                .map(l => `• \`${l.url.slice(0, 60)}\` — ${l.errorType}`)
                .join('\n')
            const extra = payload.details.brokenLinks.length > 5
                ? `\n…and **${payload.details.brokenLinks.length - 5}** more on dashboard` : ''
            fields.push({ name: `🔗 Broken Links (${payload.details.brokenLinks.length})`, value: list + extra, inline: false })
        }

        // ── Resolution guide ─────────────────────────────
        const resolutionMap: Record<string, { steps: string[]; contact: string }> = {
            downtime: {
                steps: ['1. Check your hosting provider status page', '2. SSH in and check nginx/apache logs', '3. Verify disk/memory is not full', '4. Restart the web server if needed'],
                contact: 'Your hosting provider or server admin',
            },
            slow_response: {
                steps: ['1. Check server CPU/memory usage', '2. Look for slow database queries', '3. Enable caching (Redis/CDN)', '4. Check for traffic spikes'],
                contact: 'Your backend developer or DevOps team',
            },
            broken_links: {
                steps: ['1. Log in to your CMS/website builder', '2. Fix or remove each broken URL', '3. Set up 301 redirects for moved pages', '4. Re-run a scan to confirm fixes'],
                contact: 'Your content manager or web developer',
            },
            ssl_expiry: {
                steps: ['1. Log in to your hosting control panel', '2. Renew your SSL certificate ASAP', '3. For Let\'s Encrypt: run `certbot renew`', '4. Verify with an SSL checker tool'],
                contact: 'Your hosting provider or domain registrar',
            },
            dns_mismatch: {
                steps: ['1. Log in to your DNS provider (Cloudflare/GoDaddy)', '2. Compare A records with expected IPs', '3. Revert unauthorized DNS changes', '4. Enable DNSSEC if available'],
                contact: 'Your DNS provider or security team',
            },
            apdex_low: {
                steps: ['1. Identify slow endpoints using APM tools', '2. Optimize database queries and add indexes', '3. Enable response caching for heavy pages', '4. Consider scaling up server resources'],
                contact: 'Your backend developer or performance engineer',
            },
            recovery: {
                steps: ['No action needed — your site has recovered automatically.'],
                contact: '',
            },
        }

        const guide = resolutionMap[payload.type]
        if (guide && payload.type !== 'recovery') {
            fields.push({
                name: '📋 How to resolve',
                value: guide.steps.join('\n'),
                inline: false,
            })
            if (guide.contact) {
                fields.push({ name: '👤 Who to contact', value: guide.contact, inline: false })
            }
        }

        // ── Send ─────────────────────────────────────────
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: 'SilentPulse Monitor',
                avatar_url: 'https://cdn-icons-png.flaticon.com/512/2991/2991148.png',
                embeds: [
                    {
                        title: `${emoji} ${getAlertTitle(payload)}`,
                        url: payload.dashboardLink,
                        color,
                        fields,
                        timestamp: new Date().toISOString(),
                        footer: {
                            text: 'SilentPulse Monitoring · Click title to open dashboard',
                        },
                        author: {
                            name: payload.websiteName,
                            url: payload.websiteUrl,
                        },
                    },
                ],
                components: [
                    {
                        type: 1, // action row
                        components: [
                            {
                                type: 2, // button
                                style: 5, // link
                                label: '📊 Open Dashboard',
                                url: payload.dashboardLink,
                            },
                        ],
                    },
                ],
            }),
        })

        if (!response.ok) {
            const body = await response.text()
            console.error(`[ALERT:DISCORD] Webhook returned ${response.status}: ${body}`)
            return false
        }

        console.log(`[ALERT:DISCORD] ✅ Sent rich embed for ${payload.type} on ${payload.websiteName}`)
        return true
    } catch (error) {
        console.error(`[ALERT:DISCORD] Failed:`, error)
        return false
    }
}


// ─── Generic Webhook Channel ─────────────────────────────

export async function sendWebhookAlert(
    webhookUrl: string,
    payload: AlertPayload
): Promise<boolean> {
    try {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-SilentPulse-Event': payload.type,
            },
            body: JSON.stringify({
                event: payload.type,
                website: {
                    name: payload.websiteName,
                    url: payload.websiteUrl,
                },
                details: {
                    errorMessage: payload.details.errorMessage || null,
                    statusCode: payload.details.statusCode || null,
                    responseTime: payload.details.responseTime || null,
                    uptime: payload.details.uptime || null,
                    brokenLinksCount: payload.details.brokenLinks?.length || 0,
                    brokenLinks: payload.details.brokenLinks || [],
                },
                timestamp: payload.details.timestamp.toISOString(),
                dashboardLink: payload.dashboardLink,
            }),
        })

        if (!response.ok) {
            console.error(`[ALERT:WEBHOOK] ${webhookUrl} returned ${response.status}`)
            return false
        }

        console.log(`[ALERT:WEBHOOK] ✅ Sent to ${webhookUrl}`)
        return true
    } catch (error) {
        console.error(`[ALERT:WEBHOOK] Failed:`, error)
        return false
    }
}

// ─── Telegram Channel ────────────────────────────────────
/**
 * destination: just a Chat ID (e.g. "-1001234567890" or "@mychannel")
 * Bot token comes from TELEGRAM_BOT_TOKEN env var (platform bot).
 * Legacy format "BOT_TOKEN|CHAT_ID" is still supported for custom bots.
 */
export async function sendTelegramAlert(
    destination: string,
    payload: AlertPayload
): Promise<boolean> {
    try {
        let botToken: string
        let chatId: string

        if (destination.includes('|')) {
            // Legacy: custom bot token provided explicitly
            const parts = destination.split('|')
            botToken = parts[0]
            chatId = parts[1]
        } else {
            // New: use platform bot token from env
            botToken = process.env.TELEGRAM_BOT_TOKEN || ''
            chatId = destination
        }

        if (!botToken) {
            console.error('[ALERT:TELEGRAM] No bot token — set TELEGRAM_BOT_TOKEN in env')
            return false
        }
        if (!chatId) {
            console.error('[ALERT:TELEGRAM] No chat ID provided')
            return false
        }

        const emoji = {
            downtime: '🔴',
            recovery: '🟢',
            slow_response: '🟡',
            broken_links: '🔗',
            ssl_expiry: '🔒',
            dns_mismatch: '⚠️',
            apdex_low: '📉',
        }[payload.type] || '📢'

        const title = getAlertTitle(payload)
        const ts = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })

        // ── Build resolution guide based on type ──
        let resolution = ''
        let whoToContact = ''

        switch (payload.type) {
            case 'downtime':
                resolution = [
                    '1\. Check your hosting provider status page',
                    '2\. SSH into the server and check nginx/apache logs',
                    '3\. Verify the server is not out of disk/memory',
                    '4\. Restart the web server service if needed',
                ].join('\n')
                whoToContact = '👤 *Contact:* Your hosting provider support or server admin'
                break
            case 'recovery':
                resolution = 'No action needed \— your site has recovered automatically\.'
                whoToContact = ''
                break
            case 'slow_response':
                resolution = [
                    '1\. Check server CPU/memory usage',
                    '2\. Look for slow database queries',
                    '3\. Enable caching \(Redis/CDN\)',
                    '4\. Check for unusual traffic spikes',
                ].join('\n')
                whoToContact = '👤 *Contact:* Your backend developer or DevOps team'
                break
            case 'broken_links':
                resolution = [
                    '1\. Log in to your CMS/website builder',
                    '2\. Fix or remove each broken URL listed below',
                    '3\. Set up 301 redirects for moved pages',
                    '4\. Re\-run a scan to confirm fixes',
                ].join('\n')
                whoToContact = '👤 *Contact:* Your content manager or web developer'
                break
            case 'ssl_expiry':
                resolution = [
                    '1\. Log in to your domain/hosting control panel',
                    '2\. Renew your SSL certificate immediately',
                    '3\. For Let\'s Encrypt: run `certbot renew`',
                    '4\. Verify renewal with an SSL checker tool',
                ].join('\n')
                whoToContact = '👤 *Contact:* Your hosting provider or domain registrar'
                break
            case 'dns_mismatch':
                resolution = [
                    '1\. Log in to your DNS provider \(Cloudflare/GoDaddy etc\)',
                    '2\. Compare current A records with expected IPs',
                    '3\. Revert any unauthorized DNS changes immediately',
                    '4\. Enable DNSSEC if available',
                ].join('\n')
                whoToContact = '👤 *Contact:* Your DNS provider support or security team'
                break
            case 'apdex_low':
                resolution = [
                    '1\. Identify slow endpoints using APM tools',
                    '2\. Optimize database queries and add indexes',
                    '3\. Enable response caching for heavy pages',
                    '4\. Consider scaling up server resources',
                ].join('\n')
                whoToContact = '👤 *Contact:* Your backend developer or performance engineer'
                break
        }

        // ── Build detail lines ──
        const detailLines: string[] = []
        if (payload.details.statusCode) detailLines.push(`*HTTP Status:* \`${payload.details.statusCode}\``)
        if (payload.details.responseTime) detailLines.push(`*Response Time:* ${payload.details.responseTime}ms`)
        if (payload.details.errorMessage) detailLines.push(`*Error:* ${payload.details.errorMessage.replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&')}`)
        if (payload.details.daysRemaining !== undefined) detailLines.push(`*SSL Days Remaining:* ${payload.details.daysRemaining}`)
        if (payload.details.apdexScore !== undefined) detailLines.push(`*Apdex Score:* ${payload.details.apdexScore}`)

        const brokenLinksSection = payload.details.brokenLinks && payload.details.brokenLinks.length > 0
            ? `\n\n🔗 *Broken Links \(${payload.details.brokenLinks.length}\):*\n` +
            payload.details.brokenLinks.slice(0, 5).map(l => `• \`${l.url.replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&')}\``).join('\n') +
            (payload.details.brokenLinks.length > 5 ? `\n_…and ${payload.details.brokenLinks.length - 5} more_` : '')
            : ''

        const message = [
            `${emoji} *${title.replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&')}*`,
            ``,
            `🌐 *Website:* [${payload.websiteName.replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&')}](${payload.websiteUrl})`,
            detailLines.length > 0 ? detailLines.join('\n') : '',
            brokenLinksSection,
            resolution ? `\n📋 *How to resolve:*\n${resolution}` : '',
            whoToContact ? `\n${whoToContact}` : '',
            ``,
            `🕐 *Time:* ${ts}`,
            `[📊 Open Dashboard](${payload.dashboardLink})`,
        ].filter(Boolean).join('\n')

        const apiUrl = `https://api.telegram.org/bot${botToken}/sendMessage`
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: message,
                parse_mode: 'MarkdownV2',
                disable_web_page_preview: false,
            }),
        })

        const json = await response.json() as { ok: boolean; description?: string }
        if (!json.ok) {
            console.error(`[ALERT:TELEGRAM] API error: ${json.description}`)
            return false
        }

        console.log(`[ALERT:TELEGRAM] ✅ Sent to chat ${chatId}`)
        return true
    } catch (error) {
        console.error(`[ALERT:TELEGRAM] Failed:`, error)
        return false
    }
}

// ─── Helpers ─────────────────────────────────────────────

function getAlertTitle(payload: AlertPayload): string {
    switch (payload.type) {
        case 'downtime':
            return `${payload.websiteName} is DOWN`
        case 'recovery':
            return `${payload.websiteName} is back UP`
        case 'slow_response':
            return `${payload.websiteName} — Slow Response`
        case 'broken_links':
            return `${payload.websiteName} — ${payload.details.brokenLinks?.length || 0} Broken Links Found`
        case 'ssl_expiry':
            return `${payload.websiteName} — SSL Expires in ${payload.details.daysRemaining} days`
        case 'dns_mismatch':
            return `${payload.websiteName} — DNS Mismatch Detected`
        case 'apdex_low':
            return `${payload.websiteName} — Low Apdex Score (${payload.details.apdexScore})`
        default:
            return `Alert: ${payload.websiteName}`
    }
}

// ─── Discord Bot DM Channel ──────────────────────────────
/**
 * Sends a Discord DM to a user via the SilentPulse bot.
 * destination: Discord User ID (e.g. "123456789012345678")
 * DISCORD_BOT_TOKEN must be set in env.
 */
export async function sendDiscordDmAlert(
    discordUserId: string,
    payload: AlertPayload
): Promise<boolean> {
    const botToken = process.env.DISCORD_BOT_TOKEN
    if (!botToken) {
        console.error('[ALERT:DISCORD_DM] DISCORD_BOT_TOKEN is not set in environment')
        return false
    }

    const BASE = 'https://discord.com/api/v10'
    const headers = {
        'Authorization': `Bot ${botToken}`,
        'Content-Type': 'application/json',
    }

    try {
        // ── Step 1: Open / get DM channel ────────────────
        const dmRes = await fetch(`${BASE}/users/@me/channels`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ recipient_id: discordUserId }),
        })
        if (!dmRes.ok) {
            const err = await dmRes.text()
            console.error(`[ALERT:DISCORD_DM] Failed to open DM channel (${dmRes.status}): ${err}`)
            return false
        }
        const dmChannel = await dmRes.json() as { id: string }

        // ── Step 2: Build embed (same as webhook version) ──
        const colorMap: Record<string, number> = {
            downtime: 0xEF4444,
            recovery: 0x22C55E,
            slow_response: 0xF59E0B,
            broken_links: 0xF97316,
            ssl_expiry: 0x8B5CF6,
            dns_mismatch: 0xEC4899,
            apdex_low: 0x3B82F6,
        }
        const emojiMap: Record<string, string> = {
            downtime: '🔴', recovery: '🟢', slow_response: '🟡',
            broken_links: '🔗', ssl_expiry: '🔒', dns_mismatch: '⚠️', apdex_low: '📉',
        }
        const color = colorMap[payload.type] ?? 0x94A3B8
        const emoji = emojiMap[payload.type] ?? '📢'
        const ts = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })

        const fields: Array<{ name: string; value: string; inline?: boolean }> = [
            { name: '🌐 Website', value: `[${payload.websiteName}](${payload.websiteUrl})`, inline: true },
            { name: '🕐 Time (IST)', value: ts, inline: true },
        ]
        if (payload.details.statusCode) fields.push({ name: '📡 HTTP Status', value: `\`${payload.details.statusCode}\``, inline: true })
        if (payload.details.responseTime) fields.push({ name: '⚡ Response Time', value: `${payload.details.responseTime}ms`, inline: true })
        if (payload.details.daysRemaining !== undefined) fields.push({ name: '📅 SSL Days Left', value: `${payload.details.daysRemaining}`, inline: true })
        if (payload.details.apdexScore !== undefined) fields.push({ name: '📊 Apdex Score', value: `${payload.details.apdexScore}`, inline: true })
        if (payload.details.errorMessage) fields.push({ name: '❌ Error', value: `\`\`\`${payload.details.errorMessage.slice(0, 200)}\`\`\``, inline: false })

        if (payload.type === 'broken_links' && payload.details.brokenLinks?.length) {
            const list = payload.details.brokenLinks.slice(0, 5)
                .map(l => `• \`${l.url.slice(0, 60)}\` — ${l.errorType}`).join('\n')
            const extra = payload.details.brokenLinks.length > 5
                ? `\n…and **${payload.details.brokenLinks.length - 5}** more` : ''
            fields.push({ name: `🔗 Broken Links (${payload.details.brokenLinks.length})`, value: list + extra, inline: false })
        }

        const resolutionMap: Record<string, string[]> = {
            downtime: ['1. Check your hosting provider status page', '2. SSH in and check logs', '3. Verify disk/memory', '4. Restart web server'],
            slow_response: ['1. Check server CPU/memory', '2. Look for slow queries', '3. Enable caching', '4. Check traffic spikes'],
            broken_links: ['1. Log in to your CMS', '2. Fix each broken URL', '3. Set up 301 redirects', '4. Re-run scan'],
            ssl_expiry: ['1. Log in to hosting panel', '2. Renew SSL ASAP', '3. Run `certbot renew`', '4. Verify with SSL checker'],
            dns_mismatch: ['1. Log in to DNS provider', '2. Compare A records with expected IPs', '3. Revert unauthorized changes', '4. Enable DNSSEC'],
            apdex_low: ['1. Identify slow endpoints', '2. Optimize DB queries', '3. Enable response caching', '4. Scale up server'],
        }
        if (payload.type !== 'recovery' && resolutionMap[payload.type]) {
            fields.push({ name: '📋 How to resolve', value: resolutionMap[payload.type].join('\n'), inline: false })
        }

        // ── Step 3: Send DM ──────────────────────────────
        const msgRes = await fetch(`${BASE}/channels/${dmChannel.id}/messages`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                embeds: [{
                    title: `${emoji} ${getAlertTitle(payload)}`,
                    url: payload.dashboardLink,
                    color,
                    fields,
                    timestamp: new Date().toISOString(),
                    footer: { text: 'SilentPulse Monitoring · via Discord Bot DM' },
                    author: { name: payload.websiteName, url: payload.websiteUrl },
                }],
                components: [{
                    type: 1,
                    components: [{ type: 2, style: 5, label: '📊 Open Dashboard', url: payload.dashboardLink }],
                }],
            }),
        })

        if (!msgRes.ok) {
            const err = await msgRes.text()
            console.error(`[ALERT:DISCORD_DM] Failed to send DM (${msgRes.status}): ${err}`)
            return false
        }

        console.log(`[ALERT:DISCORD_DM] ✅ DM sent to user ${discordUserId} for ${payload.type}`)
        return true
    } catch (err) {
        console.error('[ALERT:DISCORD_DM] Exception:', err)
        return false
    }
}

