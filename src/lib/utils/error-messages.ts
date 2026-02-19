/**
 * Get user-friendly explanation for HTTP status codes and network errors
 */
export function getErrorExplanation(statusCode: number | null, errorType: string | null): string {
    if (!statusCode && errorType === 'Network Error') {
        return 'Connection failed - Server not responding or DNS issue'
    }

    if (!statusCode) {
        return 'Unknown error occurred'
    }

    // Client errors (4xx)
    if (statusCode === 400) return 'Bad Request - Invalid URL format'
    if (statusCode === 401) return 'Unauthorized - Login required'
    if (statusCode === 403) return 'Forbidden - Access denied to this page'
    if (statusCode === 404) return 'Not Found - Page doesn\'t exist'
    if (statusCode === 405) return 'Method Not Allowed - Invalid request method'
    if (statusCode === 408) return 'Timeout - Server took too long to respond'
    if (statusCode === 410) return 'Gone - Page permanently removed'
    if (statusCode === 429) return 'Too Many Requests - Rate limit exceeded'
    if (statusCode >= 400 && statusCode < 500) return 'Client Error - Problem with the request'

    // Server errors (5xx)
    if (statusCode === 500) return 'Server Error - Internal server malfunction'
    if (statusCode === 502) return 'Bad Gateway - Server received invalid response'
    if (statusCode === 503) return 'Service Unavailable - Server temporarily down'
    if (statusCode === 504) return 'Gateway Timeout - Server didn\'t respond in time'
    if (statusCode >= 500 && statusCode < 600) return 'Server Error - Problem with the server'

    // Redirect issues (3xx that shouldn't be broken)
    if (statusCode >= 300 && statusCode < 400) return 'Redirect Issue - Too many redirects'

    return `HTTP ${statusCode} - Unexpected status code`
}

/**
 * Format error type for display
 */
export function formatErrorType(statusCode: number | null, errorType: string | null): string {
    if (statusCode) {
        return `${statusCode}`
    }

    if (errorType === 'Network Error') {
        return 'NET_ERR'
    }

    return errorType || 'UNKNOWN'
}
