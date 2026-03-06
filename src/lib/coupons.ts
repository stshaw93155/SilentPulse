/**
 * Coupon Code System
 * Manages coupon codes for promotional upgrades
 */

export interface Coupon {
    code: string
    planTier: 'STARTER' | 'FREELANCER' | 'AGENCY' | 'PRO_AGENCY' | 'ENTERPRISE'
    durationDays: number
    maxUses: number
    currentUses: number
    expiresAt: Date | null
    isActive: boolean
}

// In-memory coupon storage (for MVP - can be moved to database later)
const COUPONS: Map<string, Coupon> = new Map()

// Track which users have used which coupons
const COUPON_USAGE: Map<string, Set<string>> = new Map()

/**
 * Initialize default coupon codes
 */
export function initializeCoupons() {
    const defaultCoupons: Coupon[] = [
        {
            code: 'PROTRIAL7',
            planTier: 'FREELANCER',
            durationDays: 7,
            maxUses: 100,
            currentUses: 0,
            expiresAt: null, // Never expires
            isActive: true,
        },
        {
            code: 'WELCOME2026',
            planTier: 'FREELANCER',
            durationDays: 7,
            maxUses: 50,
            currentUses: 0,
            expiresAt: new Date('2026-12-31'),
            isActive: true,
        },
        {
            code: 'SILENTPULSE7',
            planTier: 'FREELANCER',
            durationDays: 7,
            maxUses: 200,
            currentUses: 0,
            expiresAt: null,
            isActive: true,
        },
        {
            code: 'PRO-FREE-TRIAL',
            planTier: 'FREELANCER',
            durationDays: 7,
            maxUses: 500,
            currentUses: 0,
            expiresAt: null,
            isActive: true,
        },
        // ── Owner lifetime promo code ──
        {
            code: 'BROK-LIFETIME-OWNER',
            planTier: 'ENTERPRISE',
            durationDays: 36500, // ~100 years = lifetime
            maxUses: 1,
            currentUses: 0,
            expiresAt: null,
            isActive: true,
        },
        // ── Personal owner ENTERPRISE code (robust, multi-use for restarts) ──
        {
            code: 'SP-AARYA-ENT26',
            planTier: 'ENTERPRISE',
            durationDays: 36500, // lifetime
            maxUses: 10, // allows multiple redemptions across server restarts
            currentUses: 0,
            expiresAt: null,
            isActive: true,
        },
    ]

    defaultCoupons.forEach(coupon => {
        COUPONS.set(coupon.code, coupon)
        COUPON_USAGE.set(coupon.code, new Set())
    })
}

// Initialize coupons on module load
initializeCoupons()

/**
 * Validate if a coupon code is valid
 */
export function validateCoupon(code: string, userId: string): {
    valid: boolean
    error?: string
    coupon?: Coupon
} {
    const normalizedCode = code.trim().toUpperCase()
    const coupon = COUPONS.get(normalizedCode)

    if (!coupon) {
        return { valid: false, error: 'Invalid coupon code' }
    }

    if (!coupon.isActive) {
        return { valid: false, error: 'This coupon is no longer active' }
    }

    if (coupon.expiresAt && new Date() > coupon.expiresAt) {
        return { valid: false, error: 'This coupon has expired' }
    }

    if (coupon.currentUses >= coupon.maxUses) {
        return { valid: false, error: 'This coupon has reached its maximum usage limit' }
    }

    // Check if user has already used this coupon
    const usageSet = COUPON_USAGE.get(normalizedCode)
    if (usageSet?.has(userId)) {
        return { valid: false, error: 'You have already used this coupon' }
    }

    return { valid: true, coupon }
}

/**
 * Redeem a coupon for a user
 */
export function redeemCoupon(code: string, userId: string): {
    success: boolean
    error?: string
    planTier?: string
    expiresAt?: Date
} {
    const normalizedCode = code.trim().toUpperCase()
    const validation = validateCoupon(normalizedCode, userId)

    if (!validation.valid || !validation.coupon) {
        return { success: false, error: validation.error }
    }

    const coupon = validation.coupon
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + coupon.durationDays)

    // Mark coupon as used by this user
    const usageSet = COUPON_USAGE.get(normalizedCode)
    if (usageSet) {
        usageSet.add(userId)
    }

    // Increment usage count
    coupon.currentUses++

    return {
        success: true,
        planTier: coupon.planTier,
        expiresAt,
    }
}

/**
 * Generate a random coupon code
 */
export function generateCouponCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    const segments = 2
    const segmentLength = 4

    const code = Array.from({ length: segments }, () => {
        return Array.from({ length: segmentLength }, () =>
            chars[Math.floor(Math.random() * chars.length)]
        ).join('')
    }).join('-')

    return `PRO-${code}`
}

/**
 * Create a new coupon
 */
export function createCoupon(coupon: Omit<Coupon, 'currentUses'>): boolean {
    const normalizedCode = coupon.code.trim().toUpperCase()

    if (COUPONS.has(normalizedCode)) {
        return false // Coupon already exists
    }

    COUPONS.set(normalizedCode, {
        ...coupon,
        code: normalizedCode,
        currentUses: 0,
    })

    COUPON_USAGE.set(normalizedCode, new Set())
    return true
}

/**
 * Get all active coupons (admin only)
 */
export function getAllCoupons(): Coupon[] {
    return Array.from(COUPONS.values())
}

/**
 * Get coupon statistics
 */
export function getCouponStats(code: string): {
    exists: boolean
    usageCount?: number
    remainingUses?: number
} {
    const normalizedCode = code.trim().toUpperCase()
    const coupon = COUPONS.get(normalizedCode)

    if (!coupon) {
        return { exists: false }
    }

    return {
        exists: true,
        usageCount: coupon.currentUses,
        remainingUses: coupon.maxUses - coupon.currentUses,
    }
}
