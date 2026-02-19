/**
 * Alert Context Engine
 * Builds comprehensive context for all incidents to make alerts explainable
 */

import prisma from '@/lib/database'

export interface AlertContext {
    incident: {
        type: 'DOWNTIME' | 'DEGRADATION' | 'BROKEN_LINK' | 'SSL_EXPIRY' | 'CONTENT_CHANGE'
        severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
        detectedAt: Date
        firstSeenAt?: Date
    }

    rootCauseHints: {
        deploymentCorrelation?: {
            deployedAt: Date
            timeSinceDeployment: string
            version?: string
            deploymentMethod?: string
        }
        trafficPattern?: {
            normalTraffic: number
            currentTraffic: number
            changePercentage: string
            trend: 'SPIKE' | 'DROP' | 'STABLE'
        }
        geographicPattern?: {
            affectedRegions: string[]
            totalRegions: number
        }
        errorPattern?: {
            commonError: boolean
            previousOccurrences: number
            typicalCause: string
        }
    }

    impactAssessment: {
        affectedUrls: number
        trafficImpact: string // "37% of pages"
        revenueImpact: 'HIGH' | 'MEDIUM' | 'LOW'
        seoImpact: 'HIGH' | 'MEDIUM' | 'LOW'
        estimatedAffectedUsers?: number
    }

    historicalContext: {
        similarIncidentsCount: number
        avgResolutionTime: string
        lastOccurrence?: Date
        lastResolutionMethod?: string
    }
}

/**
 * Build comprehensive context for an alert
 */
export async function buildAlertContext(
    websiteId: string,
    incidentType: AlertContext['incident']['type'],
    errorDetails: {
        errorCode?: number
        errorMessage?: string
        affectedUrl?: string
        responseTime?: number
    }
): Promise<AlertContext> {
    const now = new Date()

    // Calculate severity based on incident type and error details
    const severity = calculateSeverity(incidentType, errorDetails)

    // Build root cause hints
    const rootCauseHints = await buildRootCauseHints(websiteId, incidentType, errorDetails, now)

    // Build impact assessment
    const impactAssessment = await buildImpactAssessment(websiteId, incidentType, errorDetails)

    // Build historical context
    const historicalContext = await buildHistoricalContext(websiteId, incidentType)

    return {
        incident: {
            type: incidentType,
            severity,
            detectedAt: now,
        },
        rootCauseHints,
        impactAssessment,
        historicalContext,
    }
}

/**
 * Calculate incident severity
 */
function calculateSeverity(
    incidentType: AlertContext['incident']['type'],
    errorDetails: any
): AlertContext['incident']['severity'] {
    // Critical: Site completely down or SSL expired
    if (incidentType === 'DOWNTIME' && (!errorDetails.errorCode || errorDetails.errorCode >= 500)) {
        return 'CRITICAL'
    }
    if (incidentType === 'SSL_EXPIRY') {
        return 'CRITICAL'
    }

    // High: Degraded performance or critical element changed
    if (incidentType === 'DEGRADATION') {
        return 'HIGH'
    }
    if (incidentType === 'CONTENT_CHANGE') {
        return 'HIGH'
    }

    // Medium/Low: Broken links (depends on impact)
    if (incidentType === 'BROKEN_LINK') {
        return 'MEDIUM' // Will be upgraded based on impact
    }

    return 'MEDIUM'
}

/**
 * Build root cause hints
 */
async function buildRootCauseHints(
    websiteId: string,
    incidentType: string,
    errorDetails: any,
    now: Date
): Promise<AlertContext['rootCauseHints']> {
    const hints: AlertContext['rootCauseHints'] = {}

    // Check for recent deployments (within last 30 minutes)
    const recentDeployment = await prisma.deployment.findFirst({
        where: {
            websiteId,
            deployedAt: {
                gte: new Date(now.getTime() - 30 * 60 * 1000),
            },
        },
        orderBy: { deployedAt: 'desc' },
    })

    if (recentDeployment) {
        const timeSince = now.getTime() - new Date(recentDeployment.deployedAt).getTime()
        const minutes = Math.floor(timeSince / 60000)

        hints.deploymentCorrelation = {
            deployedAt: recentDeployment.deployedAt,
            timeSinceDeployment: minutes < 60
                ? `${minutes} minute${minutes !== 1 ? 's' : ''}`
                : `${Math.floor(minutes / 60)} hour${Math.floor(minutes / 60) !== 1 ? 's' : ''}`,
            version: recentDeployment.version || undefined,
            deploymentMethod: recentDeployment.deploymentMethod || undefined,
        }
    }

    // Analyze error patterns
    if (errorDetails.errorCode) {
        const commonErrors: Record<number, string> = {
            500: 'Internal server error - Often caused by application crashes, database connection issues, or configuration errors',
            502: 'Bad gateway - Load balancer cannot reach backend servers',
            503: 'Service unavailable - Server is overloaded or undergoing maintenance',
            504: 'Gateway timeout - Backend server took too long to respond',
            404: 'Not found - Resource has been moved or deleted',
            403: 'Forbidden - Permission or authentication issue',
        }

        if (commonErrors[errorDetails.errorCode]) {
            hints.errorPattern = {
                commonError: true,
                previousOccurrences: 0, // TODO: Count from history
                typicalCause: commonErrors[errorDetails.errorCode],
            }
        }
    }

    return hints
}

