'use client'

import { useEffect, useState } from 'react'
import styles from '@/app/dashboard/dashboard.module.css'

export default function DashboardMain({
    children,
}: {
    children: React.ReactNode
}) {
    const [isCollapsed, setIsCollapsed] = useState(false)

    useEffect(() => {
        // Listen for sidebar collapse events
        const handleSidebarToggle = (e: CustomEvent) => {
            setIsCollapsed(e.detail.collapsed)
        }

        window.addEventListener('sidebar-toggle' as any, handleSidebarToggle)

        return () => {
            window.removeEventListener('sidebar-toggle' as any, handleSidebarToggle)
        }
    }, [])

    return (
        <div className={`${styles.main} ${isCollapsed ? styles.mainCollapsed : ''}`}>
            {children}
        </div>
    )
}
