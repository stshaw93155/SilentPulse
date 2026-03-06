/**
 * SSRF Guard — prevents users from submitting internal/private URLs for scanning.
 *
 * A malicious user could submit http://169.254.169.254/latest/meta-data (AWS metadata)
 * or http://192.168.1.1 (router) to exfiltrate internal data.
 * This guard resolves hostnames to IPs and blocks all private/reserved ranges.
 */
import dns from 'dns/promises'

// All private, loopback, and link-local CIDR ranges to block
interface CidrRange {
    network: number
    mask: number
}

const BLOCKED_CIDRS: CidrRange[] = [
    '10.0.0.0/8',
    '172.16.0.0/12',
    '192.168.0.0/16',
    '127.0.0.0/8',        // Loopback
    '169.254.0.0/16',     // Link-local (AWS metadata at 169.254.169.254)
    '100.64.0.0/10',      // Shared address space (RFC 6598)
    '192.0.0.0/24',       // IETF Protocol Assignments
    '198.18.0.0/15',      // Benchmarking
    '198.51.100.0/24',    // Documentation
    '203.0.113.0/24',     // Documentation
    '240.0.0.0/4',        // Reserved
    '0.0.0.0/8',          // This network
].map(parseCidr)

function parseCidr(cidr: string): CidrRange {
    const [ip, prefix] = cidr.split('/')
    const prefixLen = parseInt(prefix, 10)
    const networkInt = ipv4ToNumber(ip)
    // Build mask: e.g. /8 gives 0xFF000000
    const mask = prefixLen === 0 ? 0 : (0xFFFFFFFF << (32 - prefixLen)) >>> 0
    return { network: (networkInt & mask) >>> 0, mask }
}

function ipv4ToNumber(ip: string): number {
    return ip.split('.').reduce((acc, octet) => ((acc << 8) | parseInt(octet, 10)) >>> 0, 0)
}

function isPrivateIPv4(ip: string): boolean {
    try {
        const ipNum = ipv4ToNumber(ip)
        return BLOCKED_CIDRS.some(({ network, mask }) => (ipNum & mask) >>> 0 === network)
    } catch {
        return true // Block on parse error
    }
}

function isPrivateIPv6(ip: string): boolean {
    // Block all IPv6 loopback, link-local, and unique-local addresses
    const lower = ip.toLowerCase().replace(/\[|\]/g, '')
    return (
        lower === '::1' ||
        lower.startsWith('fc') ||
        lower.startsWith('fd') ||
        lower.startsWith('fe80') ||
        lower === '::' ||
        lower.startsWith('::ffff:127.') // IPv4-mapped loopback
    )
}

function isIPv4(ip: string): boolean {
    return /^\d{1,3}(\.\d{1,3}){3}$/.test(ip)
}

function isIPv6(ip: string): boolean {
    return ip.includes(':')
}

/**
 * Validates that a URL is safe to fetch — not pointing at internal infrastructure.
 *
 * @returns `{ safe: true }` if safe, `{ safe: false, reason: string }` if blocked.
 */
export async function checkSsrfSafety(
    url: string
): Promise<{ safe: true } | { safe: false; reason: string }> {
    let parsed: URL

    try {
        parsed = new URL(url)
    } catch {
        return { safe: false, reason: 'Invalid URL format' }
    }

    // Only allow http and https
    if (!['http:', 'https:'].includes(parsed.protocol)) {
        return { safe: false, reason: `Protocol "${parsed.protocol}" is not allowed` }
    }

    const hostname = parsed.hostname

    // Block direct IP submissions (no DNS needed) 
    if (isIPv4(hostname)) {
        if (isPrivateIPv4(hostname)) {
            return { safe: false, reason: 'Private IP addresses are not allowed' }
        }
        return { safe: true }
    }

    if (isIPv6(hostname)) {
        if (isPrivateIPv6(hostname)) {
            return { safe: false, reason: 'Private IPv6 addresses are not allowed' }
        }
        return { safe: true }
    }

    // Resolve hostname to IP(s) and check each
    try {
        const addresses = await dns.resolve(hostname)

        for (const ip of addresses) {
            if (isIPv4(ip) && isPrivateIPv4(ip)) {
                return { safe: false, reason: `Hostname resolves to private IP: ${ip}` }
            }
            if (isIPv6(ip) && isPrivateIPv6(ip)) {
                return { safe: false, reason: `Hostname resolves to private IPv6: ${ip}` }
            }
        }

        return { safe: true }
    } catch {
        // DNS resolution failed — block to be safe
        return { safe: false, reason: 'Could not resolve hostname' }
    }
}

/**
 * Throws a 422 error response if the URL is not safe to scan.
 * Use this in API route handlers.
 */
export async function assertSsrfSafe(url: string): Promise<void> {
    const result = await checkSsrfSafety(url)
    if (!result.safe) {
        throw new Error(`SSRF_BLOCKED: ${result.reason}`)
    }
}
