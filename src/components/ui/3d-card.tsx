'use client'

import React, {
    createContext,
    useContext,
    useState,
    useRef,
    useCallback,
} from 'react'
import styles from './3d-card.module.css'

// ── Context ──────────────────────────────────────────────
interface MousePosition {
    x: number
    y: number
}

const MouseCtx = createContext<MousePosition>({ x: 0, y: 0 })

// ── CardContainer ────────────────────────────────────────
// Wraps the card in a perspective parent and tracks mouse.

interface CardContainerProps {
    children: React.ReactNode
    className?: string
    containerClassName?: string
}

export function CardContainer({
    children,
    className = '',
    containerClassName = '',
}: CardContainerProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const [isHovered, setIsHovered] = useState(false)
    const [rotation, setRotation] = useState({ x: 0, y: 0 })
    const [mouse, setMouse] = useState<MousePosition>({ x: 0, y: 0 })

    const handleMouseMove = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            if (!containerRef.current) return
            const rect = containerRef.current.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top
            const centerX = rect.width / 2
            const centerY = rect.height / 2

            setRotation({
                x: ((y - centerY) / centerY) * -12,
                y: ((x - centerX) / centerX) * 12,
            })
            setMouse({
                x: (x / rect.width) * 100,
                y: (y / rect.height) * 100,
            })
        },
        [],
    )

    const handleMouseEnter = useCallback(() => setIsHovered(true), [])

    const handleMouseLeave = useCallback(() => {
        setIsHovered(false)
        setRotation({ x: 0, y: 0 })
        setMouse({ x: 50, y: 50 })
    }, [])

    return (
        <MouseCtx.Provider value={mouse}>
            <div
                className={`${styles.perspective} ${containerClassName}`}
                ref={containerRef}
                onMouseMove={handleMouseMove}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
            >
                <div
                    className={`${styles.body} ${className}`}
                    style={{
                        transform: isHovered
                            ? `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) scale3d(1.04,1.04,1.04)`
                            : 'rotateX(0deg) rotateY(0deg) scale3d(1,1,1)',
                    }}
                >
                    {/* Glare */}
                    <div
                        className={styles.glare}
                        style={{
                            background: isHovered
                                ? `radial-gradient(circle at ${mouse.x}% ${mouse.y}%, rgba(255,255,255,0.18) 0%, transparent 55%)`
                                : 'none',
                        }}
                    />
                    {children}
                </div>
            </div>
        </MouseCtx.Provider>
    )
}

// ── CardBody ─────────────────────────────────────────────
// Simple wrapper for card content with preserve-3d.

interface CardBodyProps {
    children: React.ReactNode
    className?: string
}

export function CardBody({ children, className = '' }: CardBodyProps) {
    return (
        <div className={`${styles.content} ${className}`}>
            {children}
        </div>
    )
}

// ── CardItem ─────────────────────────────────────────────
// Each item can specify its own translateZ depth.
// Supports `as` prop for rendering different elements.

interface CardItemProps {
    children: React.ReactNode
    className?: string
    translateZ?: number | string
    as?: React.ElementType
    [key: string]: unknown
}

export function CardItem({
    children,
    className = '',
    translateZ = 0,
    as: Component = 'div',
    ...rest
}: CardItemProps) {
    const z = typeof translateZ === 'string' ? parseFloat(translateZ) : translateZ

    return (
        <Component
            className={`${styles.item} ${className}`}
            style={{
                transform: `translateZ(${z}px)`,
            }}
            {...rest}
        >
            {children}
        </Component>
    )
}
