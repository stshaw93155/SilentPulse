/**
 * Alert Dispatcher
 * Queries AlertConfig → checks quiet hours → routes to correct channel
 */

import prisma from '@/lib/database'
import {
    sendEmailAlert,
    sendSlackAlert,
    sendDiscordAlert,
    sendDiscordDmAlert,
    sendWebhookAlert,
    sendTelegramAlert,
    type AlertPayload,
} from './channels'
import {
    sendSmsAlert,
    sendOpsGenieAlert,
    sendPagerDutyAlert,
    sendPushAlert,
} from './phase2-channels'

interface DispatchEvent {
    type: 'downtime' | 'recovery' | 'slow_response' | 'broken_links'
    websiteName: string
    websiteUrl: string
    websiteId: string
    details: AlertPayload['details']
}

/**
 * Dispatch alerts to all matching, enabled AlertConfigs for a user/website
 *
 * @returns Number of alerts successfully delivered
 */
export async function dispatchAlerts(
    userId: string,
    event: DispatchEvent
): Promise<number> {
    // Map event type to alertTypes values stored in AlertConfig
    const alertTypeMap: Record<string, string[]> = {
        downtime: ['critical', 'downtime'],
        recovery: ['recovery'],
        slow_response: ['performance', 'slow_response'],
        broken_links: ['broken_links', 'critical'],
        ssl_expiry: ['ssl', 'critical'],
        dns_mismatch: ['dns', 'critical'],
        apdex_low: ['performance', 'apdex'],
    }

    const matchingTypes = alertTypeMap[event.type] || [event.type]

    try {
        // Fetch all enabled AlertConfigs for this user
        const configs = await prisma.alertConfig.findMany({
            where: {
                userId,
                isEnabled: true,
                // Match websiteId OR configs that apply to all websites (null)
                OR: [
                    { websiteId: event.websiteId },
                    { websiteId: null },
                ],
            },
        })

        if (configs.length === 0) {
            console.log(`[DISPATCH] No enabled alert configs for user ${userId}`)
            return 0
        }

        const dashboardLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/websites/${event.websiteId}`

        const payload: AlertPayload = {
            type: event.type,
            websiteName: event.websiteName,
            websiteUrl: event.websiteUrl,
            dashboardLink,
            details: event.details,
        }

        let delivered = 0

        for (const config of configs) {
            // Check if this config's alertTypes match the event
            let configAlertTypes: string[] = []
            try {
                configAlertTypes = JSON.parse(config.alertTypes || '[]')
            } catch {
                configAlertTypes = []
            }

            // If the config has alertTypes defined, check for overlap
            if (configAlertTypes.length > 0) {
                const hasMatch = configAlertTypes.some(t => matchingTypes.includes(t))
                if (!hasMatch) {
                    continue // This config doesn't care about this event type
                }
            }

            // Check quiet hours
            if (config.quietStart && config.quietEnd) {
                if (isInQuietHours(config.quietStart, config.quietEnd)) {
                    console.log(`[DISPATCH] Skipping ${config.channel}:${config.destination} — quiet hours`)
                    continue
                }
            }

            // Route to channel handler
            let success = false
            try {
                switch (config.channel.toUpperCase()) {
                    case 'EMAIL':
                        success = await sendEmailAlert(config.destination, payload)
                        break
                    case 'SLACK':
                        success = await sendSlackAlert(config.destination, payload)
                        break
                    case 'DISCORD':
                        success = await sendDiscordAlert(config.destination, payload)
                        break
                    case 'DISCORD_DM':
                        success = await sendDiscordDmAlert(config.destination, payload)
                        break
                    case 'WEBHOOK':
                        success = await sendWebhookAlert(config.destination, payload)
                        break
                    case 'TELEGRAM':
                        success = await sendTelegramAlert(config.destination, payload)
                        break
                    case 'SMS':
                    case 'WHATSAPP':
                        success = await sendSmsAlert(config.destination, payload)
                        break
                    case 'OPSGENIE':
                        success = await sendOpsGenieAlert(config.destination, payload)
                        break
                    case 'PAGERDUTY':
                        success = await sendPagerDutyAlert(config.destination, payload)
                        break
                    case 'PUSH':
                        success = await sendPushAlert(config.destination, payload)
                        break
                    default:
                        console.warn(`[DISPATCH] Unknown channel: ${config.channel}`)
                }
            } catch (err) {
                console.error(`[DISPATCH] Error delivering to ${config.channel}:`, err)
            }

            if (success) {
                delivered++
                console.log(`[DISPATCH] ✅ ${config.channel} → ${config.destination}`)
            } else {
                console.log(`[DISPATCH] ❌ ${config.channel} → ${config.destination} failed`)
            }
        }

        console.log(`[DISPATCH] Delivered ${delivered}/${configs.length} alerts for ${event.type} on ${event.websiteName}`)
        return delivered
    } catch (error) {
        console.error('[DISPATCH] Fatal error:', error)
        return 0
    }
}

/**
 * Check if current time falls within quiet hours (HH:mm format)
 */
function isInQuietHours(quietStart: string, quietEnd: string): boolean {
    try {
        const now = new Date()
        const currentMinutes = now.getHours() * 60 + now.getMinutes()

        const [startH, startM] = quietStart.split(':').map(Number)
        const [endH, endM] = quietEnd.split(':').map(Number)

        const startMinutes = startH * 60 + startM
        const endMinutes = endH * 60 + endM

        // Handle overnight quiet hours (e.g., 22:00 to 06:00)
        if (startMinutes > endMinutes) {
            return currentMinutes >= startMinutes || currentMinutes <= endMinutes
        }

        return currentMinutes >= startMinutes && currentMinutes <= endMinutes
    } catch {
        return false
    }
}
