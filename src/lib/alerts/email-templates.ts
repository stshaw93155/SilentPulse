/**
 * Enhanced Alert Email Templates
 * Provides contextual, explainable alerts instead of basic notifications
 */

import { AlertContext } from './context-engine'

interface EmailTemplateData {
    websiteName: string
    websiteUrl: string
    incident: AlertContext
    incidentUrl: string // Link to incident detail page
}

/**
 * Generate explainable alert email subject
 */
export function generateAlertSubject(data: EmailTemplateData): string {
    const { incident, websiteName } = data

    const severityEmoji = {
        CRITICAL: '🔴',
        HIGH: '🟠',
        MEDIUM: '🟡',
        LOW: '🔵',
    }[incident.incident.severity]

    const incidentTypeLabel = {
        DOWNTIME: 'Service Down',
        DEGRADATION: 'Performance Degradation',
        BROKEN_LINK: 'Broken Link Detected',
        SSL_EXPIRY: 'SSL Certificate Issue',
        CONTENT_CHANGE: 'Critical Content Changed',
    }[incident.incident.type]

    return `${severityEmoji} ${incident.incident.severity}: ${incidentTypeLabel} - ${websiteName}`
}

/**
 * Generate explainable alert email body
 */
export function generateAlertBody(data: EmailTemplateData): string {
    const { incident, websiteName, websiteUrl, incidentUrl } = data

    return `
━━━════════════════════════════════
🔴 INCIDENT DETECTED

${getSeverityBanner(incident.incident.severity)}

Website: ${websiteName}
URL: ${websiteUrl}
Detected: ${formatTimestamp(incident.incident.detectedAt)}
Severity: ${incident.incident.severity}

${getIncidentDescription(incident)}

━━━════════════════════════════════
🧠 ROOT CAUSE HINTS

${formatRootCauseHints(incident)}

━━━════════════════════════════════
📊 IMPACT ASSESSMENT

${formatImpactAssessment(incident)}

━━━════════════════════════════════
📈 HISTORICAL CONTEXT

${formatHistoricalContext(incident)}

━━━════════════════════════════════
🔗 ACTIONS

View Full Incident Report:
${incidentUrl}

━━━════════════════════════════════
    `.trim()
}

function getSeverityBanner(severity: string): string {
    switch (severity) {
        case 'CRITICAL':
            return '⚠️  IMMEDIATE ACTION REQUIRED'
        case 'HIGH':
            return '⚠️  URGENT'
        case 'MEDIUM':
            return 'ℹ️  ACTION RECOMMENDED'
        default:
            return 'ℹ️  Notification'
    }
}

function getIncidentDescription(incident: AlertContext): string {
    switch (incident.incident.type) {
        case 'DOWNTIME':
            return `Your website is currently unreachable.`
        case 'DEGRADATION':
            return `Performance issues detected.`
        case 'BROKEN_LINK':
            return `Broken links affecting user experience and SEO.`
        case 'SSL_EXPIRY':
            return `SSL certificate issue detected.`
        case 'CONTENT_CHANGE':
            return `Critical content changed unexpectedly.`
        default:
            return `Incident detected.`
    }
}

function formatRootCauseHints(incident: AlertContext): string {
    const hints: string[] = []
    const { rootCauseHints } = incident

    if (rootCauseHints.deploymentCorrelation) {
        const deploy = rootCauseHints.deploymentCorrelation
        hints.push(`⏱️  Deployment: ${deploy.timeSinceDeployment} before incident${deploy.version ? ` (${deploy.version})` : ''}`)
    }

    if (rootCauseHints.errorPattern) {
        const error = rootCauseHints.errorPattern
        hints.push(`🔍 ${error.typicalCause}`)
    }

    if (hints.length === 0) {
        return 'Analyzing root cause...'
    }

    return hints.join('\n')
}

function formatImpactAssessment(incident: AlertContext): string {
    const { impactAssessment } = incident
    return `Traffic Impact: ${impactAssessment.trafficImpact}
Revenue Impact: ${getImpactLabel(impactAssessment.revenueImpact)}
SEO Impact: ${getImpactLabel(impactAssessment.seoImpact)}`
}

function formatHistoricalContext(incident: AlertContext): string {
    const { historicalContext } = incident
    return `Similar incidents: ${historicalContext.similarIncidentsCount}
Avg resolution: ${historicalContext.avgResolutionTime}`
}

function getImpactLabel(level: 'HIGH' | 'MEDIUM' | 'LOW'): string {
    return { HIGH: '🔴 HIGH', MEDIUM: '🟡 MEDIUM', LOW: '🟢 LOW' }[level]
}

function formatTimestamp(date: Date): string {
    return new Date(date).toLocaleString()
}
