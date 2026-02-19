import { NextResponse } from 'next/server'
import prisma from '@/lib/database'
import {
    sendFirstWebsiteEmail,
    sendPerfectWeekEmail,
    sendReengagementEmail,
    sendUpgradeNudgeEmail,
    sendProTipsEmail
} from '@/lib/email/marketing'
import { isEmailCampaignsEnabled } from '@/lib/feature-flags'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
    // Verify cron secret
    const authHeader = req.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    if (!cronSecret) {
        return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
    }
    if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 🔥 KILL SWITCH: Check if email campaigns are enabled
    if (!isEmailCampaignsEnabled()) {
        console.log('⚠️ Email campaigns disabled via kill switch')
        return NextResponse.json(
            {
                message: 'Email campaigns are currently disabled',
                disabled: true,
                timestamp: new Date().toISOString()
            },
            { status: 200 }
        )
    }
    try {
        const now = new Date()
        const results = {
            firstWebsite: 0,
            perfectWeek: 0,
            reengagement: 0,
            upgradeNudge: 0,
            proTips: 0,
            errors: [] as string[]
        }

        // 1. First Website Added (trigger within 5 minutes of adding)
        const recentFirstWebsites = await prisma.user.findMany({
            where: {
                emailVerified: true,
                websites: {
                    some: {
                        createdAt: {
                            gte: new Date(now.getTime() - 10 * 60 * 1000), // Last 10 minutes
                        }
                    }
                }
            },
            include: {
                websites: {
                    orderBy: { createdAt: 'asc' },
                    take: 1
                },
                emailCampaigns: {
                    where: { name: 'first_website' }
                }
            }
        })

        for (const user of recentFirstWebsites) {
            // Skip if already sent this campaign
            if (user.emailCampaigns.length > 0) continue

            const firstWebsite = user.websites[0]
            if (!firstWebsite) continue

            // Check if this is really their first website
            const websiteCount = await prisma.website.count({
                where: { userId: user.id }
            })

            if (websiteCount === 1) {
                try {
                    const result = await sendFirstWebsiteEmail(user.email, user.name, firstWebsite.name)

                    if (result.success) {
                        await prisma.emailCampaign.create({
                            data: {
                                name: 'first_website',
                                userId: user.id,
                                websiteId: firstWebsite.id,
                                status: 'SENT',
                                sentAt: now,
                                metadata: JSON.stringify({ websiteName: firstWebsite.name })
                            }
                        })
                        results.firstWebsite++
                    } else {
                        results.errors.push(`First website email failed for ${user.email}`)
                    }
                } catch (err) {
                    results.errors.push(`Error sending first website email to ${user.email}: ${err instanceof Error ? err.message : 'Unknown'}`)
                }
            }
        }

        // 2. Perfect Week Achievement (7 days of 100% uptime)
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

        const eligibleWebsites = await prisma.website.findMany({
            where: {
                isActive: true,
                user: {
                    emailVerified: true
                },
                createdAt: {
                    lte: sevenDaysAgo // At least 7 days old
                }
            },
            include: {
                user: true,
                uptimeChecks: {
                    where: {
                        checkedAt: { gte: sevenDaysAgo }
                    }
                },
                emailCampaigns: {
                    where: {
                        name: 'perfect_week',
                        sentAt: { gte: sevenDaysAgo } // Don't send more than once per week
                    }
                }
            }
        })

        for (const website of eligibleWebsites) {
            // Skip if campaign already sent recently
            if (website.emailCampaigns.length > 0) continue

            const totalChecks = website.uptimeChecks.length
            const upChecks = website.uptimeChecks.filter(check => check.isUp).length

            if (totalChecks > 0 && upChecks === totalChecks) {
                const uptimePercentage = 100
                const result = await sendPerfectWeekEmail(
                    website.user.email,
                    website.user.name,
                    website.name,
                    uptimePercentage
                )

                if (result.success) {
                    await prisma.emailCampaign.create({
                        data: {
                            name: 'perfect_week',
                            userId: website.userId,
                            websiteId: website.id,
                            status: 'SENT',
                            sentAt: now,
                            metadata: JSON.stringify({
                                websiteName: website.name,
                                uptimePercentage
                            })
                        }
                    })
                    results.perfectWeek++
                }
            }
        }

        // 3. Re-engagement (inactive for 7+ days)
        const sevenDaysAgoDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

        const inactiveUsers = await prisma.user.findMany({
            where: {
                emailVerified: true,
                planTier: { not: 'FREE' }, // Only engage paid/beta users
                updatedAt: {
                    lte: sevenDaysAgoDate
                }
            },
            include: {
                emailCampaigns: {
                    where: {
                        name: 'reengagement',
                        sentAt: { gte: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000) } // Max once per 2 weeks
                    }
                }
            }
        })

        for (const user of inactiveUsers) {
            if (user.emailCampaigns.length > 0) continue

            const daysSinceLastLogin = Math.floor(
                (now.getTime() - user.updatedAt.getTime()) / (1000 * 60 * 60 * 24)
            )

            const result = await sendReengagementEmail(user.email, user.name, daysSinceLastLogin)

            if (result.success) {
                await prisma.emailCampaign.create({
                    data: {
                        name: 'reengagement',
                        userId: user.id,
                        status: 'SENT',
                        sentAt: now,
                        metadata: JSON.stringify({ daysSinceLastLogin })
                    }
                })
                results.reengagement++
            }
        }

        // 4. Upgrade Nudge (for FREE/BETA users with active usage)
        const upgradeEligible = await prisma.user.findMany({
            where: {
                emailVerified: true,
                planTier: { in: ['FREE', 'BETA'] },
                updatedAt: {
                    gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) // Active in last day
                }
            },
            include: {
                websites: true,
                emailCampaigns: {
                    where: {
                        name: 'upgrade_nudge',
                        sentAt: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) } // Max once per month
                    }
                }
            }
        })

        for (const user of upgradeEligible) {
            if (user.emailCampaigns.length > 0) continue
            if (user.websites.length === 0) continue // Must have at least one website

            const result = await sendUpgradeNudgeEmail(user.email, user.name, user.planTier)

            if (result.success) {
                await prisma.emailCampaign.create({
                    data: {
                        name: 'upgrade_nudge',
                        userId: user.id,
                        status: 'SENT',
                        sentAt: now,
                        metadata: JSON.stringify({ currentPlan: user.planTier })
                    }
                })
                results.upgradeNudge++
            }
        }

        // 5. Pro Tips (educational, weekly for active users)
        const tipEligible = await prisma.user.findMany({
            where: {
                emailVerified: true,
                planTier: { not: 'FREE' }
            },
            include: {
                emailCampaigns: {
                    where: {
                        name: 'pro_tips',
                        sentAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } // Max once per week
                    }
                }
            }
        })

        // Send to 10% of eligible users each day to spread it out
        const sampleSize = Math.ceil(tipEligible.length * 0.1)
        const sampledUsers = tipEligible
            .filter(u => u.emailCampaigns.length === 0)
            .slice(0, sampleSize)

        for (const user of sampledUsers) {
            const result = await sendProTipsEmail(user.email, user.name)

            if (result.success) {
                await prisma.emailCampaign.create({
                    data: {
                        name: 'pro_tips',
                        userId: user.id,
                        status: 'SENT',
                        sentAt: now,
                        metadata: JSON.stringify({ variant: 'monitoring_tips' })
                    }
                })
                results.proTips++
            }
        }

        console.log('✅ Email marketing campaigns completed:', results)

        return NextResponse.json({
            success: true,
            campaigns: results,
            timestamp: now
        })

    } catch (error) {
        console.error('🚨 CRITICAL: Email campaign cron error:', error)
        return NextResponse.json(
            {
                error: 'Email campaigns failed',
                message: error instanceof Error ? error.message : 'Unknown error',
                timestamp: new Date().toISOString()
            },
            { status: 500 }
        )
    }
}
