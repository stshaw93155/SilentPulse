'use client'
import styles from './StatCard.module.css'
import React from 'react'

interface StatCardProps {
    title: string
    value: string | number
    icon?: React.ReactNode
    delta?: number        // e.g. +12.5 = +12.5%, -3.2 = -3.2%
    deltaLabel?: string   // e.g. "vs last month"
    sub?: string          // optional muted subtext
    color?: string        // accent color for value
    animDelay?: number    // stagger delay in ms
    children?: React.ReactNode // optional bottom content slot
}

export function StatCard({ title, value, icon, delta, deltaLabel = 'vs last period', sub, color, animDelay = 0, children }: StatCardProps) {
    const isUp = delta !== undefined && delta >= 0
    const isDown = delta !== undefined && delta < 0
    return (
        <div className={styles.card} style={{ animationDelay: `${animDelay}ms` }}>
            <div className={styles.header}>
                <span className={styles.title}>{title}</span>
                {icon && <span className={styles.icon}>{icon}</span>}
            </div>
            <div className={styles.value} style={color ? { color } : {}}>
                {value}
            </div>
            {delta !== undefined && (
                <div className={`${styles.delta} ${isUp ? styles.deltaUp : isDown ? styles.deltaDown : ''}`}>
                    <span>{isUp ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}%</span>
                    <span className={styles.deltaLabel}>{deltaLabel}</span>
                </div>
            )}
            {sub && <div className={styles.sub}>{sub}</div>}
            {children}
        </div>
    )
}
