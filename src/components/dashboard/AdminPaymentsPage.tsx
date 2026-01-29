'use client'

import { useState } from 'react'
import { Check, X, Clock, User, Mail, CreditCard, Calendar } from 'lucide-react'
import { useRouter } from 'next/navigation'
import styles from './AdminPaymentsPage.module.css'

interface Payment {
    id: string
    userId: string
    planTier: string
    billingPeriod: string
    amount: number
    transactionId: string
    status: string
    userName: string
    userEmail: string
    adminNotes: string | null
    createdAt: Date
    verifiedAt: Date | null
}

export default function AdminPaymentsPage({ payments }: { payments: Payment[] }) {
    const router = useRouter()
    const [processing, setProcessing] = useState<string | null>(null)

    const handleAction = async (paymentId: string, action: 'verify' | 'reject') => {
        const notes = action === 'reject'
            ? prompt('Reason for rejection (optional):')
            : null

        setProcessing(paymentId)
        try {
            const res = await fetch('/api/admin/payments', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ paymentId, action, notes }),
            })

            const data = await res.json()
            if (res.ok) {
                alert(data.message)
                router.refresh()
            } else {
                alert(data.error || 'Failed to process payment')
            }
        } catch (error) {
            alert('Error processing payment')
        } finally {
            setProcessing(null)
        }
    }

    const pendingPayments = payments.filter(p => p.status === 'PENDING')
    const processedPayments = payments.filter(p => p.status !== 'PENDING')

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>Payment Verification</h1>
                <p className={styles.subtitle}>Review and verify user payment submissions</p>
            </div>

            {/* Pending Payments */}
            <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                    <Clock size={20} />
                    Pending Verification ({pendingPayments.length})
                </h2>

                {pendingPayments.length === 0 ? (
                    <div className={styles.emptyState}>
                        <Check size={48} />
                        <p>No pending payments</p>
                    </div>
                ) : (
                    <div className={styles.paymentsList}>
                        {pendingPayments.map(payment => (
                            <div key={payment.id} className={styles.paymentCard}>
                                <div className={styles.paymentHeader}>
                                    <span className={`${styles.planBadge} ${styles[payment.planTier.toLowerCase()]}`}>
                                        {payment.planTier}
                                    </span>
                                    <span className={styles.amount}>₹{payment.amount}</span>
                                </div>

                                <div className={styles.paymentDetails}>
                                    <div className={styles.detailRow}>
                                        <User size={16} />
                                        <span>{payment.userName}</span>
                                    </div>
                                    <div className={styles.detailRow}>
                                        <Mail size={16} />
                                        <span>{payment.userEmail}</span>
                                    </div>
                                    <div className={styles.detailRow}>
                                        <CreditCard size={16} />
                                        <span className={styles.utr}>UTR: {payment.transactionId}</span>
                                    </div>
                                    <div className={styles.detailRow}>
                                        <Calendar size={16} />
                                        <span>{new Date(payment.createdAt).toLocaleString()}</span>
                                    </div>
                                </div>

                                <div className={styles.paymentActions}>
                                    <button
                                        className={styles.verifyBtn}
                                        onClick={() => handleAction(payment.id, 'verify')}
                                        disabled={processing === payment.id}
                                    >
                                        <Check size={18} />
                                        Verify & Upgrade
                                    </button>
                                    <button
                                        className={styles.rejectBtn}
                                        onClick={() => handleAction(payment.id, 'reject')}
                                        disabled={processing === payment.id}
                                    >
                                        <X size={18} />
                                        Reject
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Processed Payments */}
            {processedPayments.length > 0 && (
                <div className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                        History ({processedPayments.length})
                    </h2>

                    <div className={styles.historyList}>
                        {processedPayments.map(payment => (
                            <div key={payment.id} className={styles.historyItem}>
                                <div className={styles.historyInfo}>
                                    <span className={styles.historyEmail}>{payment.userEmail}</span>
                                    <span className={styles.historyPlan}>{payment.planTier}</span>
                                    <span className={styles.historyAmount}>₹{payment.amount}</span>
                                </div>
                                <span className={`${styles.statusBadge} ${styles[payment.status.toLowerCase()]}`}>
                                    {payment.status}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
