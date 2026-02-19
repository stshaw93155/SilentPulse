import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const { email, eventType, campaignId, metadata } = body

        // Validate event type
        const validEventTypes = ['SENT', 'DELIVERED', 'OPENED', 'CLICKED', 'BOUNCED', 'COMPLAINED', 'UNSUBSCRIBED']

        if (!validEventTypes.includes(eventType)) {
            return NextResponse.json(
                { error: 'Invalid event type' },
                { status: 400 }
            )
        }

        // Log the event
        await prisma.emailEvent.create({
            data: {
                email,
                eventType,
                campaignId: campaignId || null,
                metadata: metadata ? JSON.stringify(metadata) : null,
            }
        })

        // Handle unsubscribes
        if (eventType === 'UNSUBSCRIBED') {
            const user = await prisma.user.findUnique({
                where: { email }
            })

            if (user) {
                // Update user preference to disable marketing emails
                await prisma.user.update({
                    where: { email },
                    data: { marketingEmailsEnabled: false }
                })

                console.log(`✅ User ${email} unsubscribed from marketing emails`)
            }
        }

        console.log(`📧 Email event: ${eventType} for ${email}`)

        return NextResponse.json({
            success: true,
            event: eventType
        })

    } catch (error) {
        console.error('Email event webhook error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}

// Unsubscribe handler
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url)
    const email = searchParams.get('email')
    const token = searchParams.get('token')

    if (!email || !token) {
        return new NextResponse(
            'Missing email or token',
            { status: 400 }
        )
    }

    // Update user to disable marketing emails
    try {
        await prisma.user.update({
            where: { email },
            data: { marketingEmailsEnabled: false }
        })
    } catch (error) {
        console.error('Failed to update user preferences:', error)
    }

    // Return a nice unsubscribe confirmation page
    return new NextResponse(
        `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Unsubscribed - SilentPulse</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 100vh;
                    margin: 0;
                    padding: 20px;
                }
                .container {
                    background: white;
                    border-radius: 16px;
                    padding: 48px;
                    max-width: 500px;
                    text-align: center;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                }
                h1 {
                    color: #1f2937;
                    margin: 0 0 16px 0;
                    font-size: 28px;
                }
                p {
                    color: #6b7280;
                    line-height: 1.6;
                    margin: 0 0 24px 0;
                }
                .emoji {
                    font-size: 64px;
                    margin-bottom: 24px;
                }
                a {
                    display: inline-block;
                    background: linear-gradient(135deg, #6366f1, #8b5cf6);
                    color: white;
                    padding: 12px 24px;
                    text-decoration: none;
                    border-radius: 8px;
                    font-weight: 600;
                    margin-top: 16px;
                }
                a:hover {
                    opacity: 0.9;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="emoji">👋</div>
                <h1>You're unsubscribed</h1>
                <p>
                    We've removed <strong>${email}</strong> from our marketing emails.
                    You'll still receive critical alerts about your websites.
                </p>
                <p>
                    Changed your mind? You can always re-enable emails in your dashboard settings.
                </p>
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings">Go to Settings</a>
            </div>
        </body>
        </html>
        `,
        {
            status: 200,
            headers: {
                'Content-Type': 'text/html'
            }
        }
    )
}
