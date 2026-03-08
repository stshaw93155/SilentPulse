'use client'
import styles from './Toggle.module.css'

interface ToggleProps {
    enabled: boolean
    onChange: (v: boolean) => void
    disabled?: boolean
    danger?: boolean
}

export function Toggle({ enabled, onChange, disabled, danger }: ToggleProps) {
    return (
        <button
            role="switch"
            aria-checked={enabled}
            disabled={disabled}
            className={`${styles.toggle} ${enabled ? (danger ? styles.toggleDanger : styles.toggleOn) : ''} ${disabled ? styles.disabled : ''}`}
            onClick={() => !disabled && onChange(!enabled)}
        >
            <span className={styles.circle} />
        </button>
    )
}
