/**
 * Network Monitoring Checks
 * - TCP port check
 * - API endpoint check (custom HTTP probe)
 * - WebSocket check
 */

import * as net from 'net'

const DEFAULT_TIMEOUT = 10000

// ─────────────────────────────────────────────────────────────────
// 1. TCP PORT CHECK
// ─────────────────────────────────────────────────────────────────
export interface TcpResult {
    host: string
    port: number
    isOpen: boolean
    responseTime: number
    error?: string
    checkedAt: Date
}

export function checkTcpPort(host: string, port: number, timeout = DEFAULT_TIMEOUT): Promise<TcpResult> {
    return new Promise((resolve) => {
        const start = Date.now()
        const socket = new net.Socket()
        let resolved = false

        const done = (isOpen: boolean, error?: string) => {
            if (resolved) return
            resolved = true
            socket.destroy()
            resolve({
                host, port, isOpen,
                responseTime: Date.now() - start,
                error, checkedAt: new Date(),
            })
        }

        socket.setTimeout(timeout)
        socket.on('connect', () => done(true))
        socket.on('timeout', () => done(false, 'Connection timed out'))
        socket.on('error', (err) => done(false, err.message))
        socket.connect(port, host)
    })
}

// Common ports to check automatically
export const COMMON_PORTS: Array<{ port: number; label: string }> = [
    { port: 80, label: 'HTTP' },
    { port: 443, label: 'HTTPS' },
    { port: 22, label: 'SSH' },
    { port: 21, label: 'FTP' },
    { port: 25, label: 'SMTP' },
    { port: 587, label: 'SMTP (TLS)' },
    { port: 3306, label: 'MySQL' },
    { port: 5432, label: 'PostgreSQL' },
    { port: 6379, label: 'Redis' },
    { port: 27017, label: 'MongoDB' },
]

/**
 * Check multiple ports at once for a hostname.
 */
export async function checkMultiplePorts(host: string, ports: number[]): Promise<TcpResult[]> {
    return Promise.all(ports.map(port => checkTcpPort(host, port)))
}

// ─────────────────────────────────────────────────────────────────
// 2. API ENDPOINT CHECK
// ─────────────────────────────────────────────────────────────────
export interface ApiCheckResult {
    url: string
    method: string
    isUp: boolean
    statusCode: number | null
    responseTime: number
    responseBody?: string
    assertionsPassed: Assertion[]
    assertionsFailed: Assertion[]
    checkedAt: Date
    error?: string
}

export interface Assertion {
    type: 'status' | 'contains' | 'json_path' | 'header'
    expected: string
    actual?: string
    passed: boolean
}

export async function checkApiEndpoint(params: {
    url: string
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'HEAD'
    headers?: Record<string, string>
    body?: string
    assertions?: Array<{ type: 'status' | 'contains' | 'json_path' | 'header'; expected: string; key?: string }>
    timeout?: number
}): Promise<ApiCheckResult> {
    const {
        url, method = 'GET',
        headers = {}, body,
        assertions = [],
        timeout = DEFAULT_TIMEOUT,
    } = params

    const start = Date.now()
    let statusCode: number | null = null
    let responseBody = ''
    let responseHeaders: Record<string, string> = {}

    try {
        const ctrl = new AbortController()
        const timer = setTimeout(() => ctrl.abort(), timeout)

        const res = await fetch(url, {
            method,
            headers: { 'User-Agent': 'SilentPulse/1.0', ...headers },
            body: body && method !== 'GET' && method !== 'HEAD' ? body : undefined,
            signal: ctrl.signal,
        })
        clearTimeout(timer)

        statusCode = res.status
        responseBody = method !== 'HEAD' ? await res.text() : ''
        res.headers.forEach((v, k) => { responseHeaders[k.toLowerCase()] = v })

        // Evaluate assertions
        const passFail: Assertion[] = assertions.map(a => {
            if (a.type === 'status') {
                const passed = String(statusCode) === a.expected
                return { type: a.type, expected: a.expected, actual: String(statusCode), passed }
            }
            if (a.type === 'contains') {
                const passed = responseBody.includes(a.expected)
                return { type: a.type, expected: a.expected, actual: passed ? 'found' : 'not found', passed }
            }
            if (a.type === 'json_path' && a.key) {
                try {
                    const json = JSON.parse(responseBody)
                    const parts = a.key.split('.')
                    let val: any = json
                    for (const p of parts) val = val?.[p]
                    const actual = String(val)
                    const passed = actual === a.expected
                    return { type: a.type, expected: a.expected, actual, passed }
                } catch {
                    return { type: a.type, expected: a.expected, actual: 'parse error', passed: false }
                }
            }
            if (a.type === 'header' && a.key) {
                const actual = responseHeaders[a.key.toLowerCase()] || ''
                const passed = actual.includes(a.expected)
                return { type: a.type, expected: a.expected, actual, passed }
            }
            return { type: a.type, expected: a.expected, passed: false }
        })

        return {
            url, method,
            isUp: res.ok,
            statusCode,
            responseTime: Date.now() - start,
            responseBody: responseBody.slice(0, 500),
            assertionsPassed: passFail.filter(a => a.passed),
            assertionsFailed: passFail.filter(a => !a.passed),
            checkedAt: new Date(),
        }
    } catch (err: any) {
        return {
            url, method,
            isUp: false,
            statusCode,
            responseTime: Date.now() - start,
            assertionsPassed: [],
            assertionsFailed: [],
            checkedAt: new Date(),
            error: err?.message || 'Request failed',
        }
    }
}

// ─────────────────────────────────────────────────────────────────
// 3. WEBSOCKET CHECK
// ─────────────────────────────────────────────────────────────────
export interface WebSocketResult {
    url: string
    isUp: boolean
    responseTime: number
    canSendMessage: boolean
    error?: string
    checkedAt: Date
}

/**
 * Checks if a WebSocket endpoint is reachable.
 * Converts ws:// → wss:// if needed and handles timeout.
 * Note: Only works in Node.js environments (not edge runtime).
 */
export async function checkWebSocket(url: string, timeout = 8000): Promise<WebSocketResult> {
    const start = Date.now()

    // Dynamically import ws to avoid bundling issues
    try {
        const { WebSocket } = await import('ws')
        return new Promise((resolve) => {
            let resolved = false

            const done = (isUp: boolean, canSendMessage: boolean, error?: string) => {
                if (resolved) return
                resolved = true
                ws.close()
                resolve({ url, isUp, responseTime: Date.now() - start, canSendMessage, error, checkedAt: new Date() })
            }

            const ws = new WebSocket(url, { handshakeTimeout: timeout })
            const timer = setTimeout(() => done(false, false, 'Connection timed out'), timeout)

            ws.on('open', () => {
                clearTimeout(timer)
                // Try to send a ping message
                try {
                    ws.ping()
                    done(true, true)
                } catch {
                    done(true, false)
                }
            })
            ws.on('error', (err) => { clearTimeout(timer); done(false, false, err.message) })
        })
    } catch (err: any) {
        return {
            url, isUp: false, responseTime: Date.now() - start,
            canSendMessage: false,
            error: 'ws package not available: ' + err.message,
            checkedAt: new Date(),
        }
    }
}
