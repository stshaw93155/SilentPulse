import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/database'
import {
    checkKeywords, checkMetaTags, checkContentHash,
    checkRobotsTxt, checkSitemapHealth, checkSchemaMarkup, checkPrices,
} from '@/lib/monitoring/content-checks'
import { checkMultiplePorts } from '@/lib/monitoring/network-checks'
import { checkDnsRecords } from '@/lib/monitoring/checks/dns-records'
import { checkSecurityHeaders } from '@/lib/monitoring/checks/security-headers'
import { checkRedirectChain } from '@/lib/monitoring/checks/redirect-chain'
import {
    checkMixedContent, checkCors, checkOpenRedirect,
    checkCanonical, checkAssetHealth,
} from '@/lib/monitoring/checks/web-checks'
import { checkCdnAndCache } from '@/lib/monitoring/checks/cdn-detect'
import { checkDomainWhois } from '@/lib/monitoring/checks/domain-whois'
import {
    checkHreflang, checkSubdomainTakeover, checkParkingDetect,
    checkOriginVsCdn, checkMalware,
} from '@/lib/monitoring/checks/advanced-checks'

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getSession()
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params

        const website = await prisma.website.findFirst({
            where: { id, userId: session.userId },
            select: { id: true, url: true, name: true },
        })
        if (!website) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        const body = await req.json().catch(() => ({}))
        const { types = ['meta', 'robots', 'sitemap', 'schema', 'tcp'], keywords = [], ports = [80, 443] } = body

        const hostname = new URL(website.url).hostname
        const results: Record<string, any> = {}
        const tasks: Promise<void>[] = []

        const run = (type: string, fn: () => Promise<any>) => {
            if (types.includes(type))
                tasks.push(fn().then(r => { results[type] = r }).catch(e => { results[type] = { ok: false, error: e.message } }))
        }

        // ── Phase 1 original ─────────────────────────────────────────────
        run('meta', () => checkMetaTags(website.url))
        run('content', () => checkContentHash(website.url))
        run('robots', () => checkRobotsTxt(website.url))
        run('sitemap', () => checkSitemapHealth(website.url))
        run('schema', () => checkSchemaMarkup(website.url))
        run('price', () => checkPrices(website.url))
        run('tcp', () => checkMultiplePorts(hostname, ports))
        if (types.includes('keyword') && keywords.length > 0)
            tasks.push(checkKeywords(website.url, keywords).then(r => { results.keyword = r }).catch(() => { }))

        // ── Phase 1 new ──────────────────────────────────────────────────
        run('dns', () => checkDnsRecords(website.url))
        run('security', () => checkSecurityHeaders(website.url))
        run('redirect', () => checkRedirectChain(website.url))
        run('mixed-content', () => checkMixedContent(website.url))
        run('cors', () => checkCors(website.url))
        run('open-redirect', () => checkOpenRedirect(website.url))
        run('canonical', () => checkCanonical(website.url))
        run('assets', () => checkAssetHealth(website.url))
        run('cdn', () => checkCdnAndCache(website.url))
        run('whois', () => checkDomainWhois(website.url))

        // ── Phase 2 new ──────────────────────────────────────────────────
        run('hreflang', () => checkHreflang(website.url))
        run('takeover', () => checkSubdomainTakeover(website.url))
        run('parking', () => checkParkingDetect(website.url))
        run('origin-cdn', () => checkOriginVsCdn(website.url))
        run('malware', () => checkMalware(website.url))

        await Promise.all(tasks)

        return NextResponse.json({ websiteId: id, websiteName: website.name, websiteUrl: website.url, checkedAt: new Date(), results })
    } catch (error) {
        console.error('[ADVANCED-CHECKS]', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
