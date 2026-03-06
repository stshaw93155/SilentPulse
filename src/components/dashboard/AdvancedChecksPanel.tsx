'use client'

import { useState } from 'react'
import {
    ShieldCheck, FileText, Link2, Map, Code2, Tag,
    DollarSign, Wifi, Network, RefreshCw, CheckCircle2,
    XCircle, AlertCircle, ChevronDown, ChevronRight, Search,
    Globe, Shield, ArrowRight, Image, Anchor, GitBranch,
    Server, Clock, Lock, ExternalLink, Zap
} from '@/lib/icons'
import styles from './AdvancedChecksPanel.module.css'

interface AdvancedChecksProps {
    websiteId: string
    websiteUrl: string
}

type CheckType =
    // Original
    | 'meta' | 'content' | 'robots' | 'sitemap' | 'schema' | 'price' | 'tcp' | 'keyword'
    // Phase 1 New
    | 'dns' | 'security' | 'redirect' | 'mixed-content' | 'cors' | 'open-redirect'
    | 'canonical' | 'assets' | 'cdn' | 'whois'
    // Phase 2 New
    | 'hreflang' | 'takeover' | 'parking' | 'origin-cdn' | 'malware'

type CheckGroup = { label: string; color: string; checks: Array<{ type: CheckType; icon: any; label: string; desc: string }> }

const CHECK_GROUPS: CheckGroup[] = [
    {
        label: 'Links',
        color: '#e05a00',
        checks: [
            { type: 'redirect', icon: ArrowRight, label: 'Redirect Chain', desc: 'Follow all 301/302 hops, detect loops' },
            { type: 'assets', icon: Image, label: 'Asset Health', desc: 'Check if all images return 200 OK' },
            { type: 'canonical', icon: Anchor, label: 'Canonical Tag', desc: 'Verify <link rel="canonical"> is set' },
            { type: 'open-redirect', icon: ExternalLink, label: 'Open Redirect', desc: 'Test if redirect params leak to external URLs' },
        ],
    },
    {
        label: 'Security',
        color: '#dc2626',
        checks: [
            { type: 'security', icon: Shield, label: 'Security Headers', desc: 'HSTS, X-Frame, CSP, Referrer-Policy' },
            { type: 'mixed-content', icon: Wifi, label: 'Mixed Content', desc: 'Detect HTTP assets on HTTPS pages' },
            { type: 'cors', icon: Globe, label: 'CORS Check', desc: 'Inspect Access-Control-Allow-Origin' },
        ],
    },
    {
        label: 'DNS',
        color: '#7c3aed',
        checks: [
            { type: 'dns', icon: Server, label: 'DNS Records', desc: 'NS, MX, TTL, Reverse DNS (PTR)' },
        ],
    },
    {
        label: 'Domain',
        color: '#0d9488',
        checks: [
            { type: 'whois', icon: Lock, label: 'Domain WHOIS', desc: 'Expiry, registrar, transfer lock, privacy' },
            { type: 'parking', icon: Server, label: 'Parking Detect', desc: 'Check if domain points to a parking page' },
        ],
    },
    {
        label: 'CDN',
        color: '#1d4ed8',
        checks: [
            { type: 'cdn', icon: Zap, label: 'CDN & Cache', desc: 'Detect provider, cache hit/miss, latency' },
            { type: 'origin-cdn', icon: GitBranch, label: 'Origin vs CDN', desc: 'Compare edge latency vs origin response' },
        ],
    },
    {
        label: 'SEO / Content',
        color: '#374151',
        checks: [
            { type: 'meta', icon: Tag, label: 'Meta Tags', desc: 'Title, description, OG tags, H1, canonical' },
            { type: 'content', icon: FileText, label: 'Content Change', desc: 'Detect if page body has changed' },
            { type: 'robots', icon: ShieldCheck, label: 'robots.txt', desc: 'Validate rules, disallows, sitemap refs' },
            { type: 'sitemap', icon: Map, label: 'Sitemap Health', desc: 'Find sitemap.xml, count URLs' },
            { type: 'schema', icon: Code2, label: 'Schema Markup', desc: 'JSON-LD structured data types' },
            { type: 'price', icon: DollarSign, label: 'Price Monitor', desc: 'Detect price changes on product pages' },
            { type: 'tcp', icon: Network, label: 'Port Check', desc: 'TCP port connectivity' },
            { type: 'keyword', icon: Search, label: 'Keyword Monitor', desc: 'Check if keywords are present' },
        ],
    },
]

