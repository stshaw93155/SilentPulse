import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { stripe, getPriceId } from '@/lib/payment/stripe'

export async function POST(req: NextRequest) {
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { planId, billingPeriod } = await req.json()

        if (!planId || !billingPeriod) {
            return NextResponse.json(
                { error: 'Missing planId or billingPeriod' },
                { status: 400 }
            )
        }

        // Get the Stripe price ID for this plan
        const priceId = getPriceId(planId, billingPeriod)

        if (!priceId) {
            return NextResponse.json(
                { error: 'Invalid plan or billing period' },
                { status: 400 }
            )
        }

        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

        // Create Stripe checkout session
        const checkoutSession = await stripe.checkout.sessions.create({
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            success_url: `${baseUrl}/checkout-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${baseUrl}/checkout-cancel`,
            client_reference_id: session.userId,
            metadata: {
                userId: session.userId,
                planId,
                billingPeriod,
            },
        })

        return NextResponse.json({
            sessionId: checkoutSession.id,
            url: checkoutSession.url,
        })
    } catch (error) {
        console.error('Checkout session error:', error)
        return NextResponse.json(
            { error: 'Failed to create checkout session' },
            { status: 500 }
        )
    }
}
