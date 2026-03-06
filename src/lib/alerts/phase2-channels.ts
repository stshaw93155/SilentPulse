/**
 * Phase 2 Alert Channels
 * SMS/WhatsApp (Twilio), OpsGenie, PagerDuty, Web Push
 */

import type { AlertPayload } from './channels'

function getTitle(payload: AlertPayload): string {
    const map: Record<string, string> = {
        downtime: `${payload.websiteName} is DOWN`,
        recovery: `${payload.websiteName} recovered`,
        slow_response: `${payload.websiteName} is slow`,
        broken_links: `Broken links on ${payload.websiteName}`,
        ssl_expiry: `SSL expiring — ${payload.websiteName}`,
        dns_mismatch: `DNS issue — ${payload.websiteName}`,
        apdex_low: `Low Apdex — ${payload.websiteName}`,
    }
    return map[payload.type] ?? `Alert: ${payload.websiteName}`
}

// ─── SMS / WhatsApp (Twilio) ─────────────────────────────────
// destination: "+15551234567" for SMS, "whatsapp:+15551234567" for WhatsApp
// env vars: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER
export async function sendSmsAlert(destination: string, payload: AlertPayload): Promise<boolean> {
    const sid = process.env.TWILIO_ACCOUNT_SID
    const token = process.env.TWILIO_AUTH_TOKEN
    const from = process.env.TWILIO_FROM_NUMBER
    if (!sid || !token || !from) {
        console.warn('[ALERT:SMS] Twilio credentials not configured (set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)')
        return false
    }

    const emoji = payload.type === 'recovery' ? '✅' : '🚨'
    const body = [
        `${emoji} ${getTitle(payload)}`,
        `Site: ${payload.websiteName} — ${payload.websiteUrl}`,
        payload.details.errorMessage ? `Error: ${payload.details.errorMessage.slice(0, 100)}` : null,
        `Dashboard: ${payload.dashboardLink}`,
    ].filter(Boolean).join('\n')

    try {
        const creds = Buffer.from(`${sid}:${token}`).toString('base64')
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
            method: 'POST',
            headers: { Authorization: `Basic ${creds}`, 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ To: destination, From: from, Body: body }).toString(),
            signal: AbortSignal.timeout(12000),
        })
        if (!res.ok) { const e = await res.json().catch(() => ({})); console.error('[ALERT:SMS]', (e as any).message); return false }
        console.log(`[ALERT:SMS] ✅ Sent to ${destination}`)
        return true
    } catch (e) { console.error('[ALERT:SMS]', e); return false }
}

// ─── OpsGenie ────────────────────────────────────────────────
// destination: OpsGenie integration API key
// optional env: OPSGENIE_REGION=eu
export async function sendOpsGenieAlert(apiKey: string, payload: AlertPayload): Promise<boolean> {
    const host = process.env.OPSGENIE_REGION === 'eu' ? 'api.eu.opsgenie.com' : 'api.opsgenie.com'
    const priority = payload.type === 'downtime' ? 'P1' : payload.type === 'slow_response' ? 'P3' : 'P2'
    try {
        const res = await fetch(`https://${host}/v2/alerts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `GenieKey ${apiKey}` },
            body: JSON.stringify({
                message: getTitle(payload),
                alias: `silentpulse-${payload.websiteUrl}-${payload.type}`,
                description: [
                    payload.details.errorMessage ?? '',
                    `Dashboard: ${payload.dashboardLink}`,
                ].join('\n'),
                priority,
                source: 'SilentPulse',
                tags: ['silentpulse', payload.type],
                details: { website: payload.websiteName, url: payload.websiteUrl },
            }),
            signal: AbortSignal.timeout(10000),
        })
        if (!res.ok) { console.error('[ALERT:OPSGENIE]', await res.text()); return false }
        console.log('[ALERT:OPSGENIE] ✅ Alert created'); return true
    } catch (e) { console.error('[ALERT:OPSGENIE]', e); return false }
}

// ─── PagerDuty ───────────────────────────────────────────────
// destination: PagerDuty Events API v2 integration routing key
export async function sendPagerDutyAlert(routingKey: string, payload: AlertPayload): Promise<boolean> {
    const severity = payload.type === 'downtime' ? 'critical'
        : payload.type === 'slow_response' ? 'warning' : 'error'
    try {
        const res = await fetch('https://events.pagerduty.com/v2/enqueue', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                routing_key: routingKey,
                event_action: payload.type === 'recovery' ? 'resolve' : 'trigger',
                dedup_key: `silentpulse-${payload.websiteUrl}-${payload.type}`,
                payload: {
                    summary: getTitle(payload),
                    source: payload.websiteUrl,
                    severity,
                    timestamp: new Date().toISOString(),
                    custom_details: {
                        error: payload.details.errorMessage ?? null,
                        responseTime: payload.details.responseTime ?? null,
                        dashboardLink: payload.dashboardLink,
                    },
                },
                links: [{ href: payload.dashboardLink, text: 'Open Dashboard' }],
            }),
            signal: AbortSignal.timeout(10000),
        })
        if (!res.ok) { console.error('[ALERT:PAGERDUTY]', await res.text()); return false }
        console.log('[ALERT:PAGERDUTY] ✅ Event enqueued'); return true
    } catch (e) { console.error('[ALERT:PAGERDUTY]', e); return false }
}

// ─── Web Push Notifications ──────────────────────────────────
// destination: JSON string of PushSubscription {endpoint, keys: {p256dh, auth}}
// env vars: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
export async function sendPushAlert(subscriptionJson: string, payload: AlertPayload): Promise<boolean> {
    const publicKey = process.env.VAPID_PUBLIC_KEY
    const privateKey = process.env.VAPID_PRIVATE_KEY
    const subject = process.env.VAPID_SUBJECT || 'mailto:admin@silentpulse.app'
    if (!publicKey || !privateKey) {
        console.warn('[ALERT:PUSH] VAPID keys not configured (set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY)')
        return false
    }
    try {
        const subscription = JSON.parse(subscriptionJson)
        // Dynamic import so web-push is optional
        const webpush = await import('web-push').catch(() => null)
        if (!webpush) { console.warn('[ALERT:PUSH] web-push package not installed — run: npm i web-push'); return false }
        webpush.setVapidDetails(subject, publicKey, privateKey)
        await webpush.sendNotification(subscription, JSON.stringify({
            title: getTitle(payload),
            body: `${payload.websiteName} — ${payload.websiteUrl}`,
            icon: '/icon-192.png',
            badge: '/badge-72.png',
            data: { url: payload.dashboardLink },
        }))
        console.log('[ALERT:PUSH] ✅ Push notification sent'); return true
    } catch (e) { console.error('[ALERT:PUSH]', e); return false }
}
