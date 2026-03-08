'use client'
import { useState } from 'react'
import styles from './Modal.module.css'
import { WarningTriangle } from 'iconoir-react'

interface ConfirmModalProps {
    title: string
    description: string
    confirmText?: string      // text user must type (default: 'CONFIRM')
    actionLabel: string       // label for the action button
    onConfirm: () => void
    onCancel: () => void
    danger?: boolean
}

export function ConfirmModal({ title, description, confirmText = 'CONFIRM', actionLabel, onConfirm, onCancel, danger = false }: ConfirmModalProps) {
    const [val, setVal] = useState('')
    const canConfirm = val === confirmText

    return (
        <div className={styles.overlay} onClick={onCancel}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                {danger && (
                    <div className={styles.dangerIcon}>
                        <WarningTriangle width={24} height={24} strokeWidth={1.5} color="#dc2626" />
                    </div>
                )}
                <h2 className={styles.title}>{title}</h2>
                <p className={styles.desc}>{description}</p>
                {confirmText && (
                    <>
                        <p className={styles.hint}>
                            Type <code className={styles.code}>{confirmText}</code> to proceed:
                        </p>
                        <input
                            className={styles.input}
                            value={val}
                            onChange={e => setVal(e.target.value)}
                            placeholder={confirmText}
                            autoFocus
                        />
                    </>
                )}
                <div className={styles.actions}>
                    <button className={styles.btnCancel} onClick={onCancel}>Cancel</button>
                    <button
                        className={`${styles.btnConfirm} ${danger ? styles.btnDanger : styles.btnNeutral}`}
                        disabled={!!confirmText && !canConfirm}
                        onClick={onConfirm}
                    >
                        {actionLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}
