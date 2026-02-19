/**
 * Alert Channel Handlers
 * Delivers alerts to Email, Slack, Discord, and Webhook destinations
 */

import { sendAlertEmail, type AlertEmailData } from '@/lib/email'

export interface AlertPayload {
    type: 'downtime' | 'recovery' | 'slow_response' | 'broken_links'
    websiteName: string
    websiteUrl: string
    dashboardLink: string
    details: {
        errorMessage?: string
        responseTime?: number
        statusCode?: number | null
        uptime?: number
        brokenLinks?: Array<{ url: string; errorType: string }>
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
            type: payload.type,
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
        const color = payload.type === 'recovery' ? 0xa3ff3f : payload.type === 'broken_links' ? 0xf59e0b : 0xef4444

        const fields: any[] = [
            { name: 'Website', value: payload.websiteName, inline: true },
            { name: 'URL', value: payload.websiteUrl, inline: true },
        ]

        if (payload.details.statusCode) {
            fields.push({ name: 'Status Code', value: `${payload.details.statusCode}`, inline: true })
        }

        if (payload.details.errorMessage) {
            fields.push({ name: 'Error', value: payload.details.errorMessage, inline: false })
        }

        if (payload.type === 'broken_links' && payload.details.brokenLinks) {
            const linkList = payload.details.brokenLinks
                .slice(0, 5)
                .map(l => `• \`${l.url}\` — ${l.errorType}`)
                .join('\n')
            fields.push({
                name: `Broken Links (${payload.details.brokenLinks.length})`,
                value: linkList || 'None',
                inline: false,
            })
        }

        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                embeds: [
                    {
                        title: getAlertTitle(payload),
                        color,
                        fields,
                        timestamp: new Date().toISOString(),
                        footer: { text: 'SilentPulse Monitoring' },
                    },
                ],
            }),
        })

        if (!response.ok) {
            console.error(`[ALERT:DISCORD] Webhook returned ${response.status}`)
            return false
        }

        console.log(`[ALERT:DISCORD] ✅ Sent to webhook`)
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
        default:
            return `Alert: ${payload.websiteName}`
    }
}
