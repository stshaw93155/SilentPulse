
import { Resend } from 'resend'
import prisma from './database'
import { MARKETING_TEMPLATES, MarketingEmailState } from './email/marketing-templates'
import { trackEmailSent } from './email/quota'

const resend = new Resend(process.env.RESEND_API_KEY)

const FROM_EMAIL = 'onboarding@resend.dev' // Use verified domain later
const REPLY_TO = 'sumitshaw.design@gmail.com'

/**
 * Send a marketing/onboarding email if specific conditions are met:
 * 1. User hasn't received this specific email state before.
 * 2. User hasn't received ANY marketing email today (1 per day limit).
 */
export async function sendMarketingEmail(
    userId: string,
    state: MarketingEmailState,
    data: {
        websiteName?: string
        websiteId?: string
    }
): Promise<boolean> {
    try {
        // 1. Check if user already received THIS specific state
        const alreadySent = await prisma.emailLog.findFirst({
            where: {
                userId,
                emailType: state,
            },
        })

        if (alreadySent) {
            // Already sent this state, skip silently
            return false
        }

        // 2. Check if user received ANY marketing email TODAY
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const sentToday = await prisma.emailLog.findFirst({
            where: {
                userId,
                emailType: { startsWith: 'marketing_' },
                sentAt: { gte: today },
            },
        })

        if (sentToday) {
            console.log(`Skipping marketing email ${state} for ${userId}: Already received marketing email today`)
            return false
        }

        // 3. Get user details
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { email: true, name: true },
        })

        if (!user || !user.email) {
            console.error(`User not found or no email: ${userId}`)
            return false
        }

        // 4. Generate content
        const templateFn = MARKETING_TEMPLATES[state]
        if (!templateFn) {
            console.error(`Template not found for state: ${state}`)
            return false
        }

        const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`

        const { subject, html } = templateFn({
            fullName: user.name || '',
            websiteName: data.websiteName,
            dashboardUrl,
        })

        // 5. Send email
        const { error } = await resend.emails.send({
            from: `Sumit Shaw (SilentPulse) <${FROM_EMAIL}>`,
            to: user.email,
            replyTo: REPLY_TO,
            subject,
            html,
        })

        if (error) {
            console.error(`Failed to send marketing email ${state}:`, error)
            return false
        }

        // 6. Log it
        await trackEmailSent(
            userId,
            state,
            user.email,
            data.websiteId,
            { marketing_state: state }
        )

        console.log(`Sent marketing email ${state} to ${user.email}`)
        return true

    } catch (error) {
        console.error(`Error sending marketing email ${state}:`, error)
        return false
    }
}
