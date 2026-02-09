'use client'

import { useState } from 'react'
import { Check, X, Clock, User, Mail, CreditCard, Calendar, AlertCircle, DollarSign } from 'lucide-react'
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
    adminNotes?: string | null
    createdAt: Date
    updatedAt: Date
    verifiedAt?: Date | null
    actualAmount?: number
    rejectionReason?: string | null
}

export default function AdminPaymentsPage({ payments }: { payments: Payment[] }) {
    const router = useRouter()
    const [processing, setProcessing] = useState<string | null>(null)
    const [verifyingPayment, setVerifyingPayment] = useState<Payment | null>(null)
    const [actualAmount, setActualAmount] = useState('')
    const [rejectionReason, setRejectionReason] = useState('')

    const handleVerify = async (approve: boolean) => {
        if (!verifyingPayment) return

        const amount = parseFloat(actualAmount)
        if (isNaN(amount) || amount <= 0) {
            alert('Please enter a valid amount')
            return
        }

        if (!approve && !rejectionReason.trim()) {
            alert('Please provide a rejection reason')
            return
        }

        setProcessing(verifyingPayment.id)
        try {
            const res = await fetch(`/api/admin/payments/${verifyingPayment.id}/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    actualAmount: amount,
                    status: approve ? 'APPROVED' : 'REJECTED',
                    rejectionReason: approve ? null : rejectionReason,
                }),
            })

            const data = await res.json()
            if (res.ok) {
                alert(data.message)
                setVerifyingPayment(null)
                setActualAmount('')
                setRejectionReason('')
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

    const openVerifyModal = (payment: Payment) => {
        setVerifyingPayment(payment)
        setActualAmount(payment.amount.toString())
        setRejectionReason('')
    }

    const pendingPayments = payments.filter(p => p.status === 'PENDING')
    const processedPayments = payments.filter(p => p.status !== 'PENDING')

    const getAmountStatus = (expected: number, actual: number) => {
        const diff = actual - expected
        if (Math.abs(diff) <= 1) return { status: 'match', message: '✓ Amount matches', color: 'success' }
        if (diff < 0) return { status: 'underpaid', message: `⚠ Underpaid by ₹${Math.abs(diff)}`, color: 'warning' }
        return { status: 'overpaid', message: `⚠ Overpaid by ₹${diff}`, color: 'info' }
    }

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
                                        onClick={() => openVerifyModal(payment)}
                                        disabled={processing === payment.id}
                                    >
                                        <Check size={18} />
                                        Verify Payment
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

            {/* Verification Modal */}
            {verifyingPayment && (
                <div className={styles.modalOverlay} onClick={() => setVerifyingPayment(null)}>
                    <div className={styles.modal} onClick={e => e.stopPropagation()}>
                        <button className={styles.closeBtn} onClick={() => setVerifyingPayment(null)}>
                            <X size={20} />
                        </button>

                        <div className={styles.modalHeader}>
                            <h2>Verify Payment</h2>
                            <p>Check your bank/UPI app and enter the actual amount received</p>
                        </div>

                        <div className={styles.modalBody}>
                            {/* Payment Details */}
                            <div className={styles.paymentInfo}>
                                <div className={styles.infoRow}>
                                    <span className={styles.label}>User:</span>
                                    <span className={styles.value}>{verifyingPayment.userName}</span>
                                </div>
                                <div className={styles.infoRow}>
                                    <span className={styles.label}>Email:</span>
                                    <span className={styles.value}>{verifyingPayment.userEmail}</span>
                                </div>
                                <div className={styles.infoRow}>
                                    <span className={styles.label}>Plan:</span>
                                    <span className={styles.value}>{verifyingPayment.planTier}</span>
                                </div>
                                <div className={styles.infoRow}>
                                    <span className={styles.label}>Expected Amount:</span>
                                    <span className={styles.valueHighlight}>₹{verifyingPayment.amount}</span>
                                </div>
                                <div className={styles.infoRow}>
                                    <span className={styles.label}>UTR/Transaction ID:</span>
                                    <span className={styles.valueHighlight}>{verifyingPayment.transactionId}</span>
                                </div>
                            </div>

                            {/* Amount Input */}
                            <div className={styles.inputGroup}>
                                <label>
                                    <DollarSign size={16} />
                                    Actual Amount Received (₹)
                                </label>
                                <input
                                    type="number"
                                    value={actualAmount}
                                    onChange={e => setActualAmount(e.target.value)}
                                    placeholder="Enter amount received"
                                    min="0"
                                    step="0.01"
                                />
                            </div>

                            {/* Amount Comparison */}
                            {actualAmount && !isNaN(parseFloat(actualAmount)) && (
                                <div className={styles.amountComparison}>
                                    {(() => {
                                        const status = getAmountStatus(verifyingPayment.amount, parseFloat(actualAmount))
                                        return (
                                            <div className={`${styles.comparisonAlert} ${styles[status.color]}`}>
                                                <AlertCircle size={18} />
                                                <span>{status.message}</span>
                                            </div>
                                        )
                                    })()}
                                </div>
                            )}

                            {/* Rejection Reason */}
                            <div className={styles.inputGroup}>
                                <label>Rejection Reason (if rejecting)</label>
                                <textarea
                                    value={rejectionReason}
                                    onChange={e => setRejectionReason(e.target.value)}
                                    placeholder="e.g., Amount mismatch, Invalid UTR, etc."
                                    rows={3}
                                />
                            </div>

                            {/* Action Buttons */}
                            <div className={styles.modalActions}>
                                <button
                                    className={styles.approveBtn}
                                    onClick={() => handleVerify(true)}
                                    disabled={processing === verifyingPayment.id}
                                >
                                    <Check size={18} />
                                    Approve & Upgrade
                                </button>
                                <button
                                    className={styles.rejectBtnModal}
                                    onClick={() => handleVerify(false)}
                                    disabled={processing === verifyingPayment.id}
                                >
                                    <X size={18} />
                                    Reject Payment
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