// Phase 2 coming soon (truly needs external API)
const COMING_SOON = [
    { label: 'JS Error Detection', category: 'Links', note: 'Needs headless browser' },
    { label: 'Anchor Validity', category: 'Links', note: '' },
    { label: 'SMS / WhatsApp', category: 'Alerts', note: 'Add Twilio credentials' },
    { label: 'Phone Call', category: 'Alerts', note: 'Twilio Voice' },
    { label: 'PagerDuty / OpsGenie', category: 'Alerts', note: 'Add API key in alert settings' },
    { label: 'DNSSEC Validation', category: 'DNS', note: '' },
    { label: 'DNS Flood Detect', category: 'DNS', note: '' },
    { label: 'Cloudflare API Health', category: 'CDN', note: 'Needs CF API key' },
    { label: 'Fastly Monitor', category: 'CDN', note: 'Needs Fastly API key' },
]

const ALL_CHECKS: CheckType[] = CHECK_GROUPS.flatMap(g => g.checks.map(c => c.type))

export default function AdvancedChecksPanel({ websiteId, websiteUrl }: AdvancedChecksProps) {
    const [loading, setLoading] = useState(false)
    const [results, setResults] = useState<Record<string, any> | null>(null)
    const [expanded, setExpanded] = useState<Record<string, boolean>>({})
    const [keywords, setKeywords] = useState('')
    const [selectedTypes, setSelectedTypes] = useState<CheckType[]>(['meta', 'robots', 'sitemap', 'security', 'canonical', 'redirect', 'cdn'])
    const [error, setError] = useState<string | null>(null)
    const [showComingSoon, setShowComingSoon] = useState(false)

    const toggleType = (t: CheckType) =>
        setSelectedTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])

    const toggleExpand = (key: string) =>
        setExpanded(prev => ({ ...prev, [key]: !prev[key] }))

    const selectAll = () => setSelectedTypes([...ALL_CHECKS])
    const clearAll = () => setSelectedTypes([])

    const runChecks = async () => {
        setLoading(true); setError(null); setResults(null)
        try {
            const res = await fetch(`/api/websites/${websiteId}/advanced-checks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    types: selectedTypes,
                    keywords: keywords.split(',').map(k => k.trim()).filter(Boolean),
                }),
            })
            if (!res.ok) throw new Error('Check failed')
            const data = await res.json()
            setResults(data.results)
        } catch (e: any) {
            setError(e.message)
        } finally {
            setLoading(false)
        }
    }

    const statusIcon = (ok: boolean | null | undefined) => {
        if (ok === true) return <CheckCircle2 size={16} className={styles.iconOk} />
        if (ok === false) return <XCircle size={16} className={styles.iconFail} />
        return <AlertCircle size={16} className={styles.iconWarn} />
    }

    return (
        <div className={styles.panel}>
            <div className={styles.header}>
                <h3 className={styles.title}>Advanced Monitoring Checks</h3>
                <p className={styles.subtitle}>Run on-demand checks across Links, Security, DNS, Domain, CDN and more</p>
            </div>

            {/* Group selector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Select checks ({selectedTypes.length} selected)
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={selectAll} style={pillBtn('#f1f5f9', '#374151')}>All</button>
                        <button onClick={clearAll} style={pillBtn('#f1f5f9', '#374151')}>Clear</button>
                    </div>
                </div>

                {CHECK_GROUPS.map(group => (
                    <div key={group.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ fontSize: '0.65rem', fontWeight: 700, color: group.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                            {group.label}
                        </span>
                        <div className={styles.checkGrid}>
                            {group.checks.map(def => {
                                const Icon = def.icon
                                const active = selectedTypes.includes(def.type)
                                return (
                                    <button
                                        key={def.type}
                                        className={`${styles.checkChip} ${active ? styles.chipActive : ''}`}
                                        onClick={() => toggleType(def.type)}
                                        title={def.desc}
                                    >
                                        <Icon size={13} />
                                        <span>{def.label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {selectedTypes.includes('keyword') && (
                <div className={styles.keywordRow}>
                    <Search size={14} className={styles.kwIcon} />
                    <input
                        className={styles.kwInput}
                        placeholder="Keywords to check, comma-separated..."
                        value={keywords}
                        onChange={e => setKeywords(e.target.value)}
                    />
                </div>
            )}

            <button
                className={styles.runBtn}
                onClick={runChecks}
                disabled={loading || selectedTypes.length === 0}
            >
                <RefreshCw size={16} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                {loading ? 'Running checks…' : `Run ${selectedTypes.length} Selected Check${selectedTypes.length !== 1 ? 's' : ''}`}
            </button>

            {error && <div className={styles.errorBanner}>{error}</div>}

            {/* Results */}
            {results && (
                <div className={styles.resultsArea}>
                    <h4 className={styles.resultsTitle}>Results</h4>

                    {/* ── REDIRECT CHAIN ── */}
                    {results.redirect && (
                        <ResultCard icon={<ArrowRight size={16} />} label="Redirect Chain"
                            ok={results.redirect.ok} badge={`${results.redirect.chainLength} hop${results.redirect.chainLength !== 1 ? 's' : ''}`}
                            expanded={expanded.redirect} onToggle={() => toggleExpand('redirect')}>
                            <MetaRow label="Final URL" value={<a href={results.redirect.finalUrl} target="_blank" rel="noreferrer">{results.redirect.finalUrl}</a>} />
                            <MetaRow label="Hops" value={results.redirect.chainLength} />
                            <MetaRow label="Loop detected" value={results.redirect.hasLoop ? '⚠️ Yes' : '✅ No'} />
                            <MetaRow label="Cross-domain" value={results.redirect.crossesDomain ? `⚠️ ${results.redirect.originalDomain} → ${results.redirect.finalDomain}` : '✅ Same domain'} />
                            {results.redirect.hops?.map((h: any, i: number) => (
                                <MetaRow key={i} label={`Hop ${i + 1} (${h.status})`} value={h.url} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── ASSET HEALTH ── */}
                    {results.assets && (
                        <ResultCard icon={<Image size={16} />} label="Asset Health (Images)"
                            ok={results.assets.ok} badge={results.assets.brokenCount > 0 ? `⚠️ ${results.assets.brokenCount} broken` : `✅ ${results.assets.totalImages} OK`}
                            expanded={expanded.assets} onToggle={() => toggleExpand('assets')}>
                            <MetaRow label="Total images" value={results.assets.totalImages} />
                            <MetaRow label="Broken" value={results.assets.brokenCount === 0 ? '✅ None' : results.assets.brokenCount} />
                            {results.assets.broken?.map((b: any, i: number) => (
                                <MetaRow key={i} label={`Broken (${b.status || 'ERR'})`} value={b.url} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── CANONICAL ── */}
                    {results.canonical && (
                        <ResultCard icon={<Anchor size={16} />} label="Canonical Tag"
                            ok={results.canonical.ok} badge={results.canonical.missing ? '⚠️ Missing' : '✅ Present'}
                            expanded={expanded.canonical} onToggle={() => toggleExpand('canonical')}>
                            <MetaRow label="Canonical URL" value={results.canonical.canonical ?? '—'} />
                            <MetaRow label="Self-referencing" value={results.canonical.selfReferencing ? '✅ Yes (correct)' : results.canonical.canonical ? 'ℹ️ Points elsewhere' : '—'} />
                            <MetaRow label="Note" value={results.canonical.note} />
                        </ResultCard>
                    )}

                    {/* ── OPEN REDIRECT ── */}
                    {results['open-redirect'] && (
                        <ResultCard icon={<ExternalLink size={16} />} label="Open Redirect"
                            ok={!results['open-redirect'].vulnerable} badge={results['open-redirect'].vulnerable ? '🚨 Vulnerable' : '✅ Safe'}
                            expanded={expanded['open-redirect']} onToggle={() => toggleExpand('open-redirect')}>
                            {results['open-redirect'].tested?.map((t: any) => (
                                <MetaRow key={t.param} label={`?${t.param}=`} value={t.redirected ? `🚨 Redirected to: ${t.location}` : '✅ Safe'} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── SECURITY HEADERS ── */}
                    {results.security && (
                        <ResultCard icon={<Shield size={16} />} label="Security Headers"
                            ok={results.security.ok} badge={`Score: ${results.security.score}/100`}
                            expanded={expanded.security} onToggle={() => toggleExpand('security')}>
                            {Object.entries(results.security.headers ?? {}).map(([key, hdr]: [string, any]) => (
                                <MetaRow key={key} label={hdr.note} value={hdr.present ? <span style={{ color: '#16a34a' }}>✅ {hdr.value ?? 'Present'}</span> : <span style={{ color: '#dc2626' }}>❌ Missing</span>} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── MIXED CONTENT ── */}
                    {results['mixed-content'] && (
                        <ResultCard icon={<Wifi size={16} />} label="Mixed Content"
                            ok={results['mixed-content'].ok} badge={results['mixed-content'].totalInsecure > 0 ? `⚠️ ${results['mixed-content'].totalInsecure} insecure` : '✅ Clean'}
                            expanded={expanded['mixed-content']} onToggle={() => toggleExpand('mixed-content')}>
                            <MetaRow label="HTTPS page" value={results['mixed-content'].isHttps ? '✅ Yes' : 'ℹ️ Not HTTPS'} />
                            <MetaRow label="Insecure assets" value={results['mixed-content'].totalInsecure === 0 ? '✅ None' : results['mixed-content'].totalInsecure} />
                            {results['mixed-content'].insecureAssets?.slice(0, 10).map((a: any, i: number) => (
                                <MetaRow key={i} label={a.type} value={a.url} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── CORS ── */}
                    {results.cors && (
                        <ResultCard icon={<Globe size={16} />} label="CORS"
                            ok={results.cors.ok && !results.cors.isOpen} badge={results.cors.isOpen ? '⚠️ Open (*) ' : results.cors.allowOrigin ? '✅ Restricted' : 'ℹ️ No CORS'}
                            expanded={expanded.cors} onToggle={() => toggleExpand('cors')}>
                            <MetaRow label="Allow-Origin" value={results.cors.allowOrigin ?? '—'} />
                            <MetaRow label="Allow-Methods" value={results.cors.allowMethods ?? '—'} />
                            <MetaRow label="Allow-Headers" value={results.cors.allowHeaders ?? '—'} />
                            <MetaRow label="Note" value={results.cors.note} />
                        </ResultCard>
                    )}

                    {/* ── DNS RECORDS ── */}
                    {results.dns && (
                        <ResultCard icon={<Server size={16} />} label="DNS Records"
                            ok={results.dns.ok} badge={results.dns.ns?.length ? `${results.dns.ns.length} NS` : 'NS?'}
                            expanded={expanded.dns} onToggle={() => toggleExpand('dns')}>
                            <MetaRow label="IP Address" value={results.dns.ip ?? '—'} />
                            <MetaRow label="Reverse DNS (PTR)" value={results.dns.reverseDns ?? '—'} />
                            {results.dns.ns?.map((ns: string, i: number) => (
                                <MetaRow key={i} label={`NS ${i + 1}`} value={ns} />
                            ))}
                            {results.dns.mx?.map((mx: any, i: number) => (
                                <MetaRow key={i} label={`MX ${mx.priority}`} value={mx.exchange} />
                            ))}
                            {results.dns.ttl && <MetaRow label="Cache TTL" value={`${results.dns.ttl}s`} />}
                        </ResultCard>
                    )}

                    {/* ── DOMAIN WHOIS ── */}
                    {results.whois && (
                        <ResultCard icon={<Lock size={16} />} label="Domain WHOIS"
                            ok={results.whois.ok}
                            badge={
                                results.whois.expiryAlert === 'expired' ? '🚨 EXPIRED' :
                                    results.whois.expiryAlert === 'warn_7' ? `⚠️ Expires in ${results.whois.daysUntilExpiry}d` :
                                        results.whois.expiryAlert === 'warn_15' ? `⚠️ ${results.whois.daysUntilExpiry}d left` :
                                            results.whois.expiryAlert === 'warn_30' ? `ℹ️ ${results.whois.daysUntilExpiry}d left` :
                                                results.whois.daysUntilExpiry !== null ? `✅ ${results.whois.daysUntilExpiry}d` : '—'
                            }
                            expanded={expanded.whois} onToggle={() => toggleExpand('whois')}>
                            <MetaRow label="Registrar" value={results.whois.registrar ?? '—'} />
                            <MetaRow label="Expires" value={results.whois.expiresAt ? new Date(results.whois.expiresAt).toLocaleDateString() : '—'} />
                            <MetaRow label="Created" value={results.whois.createdAt ? new Date(results.whois.createdAt).toLocaleDateString() : '—'} />
                            <MetaRow label="Transfer lock" value={results.whois.transferLocked ? '✅ Locked' : '⚠️ Unlocked'} />
                            <MetaRow label="Privacy" value={results.whois.privacyProtected ? '✅ Protected' : 'ℹ️ Public WHOIS'} />
                            {results.whois.nameservers?.map((ns: string, i: number) => (
                                <MetaRow key={i} label={`NS ${i + 1}`} value={ns} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── CDN & CACHE ── */}
                    {results.cdn && (
                        <ResultCard icon={<Zap size={16} />} label="CDN & Cache"
                            ok={results.cdn.ok} badge={results.cdn.provider ?? 'No CDN'}
                            expanded={expanded.cdn} onToggle={() => toggleExpand('cdn')}>
                            <MetaRow label="Provider" value={results.cdn.provider ?? 'None detected'} />
                            <MetaRow label="Cache status" value={results.cdn.cacheStatus ?? '—'} />
                            <MetaRow label="Cache hit" value={results.cdn.cacheHit === true ? '✅ HIT' : results.cdn.cacheHit === false ? '❌ MISS' : '—'} />
                            <MetaRow label="CDN latency" value={results.cdn.cdnLatencyMs !== null ? `${results.cdn.cdnLatencyMs}ms` : '—'} />
                            {Object.entries(results.cdn.headers ?? {}).map(([k, v]: [string, any]) => (
                                <MetaRow key={k} label={k} value={v} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── HREFLANG ── */}
                    {results.hreflang && (
                        <ResultCard icon={<Globe size={16} />} label="Hreflang Tags"
                            ok={results.hreflang.ok}
                            badge={results.hreflang.found ? `${results.hreflang.tags.length} tags${results.hreflang.hasXDefault ? ' + x-default' : ''}` : '⚠️ None found'}
                            expanded={expanded.hreflang} onToggle={() => toggleExpand('hreflang')}>
                            <MetaRow label="Found" value={results.hreflang.found ? `✅ ${results.hreflang.tags.length} tags` : '⚠️ None'} />
                            <MetaRow label="x-default" value={results.hreflang.hasXDefault ? '✅ Present' : '⚠️ Missing'} />
                            {results.hreflang.issues?.map((issue: string, i: number) => (
                                <MetaRow key={i} label="Issue" value={<span style={{ color: '#dc2626' }}>⚠️ {issue}</span>} />
                            ))}
                            {results.hreflang.tags?.slice(0, 8).map((t: any, i: number) => (
                                <MetaRow key={i} label={t.hreflang} value={<span style={{ color: t.valid ? '#16a34a' : '#dc2626' }}>{t.href}</span>} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── MALWARE / BLACKLIST ── */}
                    {results.malware && (
                        <ResultCard icon={<Shield size={16} />} label="Malware / Blacklist"
                            ok={results.malware.ok}
                            badge={results.malware.checkedWith === 'unavailable' ? '⚠️ API key needed' : results.malware.safe ? '✅ Clean' : `🚨 ${results.malware.threats.length} threats`}
                            expanded={expanded.malware} onToggle={() => toggleExpand('malware')}>
                            {results.malware.checkedWith === 'unavailable'
                                ? <MetaRow label="Setup" value="Set GOOGLE_SAFE_BROWSING_API_KEY in .env" />
                                : <MetaRow label="Status" value={results.malware.safe ? '✅ No threats detected' : `🚨 ${results.malware.threats.join(', ')}`} />
                            }
                        </ResultCard>
                    )}

                    {/* ── SUBDOMAIN TAKEOVER ── */}
                    {results.takeover && (
                        <ResultCard icon={<AlertCircle size={16} />} label="Subdomain Takeover"
                            ok={!results.takeover.vulnerable}
                            badge={results.takeover.risk === 'high' ? '🚨 Vulnerable' : results.takeover.risk === 'medium' ? '⚠️ Suspicious CNAME' : '✅ Safe'}
                            expanded={expanded.takeover} onToggle={() => toggleExpand('takeover')}>
                            {results.takeover.findings.length === 0
                                ? <MetaRow label="Status" value="✅ No takeover fingerprints detected" />
                                : results.takeover.findings.map((f: any, i: number) => (
                                    <MetaRow key={i} label={f.service} value={f.bodyMatch ? `🚨 Confirmed vulnerable (CNAME: ${f.cname})` : `⚠️ CNAME points to ${f.cname}`} />
                                ))
                            }
                        </ResultCard>
                    )}

                    {/* ── PARKING DETECT ── */}
                    {results.parking && (
                        <ResultCard icon={<Server size={16} />} label="Parking Detect"
                            ok={!results.parking.isParked}
                            badge={results.parking.isParked ? `⚠️ Parked (${results.parking.confidence})` : '✅ Not parked'}
                            expanded={expanded.parking} onToggle={() => toggleExpand('parking')}>
                            <MetaRow label="Status" value={results.parking.isParked ? '⚠️ Parking page detected' : '✅ Active site'} />
                            {results.parking.signals?.map((s: string, i: number) => (
                                <MetaRow key={i} label="Signal" value={s} />
                            ))}
                        </ResultCard>
                    )}

                    {/* ── ORIGIN vs CDN ── */}
                    {results['origin-cdn'] && (
                        <ResultCard icon={<GitBranch size={16} />} label="Origin vs CDN"
                            ok={results['origin-cdn'].ok}
                            badge={results['origin-cdn'].cdnProvider ? `${results['origin-cdn'].cdnLatencyMs}ms via ${results['origin-cdn'].cdnProvider}` : `${results['origin-cdn'].cdnLatencyMs}ms (no CDN)`}
                            expanded={expanded['origin-cdn']} onToggle={() => toggleExpand('origin-cdn')}>
                            <MetaRow label="CDN Provider" value={results['origin-cdn'].cdnProvider ?? 'None — direct origin'} />
                            <MetaRow label="Response time" value={`${results['origin-cdn'].cdnLatencyMs}ms`} />
                            <MetaRow label="Cache status" value={results['origin-cdn'].cacheStatus ?? '—'} />
                            <MetaRow label="Note" value={results['origin-cdn'].note} />
                        </ResultCard>
                    )}

                    {/* ── Original checks ── */}
                    {results.meta && (
                        <ResultCard icon={<Tag size={16} />} label="Meta Tags" ok={results.meta.ok}
                            badge={`HTTP ${results.meta.status}`} expanded={expanded.meta} onToggle={() => toggleExpand('meta')}>
                            <MetaDetail meta={results.meta} />
                        </ResultCard>
                    )}
                    {results.content && (
                        <ResultCard icon={<FileText size={16} />} label="Content Change" ok={results.content.ok}
                            badge={results.content.changed ? '⚠️ Changed' : '✅ No change'} expanded={expanded.content} onToggle={() => toggleExpand('content')}>
                            <MetaRow label="Body Length" value={`${results.content.bodyLength?.toLocaleString()} chars`} />
                            <MetaRow label="Changed" value={results.content.changed ? '⚠️ Yes' : '✅ No change'} />
                        </ResultCard>
                    )}
                    {results.robots && (
                        <ResultCard icon={<ShieldCheck size={16} />} label="robots.txt" ok={results.robots.ok && results.robots.exists}
                            badge={results.robots.exists ? (results.robots.allowsAll ? '✅ Allows all' : '⚠️ Restricted') : '❌ Not found'}
                            expanded={expanded.robots} onToggle={() => toggleExpand('robots')}>
                            <MetaRow label="Exists" value={results.robots.exists ? '✅ Yes' : '❌ No'} />
                            <MetaRow label="Disallow rules" value={results.robots.disallows?.join(', ') || 'None'} />
                        </ResultCard>
                    )}
                    {results.sitemap && (
                        <ResultCard icon={<Map size={16} />} label="Sitemap Health" ok={results.sitemap.ok && results.sitemap.exists}
                            badge={results.sitemap.exists ? `${results.sitemap.urlCount} URLs` : '❌ Not found'}
                            expanded={expanded.sitemap} onToggle={() => toggleExpand('sitemap')}>
                            <MetaRow label="Total URLs" value={results.sitemap.urlCount} />
                            <MetaRow label="Type" value={results.sitemap.isSitemapIndex ? 'Sitemap Index' : 'URL Sitemap'} />
                        </ResultCard>
                    )}
                    {results.schema && (
                        <ResultCard icon={<Code2 size={16} />} label="Schema Markup" ok={results.schema.ok}
                            badge={results.schema.found ? results.schema.types.join(', ') : 'None'}
                            expanded={expanded.schema} onToggle={() => toggleExpand('schema')}>
                            {results.schema.found ? results.schema.schemas?.map((s: any, i: number) => (
                                <MetaRow key={i} label={s.type} value={s.name} />
                            )) : <div className={styles.emptyNote}>No JSON-LD found.</div>}
                        </ResultCard>
                    )}
                    {results.tcp && (
                        <ResultCard icon={<Network size={16} />} label="Port Check"
                            ok={results.tcp.some((r: any) => r.isOpen)}
                            badge={`${results.tcp.filter((r: any) => r.isOpen).length}/${results.tcp.length} open`}
                            expanded={expanded.tcp} onToggle={() => toggleExpand('tcp')}>
                            <div className={styles.portGrid}>
                                {results.tcp.map((r: any) => (
                                    <div key={r.port} className={`${styles.portChip} ${r.isOpen ? styles.portOpen : styles.portClosed}`}>
                                        <span className={styles.portNum}>{r.port}</span>
                                        <span>{r.isOpen ? '✅' : '❌'}</span>
                                    </div>
                                ))}
                            </div>
                        </ResultCard>
                    )}
                    {results.keyword && (
                        <ResultCard icon={<Search size={16} />} label="Keyword Monitor"
                            ok={results.keyword.results?.every((r: any) => r.found)}
                            badge={`${results.keyword.results?.filter((r: any) => r.found).length}/${results.keyword.results?.length} found`}
                            expanded={expanded.keyword} onToggle={() => toggleExpand('keyword')}>
                            {results.keyword.results?.map((r: any) => (
                                <div key={r.keyword} className={styles.kwResult}>
                                    {r.found ? <CheckCircle2 size={14} className={styles.iconOk} /> : <XCircle size={14} className={styles.iconFail} />}
                                    <span className={styles.kwWord}>&quot;{r.keyword}&quot;</span>
                                    <span className={styles.kwCount}>{r.found ? `${r.occurrences}×` : 'Not found'}</span>
                                </div>
                            ))}
                        </ResultCard>
                    )}
                </div>
            )}

            {/* Phase 2 Coming Soon */}
            <div style={{ marginTop: 20, borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
                <button
                    onClick={() => setShowComingSoon(v => !v)}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, color: '#6b7280' }}
                >
                    {showComingSoon ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    🔜 {COMING_SOON.length} More Features Coming Soon
                </button>
                {showComingSoon && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                        {COMING_SOON.map(f => (
                            <span key={f.label} style={{
                                fontSize: '0.68rem', padding: '3px 10px', borderRadius: 999,
                                background: '#f1f5f9', color: '#6b7280', fontWeight: 600,
                                border: '1px dashed #d1d5db',
                            }} title={f.note || undefined}>
                                {f.label}{f.note ? ` (${f.note})` : ''}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    )
}

// ── Helpers ──────────────────────────────────────────────────────────────────
const pillBtn = (bg: string, color: string): React.CSSProperties => ({
    padding: '3px 10px', borderRadius: 999, background: bg, color, border: 'none',
    fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer',
})

function ResultCard({ icon, label, ok, badge, expanded, onToggle, children }: {
    icon: React.ReactNode; label: string; ok: boolean; badge: string | React.ReactNode
    expanded: boolean; onToggle: () => void; children: React.ReactNode
}) {
    return (
        <div className={`${styles.resultCard} ${ok ? styles.cardOk : styles.cardFail}`}>
            <button className={styles.cardBtn} onClick={onToggle}>
                <span className={styles.cardLeft}>
                    {icon}
                    <span className={styles.cardLabel}>{label}</span>
                    <span className={`${styles.badge} ${ok ? styles.badgeOk : styles.badgeFail}`}>{badge}</span>
                </span>
                {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </button>
            {expanded && <div className={styles.cardBody}>{children}</div>}
        </div>
    )
}

function MetaRow({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className={styles.metaRow}>
            <span className={styles.fieldLabel}>{label}:</span>
            <span className={styles.fieldValue}>{value ?? '—'}</span>
        </div>
    )
}

function MetaDetail({ meta }: { meta: any }) {
    const fields = [
        { label: 'Title', value: meta.title }, { label: 'Description', value: meta.description },
        { label: 'H1', value: meta.h1 }, { label: 'OG Title', value: meta.ogTitle },
        { label: 'OG Description', value: meta.ogDescription }, { label: 'OG Image', value: meta.ogImage },
        { label: 'Canonical', value: meta.canonical }, { label: 'Robots', value: meta.robots },
        { label: 'Viewport', value: meta.viewport },
    ]
    return <>{fields.map(f => <MetaRow key={f.label} label={f.label} value={f.value} />)}</>
}
