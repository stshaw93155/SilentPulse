
import { Resend } from 'resend'
import prisma from '@/lib/prisma'
import { sendMarketingEmail } from '@/lib/marketing'

export async function sendOtpEmail(email: string, otp: string, type: 'verification' | 'reset' | 'login') {
    // Initialize inside function to avoid module-level crashes if env var is missing
    const resend = new Resend(process.env.RESEND_API_KEY)

    const subjects = {
        verification: 'Verify your email - BrokFinder',
        reset: 'Reset your password - BrokFinder',
        login: 'Your login code - BrokFinder'
    }

    const messages = {
        verification: `Welcome to BrokFinder! Use this code to verify your email:`,
        reset: `You requested a password reset. Use this code:`,
        login: `Use this code to complete your login:`
    }

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <onboarding@resend.dev>', // Use resend.dev for testing, change to your domain later
            to: email,
            subject: subjects[type],
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <h1 style="color: #6366f1; margin: 0;">⚡ BrokFinder</h1>
                    </div>
                    
                    <p style="color: #374151; font-size: 16px; margin-bottom: 16px;">
                        ${messages[type]}
                    </p>
                    
                    <div style="background: #f3f4f6; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1f2937;">
                            ${otp}
                        </span>
                    </div>
                    
                    <p style="color: #6b7280; font-size: 14px;">
                        This code expires in <strong>10 minutes</strong>.
                    </p>
                    
                    <p style="color: #9ca3af; font-size: 12px; margin-top: 32px;">
                        If you didn't request this, you can safely ignore this email.
                    </p>
                </div>
            `
        })

        if (error) {
            console.error('Resend error:', error)
            return { success: false, error: error.message }
        }

        return { success: true, messageId: data?.id }
    } catch (error) {
        console.error('Email send error detailed:', error)
        return { success: false, error: 'Failed to send email' }
    }
}


export async function sendVerificationLinkEmail(email: string, token: string): Promise<{ success: boolean; error?: string; messageId?: string }> {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const verificationUrl = `${baseUrl}/api/auth/verify-email?token=${token}`

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <onboarding@resend.dev>',
            to: email,
            subject: 'Verify your email - BrokFinder',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
                    <div style="text-align: center; margin-bottom: 32px;">
                        <h1 style="color: #6366f1; margin: 0; font-size: 32px;">⚡ BrokFinder</h1>
                    </div>
                    
                    <div style="background: white; border-radius: 12px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                        <h2 style="color: #1f2937; margin-top: 0;">Welcome to BrokFinder!</h2>
                        
                        <p style="color: #374151; font-size: 16px; line-height: 1.6;">
                            Thanks for signing up! Please verify your email address to get started with monitoring your websites.
                        </p>
                        
                        <div style="text-align: center; margin: 32px 0;">
                            <a href="${verificationUrl}" 
                               style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                                Verify Email Address
                            </a>
                        </div>
                        
                        <p style="color: #6b7280; font-size: 14px; margin-top: 24px;">
                            Or copy and paste this link into your browser:
                        </p>
                        <p style="color: #6366f1; font-size: 13px; word-break: break-all; background: #f3f4f6; padding: 12px; border-radius: 6px;">
                            ${verificationUrl}
                        </p>
                        
                        <p style="color: #6b7280; font-size: 14px; margin-top: 24px;">
                            This link expires in <strong>24 hours</strong>.
                        </p>
                    </div>
                    
                    <p style="color: #9ca3af; font-size: 12px; text-align: center; margin-top: 32px;">
                        If you didn't create an account, you can safely ignore this email.
                    </p>
                </div>
            `
        })

        if (error) {
            console.error('Resend error:', error)
            return { success: false, error: error.message }
        }

        return { success: true, messageId: data?.id }
    } catch (error) {
        console.error('Email send error:', error)
        return { success: false, error: 'Failed to send email' }
    }
}


export function generateOtp(): string {
    // Generate a 6-digit OTP
    return Math.floor(100000 + Math.random() * 900000).toString()
}

