'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, Loader2, ArrowRight } from 'lucide-react'
import styles from './checkout.module.css'

function CheckoutSuccessContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [countdown, setCountdown] = useState(5)

    useEffect(() => {
        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    router.push('/dashboard/billing')
                    return 0
                }
                return prev - 1
            })
        }, 1000)

        return () => clearInterval(timer)
    }, [router])

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.iconSuccess}>
                    <CheckCircle2 size={64} />
                </div>

                <h1 className={styles.title}>Payment Successful!</h1>
                <p className={styles.message}>
                    Your plan has been upgraded successfully. You now have access to all premium features.
                </p>

                <div className={styles.details}>
                    <p className={styles.detailText}>
                        A confirmation email has been sent to your inbox.
                    </p>
                </div>

                <div className={styles.countdown}>
                    <Loader2 className={styles.spinner} size={16} />
                    Redirecting to billing page in {countdown} seconds...
                </div>

                <Link href="/dashboard/billing" className={styles.button}>
                    Go to Billing
                    <ArrowRight size={18} />
                </Link>
            </div>
        </div>
    )
}

export default function CheckoutSuccess() {
    return (
        <Suspense fallback={
            <div className={styles.container}>
                <div className={styles.card}>
                    <Loader2 className={styles.spinner} size={48} />
                </div>
            </div>
        }>
            <CheckoutSuccessContent />
        </Suspense>
    )
}
