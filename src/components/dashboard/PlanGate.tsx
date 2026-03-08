import Link from 'next/link'
import { Lock, ArrowRight, ShieldCheck } from 'lucide-react'
import type { PlanTier } from '@/lib/payment/plans'
import { canAccess, PLAN_DISPLAY_NAMES, FEATURE_UPGRADE_COPY, getRouteMinPlan } from '@/lib/payment/feature-access'
import styles from './PlanGate.module.css'

interface PlanGateProps {
    route: string
    currentPlan: PlanTier
    children: React.ReactNode
}

export default function PlanGate({ route, currentPlan, children }: PlanGateProps) {
    const requiredPlan = getRouteMinPlan(route)

    // No gating needed — render normally
    if (!requiredPlan || canAccess(currentPlan, requiredPlan)) {
        return <>{children}</>
    }

    const copy = FEATURE_UPGRADE_COPY[route] ?? {
        title: 'Premium Feature',
        benefit: 'Upgrade your plan to access this feature.',
    }
    const reqPlanName = PLAN_DISPLAY_NAMES[requiredPlan]
    const currentPlanName = PLAN_DISPLAY_NAMES[currentPlan]

    return (
        <div className={styles.gate}>
            {/* Blurred preview of the actual content behind */}
            <div className={styles.blurred} aria-hidden="true">
                {children}
            </div>

            {/* Upgrade overlay */}
            <div className={styles.overlay}>
                <div className={styles.card}>
                    {/* Lock icon */}
                    <div className={styles.iconWrap}>
                        <Lock size={24} strokeWidth={2.5} />
                    </div>

                    {/* Required plan badge */}
                    <div className={styles.planBadge}>
                        <ShieldCheck size={11} />
                        {reqPlanName} Plan &amp; above
                    </div>

                    <h2 className={styles.title}>{copy.title}</h2>
                    <p className={styles.benefit}>{copy.benefit}</p>

                    <Link href="/dashboard/billing" className={styles.upgradeBtn}>
                        Upgrade from {currentPlanName}
                        <ArrowRight size={16} />
                    </Link>

                    <Link href="/#pricing" className={styles.compareLink}>
                        Compare all plans
                    </Link>
                </div>
            </div>
        </div>
    )
}