export function generateVerificationToken(): string {
    // Generate a secure random token for email verification
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    let token = ''
    for (let i = 0; i < 32; i++) {
        token += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return token
}

export interface DigestEmailData {
    userEmail: string
    userName: string | null
    date: Date
    stats: {
        totalWebsites: number
        downtimeEvents: number
        brokenLinksFound: number
    }
    alerts: Array<{
        type: string
        websiteName: string
        time: Date
        details: string
    }>
    dashboardLink: string
}

export async function sendDigestEmail(data: DigestEmailData): Promise<boolean> {
    const resend = new Resend(process.env.RESEND_API_KEY)

    try {
        const dateStr = data.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
        const subject = `Your Daily BrokFinder Summary - ${dateStr}`

        let alertsHtml = ''
        if (data.alerts.length > 0) {
            alertsHtml = `
                <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
                    <h3 style="color: #111827; margin-top: 0;">Recent Incidents</h3>
                    ${data.alerts.map(alert => `
                        <div style="padding: 12px 0; border-bottom: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between;">
                                <strong style="color: #4b5563;">${alert.websiteName}</strong>
                                <span style="font-size: 12px; color: #9ca3af;">${alert.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div style="color: ${alert.type === 'downtime' ? '#ef4444' : '#f59e0b'}; font-size: 14px; margin-top: 4px;">
                                ${alert.type === 'downtime' ? '🚨 Down' : '⚠️ Issue'}: ${alert.details}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `
        } else {
            alertsHtml = `
                <div style="background: #ecfdf5; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
                    <h3 style="color: #059669; margin: 0;">All Systems Operational</h3>
                    <p style="color: #047857; margin: 10px 0 0;">No downtime or critical issues detected in the last 24 hours.</p>
                </div>
            `
        }

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151; background: #f3f4f6; margin: 0; padding: 0; }
                    .container { max-width: 600px; margin: 0 auto; background: white; }
                    .header { background: #4f46e5; color: white; padding: 30px; text-align: center; }
                    .content { padding: 30px; }
                    .stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 20px; }
                    .stat-card { background: #f9fafb; padding: 15px; border-radius: 8px; text-align: center; }
                    .stat-value { display: block; font-size: 24px; font-weight: bold; color: #111827; }
                    .stat-label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; }
                    .button { display: inline-block; background: #4f46e5; color: white !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
                    .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1 style="margin:0; font-size: 24px;">Daily Digest</h1>
                        <p style="margin: 10px 0 0; opacity: 0.9;">${dateStr}</p>
                    </div>
                    <div class="content">
                        <p>Hello ${data.userName || 'there'},</p>
                        <p>Here is your daily summary of your monitored websites.</p>

                        <div class="stat-grid">
                            <div class="stat-card">
                                <span class="stat-value">${data.stats.totalWebsites}</span>
                                <span class="stat-label">Websites</span>
                            </div>
                            <div class="stat-card">
                                <span class="stat-value" style="color: ${data.stats.downtimeEvents > 0 ? '#ef4444' : '#10b981'}">
                                    ${data.stats.downtimeEvents}
                                </span>
                                <span class="stat-label">Incidents</span>
                            </div>
                            <div class="stat-card">
                                <span class="stat-value" style="color: ${data.stats.brokenLinksFound > 0 ? '#f59e0b' : '#6b7280'}">
                                    ${data.stats.brokenLinksFound}
                                </span>
                                <span class="stat-label">Broken Links</span>
                            </div>
                        </div>

                        ${alertsHtml}

                        <div style="text-align: center;">
                            <a href="${data.dashboardLink}" class="button">Go to Dashboard</a>
                        </div>
                    </div>
                    <div class="footer">
                        <p>You received this email because you are subscribed to the Daily Digest plan.</p>
                        <p>BrokFinder - Website Monitoring</p>
                    </div>
                </div>
            </body>
            </html>
        `

        const { error } = await resend.emails.send({
            from: process.env.ALERT_FROM_EMAIL || 'alerts@resend.dev',
            to: data.userEmail,
            subject,
            html,
        })

        if (error) {
            console.error('Failed to send digest email:', error)
            return false
        }

        console.log(`Digest email sent to ${data.userEmail}`)
        return true
    } catch (error) {
        console.error('Failed to send digest email:', error)
        return false
    }
}

// ============================================
// ALERT EMAIL SYSTEM
// ============================================

const FROM_EMAIL = process.env.ALERT_FROM_EMAIL || 'alerts@resend.dev'

export interface AlertEmailData {
    type: 'downtime' | 'recovery' | 'slow_response' | 'broken_links'
    websiteName: string
    websiteUrl: string
    userEmail: string
    details: {
        errorMessage?: string
        responseTime?: number
        statusCode?: number | null
        uptime?: number
        brokenLinks?: Array<{ url: string; errorType: string }>
        timestamp: Date
    }
    dashboardLink: string
}

/**
 * Send an alert email to the user
 */
export async function sendAlertEmail(data: AlertEmailData): Promise<boolean> {
    const resend = new Resend(process.env.RESEND_API_KEY)

    try {
        const subject = getEmailSubject(data.type, data.websiteName)
        const html = getEmailTemplate(data)

        const { error } = await resend.emails.send({
            from: `BrokFinder Alerts <${FROM_EMAIL}>`,
            to: data.userEmail,
            subject,
            html,
        })

        if (error) {
            console.error('Failed to send alert email:', error)
            return false
        }

        console.log(`Alert email sent to ${data.userEmail} for ${data.websiteName}`)

            // CHECK: Trigger State 4 (First Alert)
            // Fire and forget
            (async () => {
                try {
                    const user = await prisma.user.findUnique({ where: { email: data.userEmail } })
                    if (user) {
                        // Check if this is the first alert
                        // If marketing_first_alert already sent, sendMarketingEmail will handle skipping
                        // We just assume if we are HERE, we just sent an alert.
                        // So let's try to send the reassurance email.
                        sendMarketingEmail(user.id, 'marketing_first_alert', { websiteName: data.websiteName })
                    }
                } catch (err) {
                    console.error('Error triggering first alert marketing email:', err)
                }
            })()

        return true
    } catch (error) {
        console.error('Failed to send alert email:', error)
        return false
    }
}

function getEmailSubject(type: AlertEmailData['type'], websiteName: string): string {
    switch (type) {
        case 'downtime':
            return `🚨 Website Down: ${websiteName}`
        case 'recovery':
            return `✅ Website Recovered: ${websiteName}`
        case 'slow_response':
            return `⚠️ Slow Response: ${websiteName}`
        case 'broken_links':
            return `🔗 Broken Links Detected: ${websiteName}`
    }
}

function getEmailTemplate(data: AlertEmailData): string {
    const baseStyles = `
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; }
            .header { background: linear-gradient(135deg, #4F46E5, #7C3AED); color: white; padding: 30px; text-align: center; }
            .content { background: #f9fafb; padding: 30px; }
            .alert-box { background: white; border-left: 4px solid #EF4444; padding: 20px; margin: 20px 0; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
            .success-box { background: white; border-left: 4px solid #10B981; padding: 20px; margin: 20px 0; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
            .warning-box { background: white; border-left: 4px solid #F59E0B; padding: 20px; margin: 20px 0; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
            .metric { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #e5e7eb; }
            .metric:last-child { border-bottom: none; }
            .metric-label { color: #6B7280; }
            .metric-value { font-weight: 600; color: #1f2937; }
            .button { display: inline-block; background: #4F46E5; color: white !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { text-align: center; color: #6B7280; padding: 20px; font-size: 12px; }
            .broken-link { padding: 10px; background: #FEE2E2; margin: 5px 0; border-radius: 4px; font-size: 14px; }
            h1 { margin: 0; font-size: 24px; }
            h2 { margin-top: 0; color: #1f2937; font-size: 20px; }
        </style>
    `

    // const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    switch (data.type) {
        case 'downtime':
            return `
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8">${baseStyles}</head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>🚨 Website Down</h1>
                            <p style="margin: 10px 0 0;">Your website is currently unreachable</p>
                        </div>
                        <div class="content">
                            <div class="alert-box">
                                <h2>${data.websiteName}</h2>
                                <p>Your website at <strong>${data.websiteUrl}</strong> is currently down.</p>
                                
                                <div class="metric">
                                    <span class="metric-label">Status</span>
                                    <span class="metric-value" style="color: #EF4444;">DOWN</span>
                                </div>
                                <div class="metric">
                                    <span class="metric-label">Error</span>
                                    <span class="metric-value">${data.details.errorMessage || 'Unknown error'}</span>
                                </div>
                                <div class="metric">
                                    <span class="metric-label">Last Checked</span>
                                    <span class="metric-value">${data.details.timestamp.toLocaleString()}</span>
                                </div>
                                ${data.details.uptime !== undefined ? `
                                <div class="metric">
                                    <span class="metric-label">Previous Uptime</span>
                                    <span class="metric-value">${data.details.uptime}%</span>
                                </div>
                                ` : ''}
                            </div>
                            
                            <p>We'll continue monitoring and notify you when it's back online.</p>
                            
                            <a href="${data.dashboardLink}" class="button">View Dashboard</a>
                        </div>
                        <div class="footer">
                            <p>BrokFinder - Website Monitoring</p>
                        </div>
                    </div>
                </body>
                </html>
            `

        case 'recovery':
            return `
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8">${baseStyles}</head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>✅ Website Recovered</h1>
                            <p style="margin: 10px 0 0;">Your website is back online</p>
                        </div>
                        <div class="content">
                            <div class="success-box">
                                <h2>${data.websiteName}</h2>
                                <p>Good news! Your website at <strong>${data.websiteUrl}</strong> is back online.</p>
                                
                                <div class="metric">
                                    <span class="metric-label">Status</span>
                                    <span class="metric-value" style="color: #10B981;">ONLINE</span>
                                </div>
                                <div class="metric">
                                    <span class="metric-label">Response Time</span>
                                    <span class="metric-value">${data.details.responseTime || 0}ms</span>
                                </div>
                                <div class="metric">
                                    <span class="metric-label">Recovered At</span>
                                    <span class="metric-value">${data.details.timestamp.toLocaleString()}</span>
                                </div>
                            </div>
                            
                            <a href="${data.dashboardLink}" class="button">View Dashboard</a>
                        </div>
                        <div class="footer">
                            <p>BrokFinder - Website Monitoring</p>
                        </div>
                    </div>
                </body>
                </html>
            `

        case 'slow_response':
            return `
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8">${baseStyles}</head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>⚠️ Slow Response</h1>
                            <p style="margin: 10px 0 0;">Response time exceeds threshold</p>
                        </div>
                        <div class="content">
                            <div class="warning-box">
                                <h2>${data.websiteName}</h2>
                                <p>Your website at <strong>${data.websiteUrl}</strong> is experiencing slow response times.</p>
                                
                                <div class="metric">
                                    <span class="metric-label">Response Time</span>
                                    <span class="metric-value" style="color: #F59E0B;">${data.details.responseTime || 0}ms</span>
                                </div>
                                <div class="metric">
                                    <span class="metric-label">Threshold</span>
                                    <span class="metric-value">1000ms</span>
                                </div>
                                <div class="metric">
                                    <span class="metric-label">Detected At</span>
                                    <span class="metric-value">${data.details.timestamp.toLocaleString()}</span>
                                </div>
                            </div>
                            
                            <p><strong>Impact:</strong> Slow response times may affect user experience.</p>
                            
                            <a href="${data.dashboardLink}" class="button">View Analytics</a>
                        </div>
                        <div class="footer">
                            <p>BrokFinder - Website Monitoring</p>
                        </div>
                    </div>
                </body>
                </html>
            `

        case 'broken_links':
            const brokenLinksHtml = data.details.brokenLinks
                ?.slice(0, 10)
                .map((link, i) => `
                    <div class="broken-link">
                        <strong>${i + 1}.</strong> ${link.url}<br>
                        <small style="color: #EF4444;">Error: ${link.errorType}</small>
                    </div>
                `)
                .join('') || ''

            const totalBrokenLinks = data.details.brokenLinks?.length || 0

            return `
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8">${baseStyles}</head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>🔗 Broken Links Detected</h1>
                            <p style="margin: 10px 0 0;">Found ${totalBrokenLinks} broken link${totalBrokenLinks !== 1 ? 's' : ''}</p>
                        </div>
                        <div class="content">
                            <div class="warning-box">
                                <h2>${data.websiteName}</h2>
                                <p>We detected broken links on <strong>${data.websiteUrl}</strong>.</p>
                                
                                <div class="metric">
                                    <span class="metric-label">Broken Links Found</span>
                                    <span class="metric-value" style="color: #EF4444;">${totalBrokenLinks}</span>
                                </div>
                                <div class="metric">
                                    <span class="metric-label">Scanned At</span>
                                    <span class="metric-value">${data.details.timestamp.toLocaleString()}</span>
                                </div>
                            </div>
                            
                            <h3 style="color: #1f2937;">Top Broken Links:</h3>
                            ${brokenLinksHtml}
                            ${totalBrokenLinks > 10 ? `<p><em>...and ${totalBrokenLinks - 10} more</em></p>` : ''}
                            
                            <a href="${data.dashboardLink}" class="button">View Full Report</a>
                        </div>
                        <div class="footer">
                            <p>BrokFinder - Website Monitoring</p>
                        </div>
                    </div>
                </body>
                </html>
            `
    }
}