/**
 * Build impact assessment
 */
async function buildImpactAssessment(
    websiteId: string,
    incidentType: string,
    errorDetails: any
): Promise<AlertContext['impactAssessment']> {
    const assessment: AlertContext['impactAssessment'] = {
        affectedUrls: 1,
        trafficImpact: 'Unknown',
        revenueImpact: 'MEDIUM',
        seoImpact: 'MEDIUM',
    }

    // Check if affected URL is a revenue page
    if (errorDetails.affectedUrl) {
        const trafficData = await prisma.trafficSnapshot.findFirst({
            where: {
                websiteId,
                pageUrl: errorDetails.affectedUrl,
            },
            orderBy: { recordedAt: 'desc' },
        })

        if (trafficData) {
            assessment.trafficImpact = `${trafficData.trafficPercentage?.toFixed(1) || '0'}% of site traffic`
            assessment.revenueImpact = trafficData.isRevenuePage ? 'HIGH' : 'LOW'
            assessment.seoImpact = trafficData.seoImportance as any || 'MEDIUM'

            if (trafficData.uniqueVisitorsCount) {
                assessment.estimatedAffectedUsers = trafficData.uniqueVisitorsCount
            }
        }
    }

    // For broken links, count how many links are affected
    if (incidentType === 'BROKEN_LINK') {
        const brokenLinksCount = await prisma.brokenLink.count({
            where: {
                websiteId,
                isResolved: false,
            },
        })

        assessment.affectedUrls = brokenLinksCount

        // Upgrade severity if many links broken
        if (brokenLinksCount > 10) {
            assessment.revenueImpact = 'HIGH'
            assessment.seoImpact = 'HIGH'
        }
    }

    return assessment
}

/**
 * Build historical context
 */
async function buildHistoricalContext(
    websiteId: string,
    incidentType: string
): Promise<AlertContext['historicalContext']> {
    // Find similar past incidents
    const similarIncidents = await prisma.alertIncident.findMany({
        where: {
            websiteId,
            incidentType,
            resolvedAt: { not: null },
        },
        orderBy: { detectedAt: 'desc' },
        take: 10,
    })

    const resolutionTimes = similarIncidents
        .filter(i => i.resolutionTimeSeconds)
        .map(i => i.resolutionTimeSeconds!)

    const avgResolutionSeconds = resolutionTimes.length > 0
        ? resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length
        : 0

    const avgResolutionTime = avgResolutionSeconds > 0
        ? formatDuration(avgResolutionSeconds)
        : 'No historical data'

    const lastIncident = similarIncidents[0]

    return {
        similarIncidentsCount: similarIncidents.length,
        avgResolutionTime,
        lastOccurrence: lastIncident?.detectedAt,
        lastResolutionMethod: lastIncident?.resolutionNotes || undefined,
    }
}

/**
 * Format duration in seconds to human-readable string
 */
function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds} seconds`
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`
    return `${Math.floor(seconds / 3600)} hours ${Math.floor((seconds % 3600) / 60)} minutes`
}

/**
 * Create an alert incident in the database
 */
export async function createAlertIncident(
    websiteId: string,
    context: AlertContext,
    errorDetails: {
        errorCode?: number
        errorMessage?: string
        affectedUrl?: string
        responseTime?: number
    }
) {
    return await prisma.alertIncident.create({
        data: {
            websiteId,
            incidentType: context.incident.type,
            severity: context.incident.severity,
            detectedAt: context.incident.detectedAt,
            firstSeenAt: context.incident.firstSeenAt,

            errorCode: errorDetails.errorCode,
            errorMessage: errorDetails.errorMessage,
            affectedUrl: errorDetails.affectedUrl,
            responseTime: errorDetails.responseTime,

            rootCauseHints: JSON.stringify(context.rootCauseHints),
            impactAssessment: JSON.stringify(context.impactAssessment),
            similarIncidentsCount: context.historicalContext.similarIncidentsCount,
        },
    })
}

/**
 * Resolve an alert incident
 */
export async function resolveAlertIncident(
    incidentId: string,
    resolutionNotes?: string,
    autoResolved: boolean = false
) {
    const incident = await prisma.alertIncident.findUnique({
        where: { id: incidentId },
    })

    if (!incident || incident.resolvedAt) {
        return null
    }

    const resolvedAt = new Date()
    const resolutionTimeSeconds = Math.floor(
        (resolvedAt.getTime() - new Date(incident.detectedAt).getTime()) / 1000
    )

    return await prisma.alertIncident.update({
        where: { id: incidentId },
        data: {
            resolvedAt,
            resolutionTimeSeconds,
            autoResolved,
            resolutionNotes,
        },
    })
}
