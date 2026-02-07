import { Resend } from 'resend'
import prisma from '@/lib/prisma'

const resend = new Resend(process.env.RESEND_API_KEY)

interface EmailResult {
    success: boolean
    error?: string
    messageId?: string
}

// Base email template with branding
function createEmailTemplate(content: string, userName?: string | null): string {
    const greeting = userName ? `Hey ${userName}` : 'Hey there'

    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f7;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f7; padding: 40px 20px;">
                <tr>
                    <td align="center">
                        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
                            <!-- Header -->
                            <tr>
                                <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 32px; text-align: center;">
                                    <h1 style="margin: 0; color: white; font-size: 28px; font-weight: 700;">⚡ BrokFinder</h1>
                                </td>
                            </tr>
                            
                            <!-- Content -->
                            <tr>
                                <td style="padding: 40px 32px;">
                                    ${content}
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td style="background-color: #f9fafb; padding: 24px 32px; border-top: 1px solid #e5e7eb;">
                                    <p style="margin: 0 0 12px 0; font-size: 14px; color: #6b7280; text-align: center;">
                                        You're receiving this because you have an active BrokFinder account.
                                    </p>
                                    <p style="margin: 0; font-size: 12px; color: #9ca3af; text-align: center;">
                                        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings" style="color: #6366f1; text-decoration: none;">Manage preferences</a>
                                        •
                                        <a href="${process.env.NEXT_PUBLIC_APP_URL}/api/email/unsubscribe" style="color: #6366f1; text-decoration: none;">Unsubscribe</a>
                                    </p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `
}

// 1. First Website Added - Celebration
export async function sendFirstWebsiteEmail(userEmail: string, userName: string | null, websiteName: string): Promise<EmailResult> {
    const content = `
        <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 24px; font-weight: 700;">
            🎉 Amazing! Your first website is being monitored
        </h2>
        
        <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            <strong>${websiteName}</strong> is now under our watchful eye. We'll check it every few minutes and alert you the moment something goes wrong.
        </p>
        
        <div style="background: linear-gradient(135deg, #dbeafe 0%, #e0e7ff 100%); border-radius: 12px; padding: 20px; margin: 24px 0;">
            <p style="margin: 0 0 12px 0; font-size: 14px; color: #1e40af; font-weight: 600;">
                ⚡ What happens next?
            </p>
            <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #1e40af; line-height: 1.8;">
                <li>We monitor your site 24/7</li>
                <li>You get instant alerts if it goes down</li>
                <li>Weekly reports land in your inbox</li>
                <li>Broken links? We'll find them for you</li>
            </ul>
        </div>
        
        <div style="text-align: center; margin: 32px 0 0 0;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                View Dashboard →
            </a>
        </div>
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            Pro tip: Add more websites to get a complete picture of your online presence! 💪
        </p>
    `

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <hello@resend.dev>',
            to: userEmail,
            subject: '🎉 Your first website is now being watched!',
            html: createEmailTemplate(content, userName)
        })

        if (error) {
            console.error('Email error:', error)
            return { success: false, error: error.message }
        }

        // Log email sent
        await prisma.emailLog.create({
            data: {
                recipient: userEmail,
                subject: '🎉 Your first website is now being watched!',
                type: 'MARKETING',
                status: 'SENT'
            }
        })

        return { success: true, messageId: data?.id }
    } catch (error) {
        console.error('Failed to send email:', error)
        return { success: false, error: 'Failed to send email' }
    }
}

// 2. Perfect Week - Achievement
export async function sendPerfectWeekEmail(userEmail: string, userName: string | null, websiteName: string, uptimePercentage: number): Promise<EmailResult> {
    const content = `
        <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 24px; font-weight: 700;">
            💪 Week-long perfection!
        </h2>
        
        <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            <strong>${websiteName}</strong> has been rock-solid for 7 days straight. That's ${uptimePercentage}% uptime! 
        </p>
        
        <div style="background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%); border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
            <div style="font-size: 48px; margin-bottom: 12px;">🏆</div>
            <div style="font-size: 32px; font-weight: 700; color: #065f46; margin-bottom: 8px;">
                ${uptimePercentage}%
            </div>
            <div style="font-size: 16px; color: #047857; font-weight: 600;">
                Perfect Uptime Achievement
            </div>
        </div>
        
        <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            Your website's reliability is impressive! Keep up the great work. 🚀
        </p>
        
        <div style="text-align: center; margin: 32px 0 0 0;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" style="display: inline-block; background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                See Full Stats →
            </a>
        </div>
    `

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <hello@resend.dev>',
            to: userEmail,
            subject: `💪 ${websiteName} - 7 days of perfection!`,
            html: createEmailTemplate(content, userName)
        })

        if (error) {
            console.error('Email error:', error)
            return { success: false, error: error.message }
        }

        await prisma.emailLog.create({
            data: {
                recipient: userEmail,
                subject: `💪 ${websiteName} - 7 days of perfection!`,
                type: 'MARKETING',
                status: 'SENT'
            }
        })

        return { success: true, messageId: data?.id }
    } catch (error) {
        console.error('Failed to send email:', error)
        return { success: false, error: 'Failed to send email' }
    }
}

// 3. Re-engagement - User inactive
export async function sendReengagementEmail(userEmail: string, userName: string | null, daysSinceLastLogin: number): Promise<EmailResult> {
    const content = `
        <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 24px; font-weight: 700;">
            👋 We miss you!
        </h2>
        
        <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            It's been ${daysSinceLastLogin} days since we last saw you. Your websites have been running smoothly, but we thought you'd want to know what's new!
        </p>
        
        <div style="background: #f9fafb; border-left: 4px solid #6366f1; padding: 20px; margin: 24px 0; border-radius: 8px;">
            <p style="margin: 0 0 12px 0; font-size: 14px; color: #1f2937; font-weight: 600;">
                ✨ What you might have missed:
            </p>
            <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #374151; line-height: 1.8;">
                <li>Your sites are all up and running</li>
                <li>We've been checking them every 3 minutes</li>
                <li>New analytics features are available</li>
                <li>Performance insights waiting for you</li>
            </ul>
        </div>
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            Quick check-in? Takes just 30 seconds. 😊
        </p>
        
        <div style="text-align: center;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                Check My Dashboard →
            </a>
        </div>
    `

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <hello@resend.dev>',
            to: userEmail,
            subject: '👋 Your websites miss you (we do too!)',
            html: createEmailTemplate(content, userName)
        })

        if (error) {
            console.error('Email error:', error)
            return { success: false, error: error.message }
        }

        await prisma.emailLog.create({
            data: {
                recipient: userEmail,
                subject: '👋 Your websites miss you (we do too!)',
                type: 'MARKETING',
                status: 'SENT'
            }
        })

        return { success: true, messageId: data?.id }
    } catch (error) {
        console.error('Failed to send email:', error)
        return { success: false, error: 'Failed to send email' }
    }
}

// 4. Upgrade Nudge - Free to Pro
export async function sendUpgradeNudgeEmail(userEmail: string, userName: string | null, currentPlan: string): Promise<EmailResult> {
    const content = `
        <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 24px; font-weight: 700;">
            ⚡ Ready to supercharge your monitoring?
        </h2>
        
        <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            You're doing great with the ${currentPlan} plan! But imagine this: faster checks, more websites, broken link scanning, and priority alerts.
        </p>
        
        <div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); border-radius: 12px; padding: 24px; margin: 24px 0;">
            <div style="text-align: center; margin-bottom: 16px;">
                <span style="font-size: 48px;">🚀</span>
            </div>
            <h3 style="margin: 0 0 16px 0; color: #78350f; font-size: 20px; font-weight: 700; text-align: center;">
                Upgrade to Pro
            </h3>
            <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #92400e; line-height: 1.8;">
                <li><strong>10 websites</strong> instead of 1</li>
                <li><strong>1-minute checks</strong> instead of 5</li>
                <li><strong>Broken link detection</strong> on all pages</li>
                <li><strong>90-day data retention</strong> for deep insights</li>
                <li><strong>Priority support</strong> when you need it</li>
            </ul>
        </div>
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            Join 1,000+ professionals already using Pro. Starting at just ₹1,999/month.
        </p>
        
        <div style="text-align: center;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/pricing" style="display: inline-block; background: linear-gradient(135deg, #f59e0b, #d97706); color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                See Pro Plans →
            </a>
        </div>
    `

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <hello@resend.dev>',
            to: userEmail,
            subject: '⚡ Your websites deserve an upgrade',
            html: createEmailTemplate(content, userName)
        })

        if (error) {
            console.error('Email error:', error)
            return { success: false, error: error.message }
        }

        await prisma.emailLog.create({
            data: {
                recipient: userEmail,
                subject: '⚡ Your websites deserve an upgrade',
                type: 'MARKETING',
                status: 'SENT'
            }
        })

        return { success: true, messageId: data?.id }
    } catch (error) {
        console.error('Failed to send email:', error)
        return { success: false, error: 'Failed to send email' }
    }
}

// 5. Pro Tips - Educational
export async function sendProTipsEmail(userEmail: string, userName: string | null): Promise<EmailResult> {
    const tips = [
        {
            icon: '🎯',
            title: 'Set Up Status Page',
            description: 'Keep your users informed with a public status page. Build trust with transparency.'
        },
        {
            icon: '📊',
            title: 'Monitor Response Times',
            description: 'Slow is the new down. Watch your response times to catch performance issues early.'
        },
        {
            icon: '🔗',
            title: 'Fix Broken Links',
            description: 'Broken links hurt SEO and user experience. Run regular scans to keep your site healthy.'
        }
    ]

    const tipsHtml = tips.map(tip => `
        <div style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #e5e7eb;">
            <div style="font-size: 32px; margin-bottom: 8px;">${tip.icon}</div>
            <h4 style="margin: 0 0 8px 0; color: #1f2937; font-size: 16px; font-weight: 600;">
                ${tip.title}
            </h4>
            <p style="margin: 0; font-size: 14px; color: #6b7280; line-height: 1.6;">
                ${tip.description}
            </p>
        </div>
    `).join('')

    const content = `
        <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 24px; font-weight: 700;">
            💡 3 Pro Tips for Better Monitoring
        </h2>
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            Quick wins to make your website monitoring even more effective:
        </p>
        
        ${tipsHtml}
        
        <div style="text-align: center; margin-top: 32px;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/docs" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">
                Read Full Guide →
            </a>
        </div>
    `

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <hello@resend.dev>',
            to: userEmail,
            subject: '💡 3 quick wins for better website monitoring',
            html: createEmailTemplate(content, userName)
        })

        if (error) {
            console.error('Email error:', error)
            return { success: false, error: error.message }
        }

        await prisma.emailLog.create({
            data: {
                recipient: userEmail,
                subject: '💡 3 quick wins for better website monitoring',
                type: 'MARKETING',
                status: 'SENT'
            }
        })

        return { success: true, messageId: data?.id }
    } catch (error) {
        console.error('Failed to send email:', error)
        return { success: false, error: 'Failed to send email' }
    }
}

// 6. Friendly Downtime Alert (Zomato-style)
export async function sendFriendlyDowntimeAlert(userEmail: string, userName: string | null, websiteName: string, websiteUrl: string): Promise<EmailResult> {
    const content = `
        <h2 style="margin: 0 0 16px 0; color: #dc2626; font-size: 24px; font-weight: 700;">
            🚨 Uh oh... ${websiteName} is taking a nap
        </h2>
        
        <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            We hate to be the bearer of bad news, but your website seems to be down. Don't panic though - we're here to help!
        </p>
        
        <div style="background: #fee2e2; border-left: 4px solid #dc2626; padding: 20px; margin: 24px 0; border-radius: 8px;">
            <p style="margin: 0 0 8px 0; font-size: 14px; color: #7f1d1d; font-weight: 600;">
                🔍 What we know:
            </p>
            <p style="margin: 0; font-size: 14px; color: #991b1b;">
                <strong>${websiteUrl}</strong> couldn't be reached. We tried multiple times to be sure.
            </p>
        </div>
        
        <div style="background: #f9fafb; padding: 20px; margin: 24px 0; border-radius: 8px;">
            <p style="margin: 0 0 12px 0; font-size: 14px; color: #1f2937; font-weight: 600;">
                Quick troubleshooting checklist:
            </p>
            <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #374151; line-height: 1.8;">
                <li>Check your hosting provider's status</li>
                <li>Verify DNS settings are correct</li>
                <li>Check if your SSL certificate is valid</li>
                <li>Look for any recent deployments</li>
            </ul>
        </div>
        
        <p style="margin: 0 0 24px 0; font-size: 14px; color: #6b7280;">
            We'll keep checking and notify you the moment it's back up. Hang tight! 💪
        </p>
        
        <div style="text-align: center;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" style="display: inline-block; background: linear-gradient(135deg, #dc2626, #b91c1c); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                View Incident Details →
            </a>
        </div>
    `

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <alerts@resend.dev>',
            to: userEmail,
            subject: `🚨 ${websiteName} is down - We're on it!`,
            html: createEmailTemplate(content, userName)
        })

        if (error) {
            console.error('Email error:', error)
            return { success: false, error: error.message }
        }

        await prisma.emailLog.create({
            data: {
                recipient: userEmail,
                subject: `🚨 ${websiteName} is down - We're on it!`,
                type: 'ALERT',
                status: 'SENT'
            }
        })

        return { success: true, messageId: data?.id }
    } catch (error) {
        console.error('Failed to send email:', error)
        return { success: false, error: 'Failed to send email' }
    }
}
