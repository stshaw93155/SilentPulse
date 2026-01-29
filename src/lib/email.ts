import { Resend } from 'resend'

// Remove top-level initialization
// const resend = new Resend(process.env.RESEND_API_KEY)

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

export function generateOtp(): string {
    // Generate a 6-digit OTP
    return Math.floor(100000 + Math.random() * 900000).toString()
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

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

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
