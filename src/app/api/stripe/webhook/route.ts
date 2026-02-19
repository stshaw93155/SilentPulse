import { NextRequest, NextResponse } from 'next/server'
import { PlanTier } from '@prisma/client'
import { stripe } from '@/lib/payment/stripe'
import prisma from '@/lib/database'
import Stripe from 'stripe'
import { enforcePlanLimits } from '@/lib/payment/enforce-limits'

const VALID_PLAN_TIERS: PlanTier[] = ['FREE', 'STARTER', 'BETA', 'SOLO', 'FREELANCER', 'AGENCY', 'PRO_AGENCY', 'ENTERPRISE']

export async function POST(req: NextRequest) {
    const body = await req.text()
    const signature = req.headers.get('stripe-signature')

    if (!signature) {
        return NextResponse.json({ error: 'No signature' }, { status: 400 })
    }

    let event: Stripe.Event

    try {
        event = stripe.webhooks.constructEvent(
            body,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET!
        )
    } catch (err) {
        console.error('Webhook signature verification failed:', err)
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    try {
        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object as Stripe.Checkout.Session

                // Get metadata
                const userId = session.metadata?.userId || session.client_reference_id
                const planId = session.metadata?.planId

                if (!userId || !planId) {
                    console.error('Missing userId or planId in webhook metadata')
                    break
                }

                const planTier: PlanTier = VALID_PLAN_TIERS.includes(planId as PlanTier) ? (planId as PlanTier) : 'FREE'

                // Upgrade user's plan
                await prisma.user.update({
                    where: { id: userId },
                    data: { planTier },
                })

                // Create payment record for tracking
                await prisma.paymentRequest.create({
                    data: {
                        userId,
                        planTier,
                        billingPeriod: session.metadata?.billingPeriod || 'monthly',
                        amount: (session.amount_total || 0) / 100, // Convert cents to dollars
                        transactionId: session.id,
                        userName: session.customer_details?.name || 'Unknown',
                        userEmail: session.customer_details?.email || '',
                        status: 'VERIFIED',
                    },
                })

                console.log(`✅ Plan upgraded for user ${userId} to ${planId}`)

                // Enforce new plan limits (reactivate websites, adjust intervals)
                await enforcePlanLimits(userId)
                break
            }

            case 'customer.subscription.updated': {
                const subscription = event.data.object as Stripe.Subscription
                // Handle subscription updates (e.g., plan changes, cancellations)
                console.log('Subscription updated:', subscription.id)
                break
            }

            case 'customer.subscription.deleted': {
                const subscription = event.data.object as Stripe.Subscription
                const userId = subscription.metadata?.userId

                if (userId) {
                    // Downgrade to free plan when subscription is cancelled
                    await prisma.user.update({
                        where: { id: userId },
                        data: { planTier: 'FREE' },
                    })
                    console.log(`⬇️ User ${userId} downgraded to FREE (subscription cancelled)`)

                    // Enforce FREE plan limits (deactivate excess websites, clamp intervals)
                    await enforcePlanLimits(userId)
                }
                break
            }

            case 'invoice.payment_succeeded': {
                const invoice = event.data.object as Stripe.Invoice
                console.log('Payment succeeded for invoice:', invoice.id)
                // Could send a receipt email here
                break
            }

            case 'invoice.payment_failed': {
                const invoice = event.data.object as Stripe.Invoice
                console.log('Payment failed for invoice:', invoice.id)
                // Could send a payment failure notification here
                break
            }

            default:
                console.log(`Unhandled event type: ${event.type}`)
        }

        return NextResponse.json({ received: true })
    } catch (error) {
        console.error('Webhook handler error:', error)
        return NextResponse.json(
            { error: 'Webhook handler failed' },
            { status: 500 }
        )
    }
}
