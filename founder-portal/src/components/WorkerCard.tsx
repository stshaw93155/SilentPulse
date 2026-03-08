'use client'
import styles from './WorkerCard.module.css'
import { Server } from 'iconoir-react'

function timeAgo(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime()
    const s = Math.floor(diff / 1000)
    if (s < 60) return `${s}s ago`
    const m = Math.floor(s / 60)
    if (m < 60) return `${m}m ago`
    return `${Math.floor(m / 60)}h ago`
}

export interface WorkerData {
    name: string
    status: string
    checksToday: number
    avgTime: string
    lastRun: string | null
}

export function WorkerCard({ worker }: { worker: WorkerData }) {
    const isOnline = worker.status === 'running' || worker.status === 'idle'
    const isWarning = worker.status === 'slow'
    return (
        <div className={`${styles.card} ${!isOnline && !isWarning ? styles.cardOffline : isWarning ? styles.cardWarning : ''}`}>
            <div className={styles.header}>
                <div className={styles.statusIndicator} style={{
                    background: isOnline ? 'var(--green)' : isWarning ? 'var(--amber)' : 'var(--red)'
                }} />
                <Server width={15} height={15} strokeWidth={1.5} color={isOnline ? 'var(--green)' : isWarning ? 'var(--amber)' : 'var(--red)'} />
                <span className={styles.name}>{worker.name}</span>
                <span className={styles.statusBadge} style={{
                    background: isOnline ? 'var(--green-light)' : isWarning ? 'var(--amber-light)' : 'var(--red-light)',
                    color: isOnline ? 'var(--green-text)' : isWarning ? 'var(--amber-text)' : 'var(--red-text)',
                }}>
                    {worker.status}
                </span>
            </div>
            <div className={styles.stats}>
                <div className={styles.stat}>
                    <span className={styles.statLabel}>Today</span>
                    <span className={styles.statVal}>{worker.checksToday.toLocaleString()}</span>
                </div>
                <div className={styles.stat}>
                    <span className={styles.statLabel}>Avg time</span>
                    <span className={styles.statVal}>{worker.avgTime}</span>
                </div>
                <div className={styles.stat}>
                    <span className={styles.statLabel}>Last run</span>
                    <span className={styles.statVal}>{worker.lastRun ? timeAgo(worker.lastRun) : '—'}</span>
                </div>
            </div>
        </div>
    )
}
