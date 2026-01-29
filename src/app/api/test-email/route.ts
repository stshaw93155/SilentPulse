import { NextResponse, NextRequest } from 'next/server'
import { sendAlertEmail } from '@/lib/email'

// Test endpoint for email alerts
// Access: GET /api/test-email?email=YOUR_EMAIL&type=downtime|recovery|slow_response|broken_links
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url)
        const email = searchParams.get('email')
        const type = searchParams.get('type') || 'downtime'

        if (!email) {
            return NextResponse.json(
                { error: 'Email parameter is required' },
                { status: 400 }
            )
        }

        const validTypes = ['downtime', 'recovery', 'slow_response', 'broken_links']
        if (!validTypes.includes(type)) {
            return NextResponse.json(
                { error: 'Invalid type. Must be: downtime, recovery, slow_response, or broken_links' },
                { status: 400 }
            )
        }

        // Create test data based on type
        const testData = {
            downtime: {
                type: 'downtime' as const,
                websiteName: 'Test Website',
                websiteUrl: 'https://example.com',
                userEmail: email,
                details: {
                    errorMessage: 'Connection timeout',
                    statusCode: null,
                    uptime: 99.5,
                    timestamp: new Date(),
                },
                dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
            },
            recovery: {
                type: 'recovery' as const,
                websiteName: 'Test Website',
                websiteUrl: 'https://example.com',
                userEmail: email,
                details: {
                    responseTime: 450,
                    timestamp: new Date(),
                },
                dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
            },
            slow_response: {
                type: 'slow_response' as const,
                websiteName: 'Test Website',
                websiteUrl: 'https://example.com',
                userEmail: email,
                details: {
                    responseTime: 2500,
                    statusCode: 200,
                    timestamp: new Date(),
                },
                dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
            },
            broken_links: {
                type: 'broken_links' as const,
                websiteName: 'Test Website',
                websiteUrl: 'https://example.com',
                userEmail: email,
                details: {
                    brokenLinks: [
                        { url: 'https://example.com/page1', errorType: '404' },
                        { url: 'https://example.com/page2', errorType: '403' },
                        { url: 'https://example.com/image.jpg', errorType: 'timeout' },
                    ],
                    timestamp: new Date(),
                },
                dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`,
            },
        }

        const result = await sendAlertEmail(testData[type as keyof typeof testData])

        if (result) {
            return NextResponse.json({
                success: true,
                message: `Test ${type} alert email sent to ${email}`,
            })
        } else {
            return NextResponse.json(
                { error: 'Failed to send email' },
                { status: 500 }
            )
        }
    } catch (error) {
        console.error('Test email error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
