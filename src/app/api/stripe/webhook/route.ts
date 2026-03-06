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
        // Log internally only — never expose Stripe errors
        console.error('[WEBHOOK] Signature verification failed:', err instanceof Error ? err.message : 'Unknown error')
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    // ── Idempotency: skip already-processed events ────────────────────────────
    // Stripe may retry webhooks if we don't respond with 200 quickly enough.
    // We deduplicate by event ID to prevent double plan upgrades, double charges, etc.
    try {
        const existing = await prisma.processedWebhookEvent.findUnique({
            where: { eventId: event.id },
        })

        if (existing) {
            // Already processed — return 200 so Stripe stops retrying
            console.log(`[WEBHOOK] Skipping already-processed event: ${event.id}`)
            return NextResponse.json({ received: true, skipped: true })
        }

        // Mark as processing BEFORE we do any work
        await prisma.processedWebhookEvent.create({
            data: {
                eventId: event.id,
                eventType: event.type,
                status: 'processing',
            },
        })
    } catch (err) {
        console.error('[WEBHOOK] Idempotency check failed:', err)
        return NextResponse.json({ error: 'Internal error' }, { status: 500 })
    }

    // ── Process the event ─────────────────────────────────────────────────────
    try {
        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object as Stripe.Checkout.Session

                const userId = session.metadata?.userId || session.client_reference_id
                const planId = session.metadata?.planId

                if (!userId || !planId) {
                    console.error('[WEBHOOK] Missing userId or planId in webhook metadata')
                    break
                }

                const planTier: PlanTier = VALID_PLAN_TIERS.includes(planId as PlanTier)
                    ? (planId as PlanTier)
                    : 'FREE'

                await prisma.user.update({
                    where: { id: userId },
                    data: { planTier },
                })

                await prisma.paymentRequest.create({
                    data: {
                        userId,
                        planTier,
                        billingPeriod: session.metadata?.billingPeriod || 'monthly',
                        amount: (session.amount_total || 0) / 100,
                        transactionId: session.id,
                        userName: session.customer_details?.name || 'Unknown',
                        userEmail: session.customer_details?.email || '',
                        status: 'VERIFIED',
                    },
                })

                console.log(`[WEBHOOK] Plan upgraded: user=${userId} plan=${planId}`)
                await enforcePlanLimits(userId)
                break
            }

            case 'customer.subscription.updated': {
                const subscription = event.data.object as Stripe.Subscription
                console.log(`[WEBHOOK] Subscription updated: ${subscription.id}`)
                break
            }

            case 'customer.subscription.deleted': {
                const subscription = event.data.object as Stripe.Subscription
                const userId = subscription.metadata?.userId

                if (userId) {
                    await prisma.user.update({
                        where: { id: userId },
                        data: { planTier: 'FREE' },
                    })
                    console.log(`[WEBHOOK] User downgraded to FREE: ${userId}`)
                    await enforcePlanLimits(userId)
                }
                break
            }

            case 'invoice.payment_succeeded': {
                const invoice = event.data.object as Stripe.Invoice
                console.log(`[WEBHOOK] Payment succeeded: invoice=${invoice.id}`)
                break
            }

            case 'invoice.payment_failed': {
                const invoice = event.data.object as Stripe.Invoice
                console.log(`[WEBHOOK] Payment failed: invoice=${invoice.id}`)
                break
            }

            default:
                console.log(`[WEBHOOK] Unhandled event type: ${event.type}`)
        }

        // Mark event as completed
        await prisma.processedWebhookEvent.update({
            where: { eventId: event.id },
            data: { status: 'completed' },
        })

        return NextResponse.json({ received: true })
    } catch (error) {
        // Mark as failed so we can investigate
        await prisma.processedWebhookEvent.update({
            where: { eventId: event.id },
            data: { status: 'failed' },
        }).catch(() => { /* ignore update failure */ })

        console.error('[WEBHOOK] Handler error:', error)
        return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 })
    }
}
