import { NextResponse } from 'next/server'
import {
    sendFirstWebsiteEmail,
    sendPerfectWeekEmail,
    sendReengagementEmail,
    sendUpgradeNudgeEmail,
    sendProTipsEmail,
    sendFriendlyDowntimeAlert
} from '@/lib/email-marketing'

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url)
    const campaign = searchParams.get('campaign') || 'first_website'
    const email = searchParams.get('email') || 'test@example.com'
    const name = searchParams.get('name') || 'Test User'

    try {
        let result

        switch (campaign) {
            case 'first_website':
                result = await sendFirstWebsiteEmail(email, name, 'test-website.com')
                break

            case 'perfect_week':
                result = await sendPerfectWeekEmail(email, name, 'test-website.com', 100)
                break

            case 'reengagement':
                result = await sendReengagementEmail(email, name, 7)
                break

            case 'upgrade':
                result = await sendUpgradeNudgeEmail(email, name, 'BETA')
                break

            case 'pro_tips':
                result = await sendProTipsEmail(email, name)
                break

            case 'downtime':
                result = await sendFriendlyDowntimeAlert(email, name, 'test-website.com', 'https://test-website.com')
                break

            default:
                return NextResponse.json(
                    { error: 'Invalid campaign type' },
                    { status: 400 }
                )
        }

        if (result.success) {
            return NextResponse.json({
                success: true,
                message: `${campaign} email sent to ${email}`,
                messageId: result.messageId
            })
        } else {
            return NextResponse.json(
                { success: false, error: result.error },
                { status: 500 }
            )
        }
    } catch (error) {
        console.error('Test email error:', error)
        return NextResponse.json(
            { error: 'Failed to send test email' },
            { status: 500 }
        )
    }
}
