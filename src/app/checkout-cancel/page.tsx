'use client'

import Link from 'next/link'
import { XCircle, ArrowLeft } from 'lucide-react'
import styles from './checkout.module.css'

export default function CheckoutCancel() {
    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.iconCancel}>
                    <XCircle size={64} />
                </div>

                <h1 className={styles.title}>Payment Cancelled</h1>
                <p className={styles.message}>
                    Your payment was cancelled. No charges were made to your account.
                </p>

                <div className={styles.details}>
                    <p className={styles.detailText}>
                        If you encountered any issues or have questions, please contact our support team.
                    </p>
                </div>

                <Link href="/dashboard/billing" className={styles.button}>
                    <ArrowLeft size={18} />
                    Back to Billing
                </Link>
            </div>
        </div>
    )
}
