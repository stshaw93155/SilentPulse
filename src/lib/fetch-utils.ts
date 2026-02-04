/**
 * Safely parse JSON from a fetch response
 * Returns parsed data if successful, or throws an error with a user-friendly message
 */
export async function safeJsonParse<T = any>(response: Response): Promise<T> {
    // Check if response is OK
    if (!response.ok) {
        // Try to get error message from JSON if available
        const contentType = response.headers.get('content-type')
        if (contentType?.includes('application/json')) {
            try {
                const errorData = await response.json()
                throw new Error(errorData.error || errorData.message || `HTTP ${response.status}`)
            } catch (parseError) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`)
            }
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    // Check content type is JSON
    const contentType = response.headers.get('content-type')
    if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response')
    }

    return response.json()
}

/**
 * Safely parse JSON with fallback value
 */
export async function safeJsonParseOrDefault<T>(response: Response, defaultValue: T): Promise<T> {
    try {
        return await safeJsonParse<T>(response)
    } catch {
        return defaultValue
    }
}
