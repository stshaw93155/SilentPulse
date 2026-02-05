'use client'

import { useState } from 'react'
import { X, Shield } from 'lucide-react'
import styles from './BetaBanner.module.css'

export default function BetaBanner() {
    const [isVisible, setIsVisible] = useState(true)

    if (!isVisible) return null

    return (
        <div className={styles.banner}>
            <div className={styles.container}>
                <div className={styles.content}>
                    <div className={styles.badge}>
                        <Shield size={14} />
                        <span>BETA</span>
                    </div>
                    <p className={styles.text}>
                        We value your feedback to improve our system. Your data is encrypted, secured, and never sold.
                    </p>
                </div>
                <button
                    className={styles.closeBtn}
                    onClick={() => setIsVisible(false)}
                    aria-label="Close"
                >
                    <X size={16} />
                </button>
            </div>
        </div>
    )
}
