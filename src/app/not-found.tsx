'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react'
import styles from './not-found.module.css'

export default function NotFound() {
    const [gameState, setGameState] = useState<'start' | 'playing' | 'won'>('start')
    const [timeLeft, setTimeLeft] = useState(15)

    // Wire game state
    // We have 4 wires on left (sources) and 4 on right (targets)
    // Users must drag/click to connect them correctly
    const [connections, setConnections] = useState<{ [key: number]: number }>({})
    const [selectedSource, setSelectedSource] = useState<number | null>(null)

    const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'] // Red, Blue, Green, Yellow

    // Shuffle targets for the game on mount
    const [shuffledTargets, setShuffledTargets] = useState<number[]>([0, 1, 2, 3])

    useEffect(() => {
        if (gameState === 'start') {
            setShuffledTargets([...[0, 1, 2, 3]].sort(() => Math.random() - 0.5))
            setConnections({})
            setTimeLeft(15)
        }
    }, [gameState])

    useEffect(() => {
        let timer: NodeJS.Timeout
        if (gameState === 'playing') {
            timer = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        setGameState('start') // Reset on fail (could add 'lost' state but let's keep it simple)
                        return 15
                    }
                    return prev - 1
                })
            }, 1000)
        }
        return () => clearInterval(timer)
    }, [gameState])

    const handleWireClick = (side: 'source' | 'target', index: number) => {
        if (gameState !== 'playing') {
            if (gameState === 'start') setGameState('playing')
            if (gameState === 'won') return
        }

        if (side === 'source') {
            // Check if already connected, remove connection if so
            const newConnections = { ...connections }
            if (newConnections[index] !== undefined) {
                delete newConnections[index]
                setConnections(newConnections)
            }
            setSelectedSource(index)
        } else {
            // Target clicked
            if (selectedSource !== null) {
                // Connect!
                const newConnections = { ...connections, [selectedSource]: index }
                setConnections(newConnections)
                setSelectedSource(null)

                // Check win condition
                if (Object.keys(newConnections).length === 4) {
                    // Validate correctness (colors must match)
                    // Source index matches color index. 
                    // We need to check if source color === target color
                    const allCorrect = Object.entries(newConnections).every(([src, tgt]) => {
                        const sourceColorIndex = parseInt(src)
                        const targetColorIndex = shuffledTargets[tgt]
                        return sourceColorIndex === targetColorIndex
                    })

                    if (allCorrect) {
                        setGameState('won')
                    } else {
                        // Some wrong? Auto-disconnect wrong ones or visually indicate?
                        // For simple UX, let's just let them be wrong until they fix it (visual feedback)
                        // Or auto-win if they just connect 4 (too easy?)
                        // Let's enforce color matching visually.
                    }
                }
            }
        }
    }

    // Helper to see if a source is connected
    const isSourceConnected = (idx: number) => connections[idx] !== undefined

    // Helper to see if a target is connected
    const isTargetConnected = (idx: number) => Object.values(connections).includes(idx)

    return (
        <div className={styles.container}>
            <div className={styles.content}>
                <div className={styles.header}>
                    <div className={styles.errorCode}>404</div>
                    <h1 className={styles.title}>Connection Lost</h1>
                    <p className={styles.description}>
                        Oops! The page you're looking for seems to have a broken link.
                        Can you help us fix the wiring while we search for it?
                    </p>
                </div>

                <div className={styles.gameBoard}>
                    {gameState === 'won' ? (
                        <div className={styles.winState}>
                            <CheckCircle size={64} className={styles.winIcon} />
                            <h2>Connection Restored!</h2>
                            <p>Great job! You fixed the broken links.</p>
                            <Link href="/dashboard" className={styles.homeBtn}>
                                Return to Dashboard
                            </Link>
                        </div>
                    ) : (
                        <div className={styles.wiresContainer}>
                            <div className={styles.wiresColumn}>
                                {colors.map((color, i) => (
                                    <button
                                        key={`src-${i}`}
                                        className={`${styles.wireEndpoint} ${selectedSource === i ? styles.selected : ''}`}
                                        style={{ backgroundColor: color }}
                                        onClick={() => handleWireClick('source', i)}
                                        disabled={isSourceConnected(i) && false} // Allow reconnecting
                                    >
                                        <div className={styles.wireLabel}></div>
                                    </button>
                                ))}
                            </div>

                            <div className={styles.wiresMiddle}>
                                {gameState === 'start' ? (
                                    <div className={styles.startOverlay}>
                                        <RefreshCw size={32} />
                                        <p>Click any wire to start!</p>
                                    </div>
                                ) : (
                                    <svg className={styles.svgWires}>
                                        {Object.entries(connections).map(([src, tgt]) => {
                                            const sourceY = (parseInt(src) * 60) + 30
                                            const targetY = (tgt * 60) + 30
                                            return (
                                                <line
                                                    key={`${src}-${tgt}`}
                                                    x1="0" y1={sourceY}
                                                    x2="100%" y2={targetY}
                                                    stroke={colors[parseInt(src)]}
                                                    strokeWidth="8"
                                                    strokeLinecap="round"
                                                />
                                            )
                                        })}
                                        {/* Draw currently dragging line? (Maybe too complex for MVP without mouse events) */}
                                    </svg>
                                )}
                            </div>

                            <div className={styles.wiresColumn}>
                                {shuffledTargets.map((colorIndex, i) => (
                                    <button
                                        key={`tgt-${i}`}
                                        className={`${styles.wireEndpoint}`}
                                        style={{ backgroundColor: colors[colorIndex] }}
                                        onClick={() => handleWireClick('target', i)}
                                    >
                                        <div className={styles.wireLabel}></div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {gameState === 'playing' && (
                        <div className={styles.timer}>
                            Time Left: {timeLeft}s
                        </div>
                    )}
                </div>

                <div className={styles.actions}>
                    <Link href="/dashboard" className={styles.backLink}>
                        <ArrowLeft size={18} />
                        Go Back Home
                    </Link>
                </div>
            </div>
        </div>
    )
}
