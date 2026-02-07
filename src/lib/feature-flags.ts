import 'server-only'

/**
 * Centralized Feature Flags & Kill Switches
 * Control all automated processes via environment variables
 */

// ====== KILL SWITCHES ======
// Set these to 'false' in production ENV to immediately stop processes

/**
 * Master kill switch for ALL cron jobs
 * Set ENABLE_CRON_JOBS=false to stop all automated checks
 */
export function isCronEnabled(): boolean {
    return process.env.ENABLE_CRON_JOBS !== 'false'
}

/**
 * Master kill switch for ALL email sending
 * Set ENABLE_EMAIL_SENDING=false to stop all emails
 */
export function isEmailEnabled(): boolean {
    return process.env.ENABLE_EMAIL_SENDING !== 'false'
}

// ====== GRANULAR CONTROLS ======

/**
 * Control uptime monitoring checks
 */
export function isUptimeChecksEnabled(): boolean {
    if (!isCronEnabled()) return false
    return process.env.ENABLE_UPTIME_CHECKS !== 'false'
}

/**
 * Control email marketing campaigns
 */
export function isEmailCampaignsEnabled(): boolean {
    if (!isCronEnabled() || !isEmailEnabled()) return false
    return process.env.ENABLE_EMAIL_CAMPAIGNS !== 'false'
}

/**
 * Control broken link scanning
 */
export function isBrokenLinkScansEnabled(): boolean {
    if (!isCronEnabled()) return false
    return process.env.ENABLE_BROKEN_LINK_SCANS !== 'false'
}

/**
 * Get all feature flag statuses (for admin dashboard)
 */
export function getFeatureFlags() {
    return {
        cronEnabled: isCronEnabled(),
        emailEnabled: isEmailEnabled(),
        uptimeChecks: isUptimeChecksEnabled(),
        emailCampaigns: isEmailCampaignsEnabled(),
        brokenLinkScans: isBrokenLinkScansEnabled(),
    }
}

/**
 * Check if a specific feature is enabled
 * Throws error if disabled (use for critical checks)
 */
export function assertFeatureEnabled(feature: 'cron' | 'email', context?: string) {
    const enabled = feature === 'cron' ? isCronEnabled() : isEmailEnabled()

    if (!enabled) {
        const message = `${feature.toUpperCase()} is disabled via kill switch${context ? `: ${context}` : ''}`
        throw new Error(message)
    }
}
