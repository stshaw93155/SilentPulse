'use client'
import { useEffect, useState, useCallback } from 'react'
import styles from './ActivityFeed.module.css'

interface ActivityEvent {
    id: string
    message: string
    detail: string
    time: string
    color: string
}

function timeAgo(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime()
    const s = Math.floor(diff / 1000)
    if (s < 60) return `${s}s ago`
    const m = Math.floor(s / 60)
    if (m < 60) return `${m}m ago`
    return `${Math.floor(m / 60)}h ago`
}

interface ActivityFeedProps {
    initialEvents?: ActivityEvent[]
}

export function ActivityFeed({ initialEvents = [] }: ActivityFeedProps) {
    const [events, setEvents] = useState<ActivityEvent[]>(initialEvents)

    const load = useCallback(async () => {
        const r = await fetch('/api/activity')
        if (r.ok) setEvents((await r.json()).events)
    }, [])

    useEffect(() => {
        if (initialEvents.length === 0) load()
        const timer = setInterval(load, 20000)
        return () => clearInterval(timer)
    }, [load, initialEvents.length])

    return (
        <div className={styles.feedCard}>
            <div className={styles.feedHeader}>
                <div className={styles.feedTitleRow}>
                    <span className={styles.feedTitle}>Live Activity</span>
                    <span className={styles.liveDot} />
                    <span className={styles.liveLabel}>Live</span>
                </div>
            </div>
            <div className={styles.feedList}>
                {events.length === 0
                    ? <p className={styles.empty}>No recent events</p>
                    : events.slice(0, 12).map(ev => (
                        <div key={ev.id} className={styles.feedItem}>
                            <span className={styles.dot} style={{ background: ev.color }} />
                            <div className={styles.feedText}>
                                <div className={styles.feedMsg}>{ev.message}</div>
                                <div className={styles.feedMeta}>{ev.detail} · {timeAgo(ev.time)}</div>
                            </div>
                        </div>
                    ))
                }
            </div>
        </div>
    )
}
