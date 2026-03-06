/**
 * In-memory sliding window rate limiter.
 * No Redis dependency — works with Next.js edge/server runtime.
 *
 * Usage:
 *   const result = checkRateLimit('ip:1.2.3.4', 5, 15 * 60 * 1000)
 *   if (!result.allowed) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
 */

interface WindowEntry {
    timestamps: number[]
    lockedUntil?: number
}

const store = new Map<string, WindowEntry>()

// Cleanup old entries every 5 minutes to prevent unbounded memory growth
setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of store.entries()) {
        const hasRecentTimestamps = entry.timestamps.some(t => now - t < 60 * 60 * 1000)
        const isLocked = entry.lockedUntil && entry.lockedUntil > now
        if (!hasRecentTimestamps && !isLocked) {
            store.delete(key)
        }
    }
}, 5 * 60 * 1000)

export interface RateLimitResult {
    allowed: boolean
    remaining: number
    resetAt: number   // epoch ms
    retryAfter?: number  // seconds until allowed (if blocked)
}

/**
 * Check and record a rate limit attempt.
 * @param key       Unique key (e.g. "ip:1.2.3.4" or "email:user@example.com")
 * @param limit     Max allowed requests in the window
 * @param windowMs  Window duration in milliseconds
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
    const now = Date.now()
    const entry = store.get(key) ?? { timestamps: [] }

    // Check if key is hard-locked (account lockout)
    if (entry.lockedUntil && now < entry.lockedUntil) {
        return {
            allowed: false,
            remaining: 0,
            resetAt: entry.lockedUntil,
            retryAfter: Math.ceil((entry.lockedUntil - now) / 1000),
        }
    }

    // Prune timestamps outside the sliding window
    const windowStart = now - windowMs
    entry.timestamps = entry.timestamps.filter(t => t > windowStart)

    // Record this attempt
    entry.timestamps.push(now)
    store.set(key, entry)

    const count = entry.timestamps.length
    const resetAt = (entry.timestamps[0] ?? now) + windowMs

    if (count > limit) {
        return {
            allowed: false,
            remaining: 0,
            resetAt,
            retryAfter: Math.ceil((resetAt - now) / 1000),
        }
    }

    return {
        allowed: true,
        remaining: limit - count,
        resetAt,
    }
}

/**
 * Hard-lock a key for a fixed duration (e.g. account lockout after too many failures).
 * This lock persists regardless of the sliding window.
 */
export function lockKey(key: string, durationMs: number): void {
    const entry = store.get(key) ?? { timestamps: [] }
    entry.lockedUntil = Date.now() + durationMs
    store.set(key, entry)
}

/**
 * Clear all rate limit data for a key (call on successful login to reset IP counter).
 */
export function clearRateLimit(key: string): void {
    store.delete(key)
}

/**
 * Get the count of attempts for a key in the last windowMs.
 */
export function getAttemptCount(key: string, windowMs: number): number {
    const now = Date.now()
    const entry = store.get(key)
    if (!entry) return 0
    return entry.timestamps.filter(t => now - t < windowMs).length
}
