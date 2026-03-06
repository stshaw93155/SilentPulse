'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
    ArrowLeft, Globe, Loader2, Plus, ArrowRight,
    Code2, ShoppingCart, Brush, Layout, Check,
    Store, Building2, BookOpen, Palette
} from 'lucide-react'
import styles from './AddWebsite.module.css'

// ── Site Type Definitions ──────────────────────────────────────────────────────

const SITE_TYPES = [
    {
        id: 'standard', icon: Globe, label: 'Standard HTML',
        desc: 'WordPress, plain HTML, server-rendered sites',
        examples: 'WordPress · Webflow · Jekyll · Hugo',
        features: ['Fast HTTP crawler', 'Broken link detection', 'Uptime monitoring', 'SSL checks'],
        color: '#6366f1', bg: 'rgba(99,102,241,0.08)',
    },
    {
        id: 'spa', icon: Code2, label: 'React / Vue / Angular',
        desc: 'Single-page apps rendered in the browser by JavaScript',
        examples: 'React · Next.js · Vue · Angular · Nuxt · Remix',
        features: ['Headless browser crawl', 'JS console error capture', 'Full link discovery', 'Uptime monitoring'],
        color: '#0ea5e9', bg: 'rgba(14,165,233,0.08)',
    },
    {
        id: 'shopify', icon: ShoppingCart, label: 'Shopify',
        desc: 'Shopify stores with sitemap-based discovery',
        examples: 'Shopify · Shopify Plus',
        features: ['Sitemap XML crawl', 'Broken link detection', 'Uptime monitoring', 'SSL checks'],
        color: '#10b981', bg: 'rgba(16,185,129,0.08)',
    },
    {
        id: 'wix', icon: Brush, label: 'Wix / Squarespace',
        desc: 'Visual website builders with JS-heavy rendering',
        examples: 'Wix · Squarespace · Webnode',
        features: ['Headless browser crawl', 'JS console error capture', 'Full link discovery', 'Uptime monitoring'],
        color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',
    },
    {
        id: 'wordpress', icon: Layout, label: 'WordPress',
        desc: 'WordPress sites with REST API & sitemap support',
        examples: 'WordPress.com · WordPress.org · WooCommerce',
        features: ['WP REST API discovery', 'Sitemap XML crawl', 'Broken link detection', 'Uptime monitoring'],
        color: '#0073aa', bg: 'rgba(0,115,170,0.08)',
    },
] as const

type SiteTypeId = typeof SITE_TYPES[number]['id']

// ── Site Profile Definitions ───────────────────────────────────────────────────

const SITE_PROFILES = [
    {
        id: 'ecommerce', icon: Store, emoji: '🛒', label: 'E-commerce',
        desc: 'Online store selling products or subscriptions',
        color: '#10b981', bg: 'rgba(16,185,129,0.08)',
        benefit: 'We estimate lost sales & revenue per broken link',
    },
    {
        id: 'business', icon: Building2, emoji: '🏢', label: 'Business / SaaS',
        desc: 'Service business, agency, SaaS, or company site',
        color: '#6366f1', bg: 'rgba(99,102,241,0.08)',
        benefit: 'We estimate lost leads & client value per broken link',
    },
    {
        id: 'blog', icon: BookOpen, emoji: '📝', label: 'Blog / Content',
        desc: 'Content site, news, media, or personal blog',
        color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',
        benefit: 'We estimate lost ad revenue & pageviews per broken link',
    },
    {
        id: 'portfolio', icon: Palette, emoji: '🎨', label: 'Portfolio',
        desc: 'Portfolio, resume, or personal showcase',
        color: '#ec4899', bg: 'rgba(236,72,153,0.08)',
        benefit: 'We estimate missed project inquiries per broken link',
    },
] as const

type SiteProfileId = typeof SITE_PROFILES[number]['id']

// ── Component ─────────────────────────────────────────────────────────────────

export default function AddWebsitePage() {
    const router = useRouter()
    const [step, setStep] = useState<1 | 2 | 3>(1)
    const [selectedType, setSelectedType] = useState<SiteTypeId | null>(null)
    const [selectedProfile, setSelectedProfile] = useState<SiteProfileId | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [formData, setFormData] = useState({ name: '', url: '', checkInterval: 5 })

    const selectedTypeDef = SITE_TYPES.find(t => t.id === selectedType)
    const selectedProfileDef = SITE_PROFILES.find(p => p.id === selectedProfile)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            let url = formData.url.trim()
            if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'https://' + url

            const response = await fetch('/api/websites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: formData.name, url,
                    checkInterval: formData.checkInterval,
                    scanType: selectedType,
                    siteProfile: selectedProfile,
                }),
            })

            const data = await response.json()
            if (!response.ok) throw new Error(data.error || 'Failed to add website')
            router.push('/dashboard/websites')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className={styles.container}>
            <Link href="/dashboard/websites" className={styles.backLink}>
                <ArrowLeft size={18} /> Back to Websites
            </Link>

            {/* ── Step indicator ── */}
            <div className={styles.stepIndicator}>
                {['Tech type', 'Site profile', 'Details'].map((label, i) => (
                    <div key={i} className={`${styles.stepDot} ${step > i + 1 ? styles.stepDone : step === i + 1 ? styles.stepActive : ''}`}>
                        <span className={styles.stepNum}>{step > i + 1 ? '✓' : i + 1}</span>
                        <span className={styles.stepLabel}>{label}</span>
                    </div>
                ))}
            </div>

            {/* ══ STEP 1: Site Type ══ */}
            {step === 1 && (
                <div className={styles.card}>
                    <div className={styles.header}>
                        <div className={styles.iconWrapper}><Globe size={24} /></div>
                        <h1 className={styles.title}>What type of website is this?</h1>
                        <p className={styles.subtitle}>We'll pick the right crawler for JS-rendered and CMS sites.</p>
                    </div>

                    <div className={styles.typeGrid}>
                        {SITE_TYPES.map((type) => {
                            const Icon = type.icon
                            const active = selectedType === type.id
                            return (
                                <button key={type.id}
                                    className={`${styles.typeCard} ${active ? styles.typeCardActive : ''}`}
                                    onClick={() => setSelectedType(type.id)}
                                    style={active ? { borderColor: type.color, background: type.bg } : undefined}
                                    type="button"
                                >
                                    <div className={styles.typeIcon} style={{ background: type.bg, color: type.color }}>
                                        <Icon size={22} />
                                    </div>
                                    <div className={styles.typeInfo}>
                                        <span className={styles.typeLabel}>{type.label}</span>
                                        <span className={styles.typeDesc}>{type.desc}</span>
                                        <span className={styles.typeExamples}>{type.examples}</span>
                                    </div>
                                    {active && (
                                        <div className={styles.typeCheck} style={{ background: type.color }}>
                                            <Check size={12} color="#fff" />
                                        </div>
                                    )}
                                </button>
                            )
                        })}
                    </div>

                    <div className={styles.actions}>
                        <Link href="/dashboard/websites" className={styles.cancelBtn}>Cancel</Link>
                        <button className={styles.submitBtn} disabled={!selectedType} onClick={() => setStep(2)} type="button">
                            Continue <ArrowRight size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* ══ STEP 2: Site Profile ══ */}
            {step === 2 && (
                <div className={styles.card}>
                    <div className={styles.header}>
                        <button className={styles.backStep} onClick={() => setStep(1)} type="button">
                            <ArrowLeft size={15} /> Back
                        </button>
                        <h1 className={styles.title}>What kind of site is this?</h1>
                        <p className={styles.subtitle}>
                            We use this to estimate how much revenue broken links are costing you — so you see business impact, not just error codes.
                        </p>
                    </div>

                    <div className={styles.profileGrid}>
                        {SITE_PROFILES.map((profile) => {
                            const Icon = profile.icon
                            const active = selectedProfile === profile.id
                            return (
                                <button key={profile.id}
                                    className={`${styles.profileCard} ${active ? styles.profileCardActive : ''}`}
                                    onClick={() => setSelectedProfile(profile.id)}
                                    style={active ? { borderColor: profile.color, background: profile.bg } : undefined}
                                    type="button"
                                >
                                    <div className={styles.profileEmoji}>{profile.emoji}</div>
                                    <div className={styles.profileInfo}>
                                        <span className={styles.profileLabel}>{profile.label}</span>
                                        <span className={styles.profileDesc}>{profile.desc}</span>
                                        {active && (
                                            <span className={styles.profileBenefit} style={{ color: profile.color }}>
                                                ✦ {profile.benefit}
                                            </span>
                                        )}
                                    </div>
                                    {active && (
                                        <div className={styles.typeCheck} style={{ background: profile.color }}>
                                            <Check size={12} color="#fff" />
                                        </div>
                                    )}
                                </button>
                            )
                        })}
                    </div>

                    <div className={styles.actions}>
                        <button className={styles.cancelBtn} onClick={() => setStep(1)} type="button">Back</button>
                        <button className={styles.submitBtn} disabled={!selectedProfile} onClick={() => setStep(3)} type="button">
                            Continue <ArrowRight size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* ══ STEP 3: Details + Feature Preview ══ */}
            {step === 3 && selectedTypeDef && selectedProfileDef && (
                <div className={styles.card}>
                    <div className={styles.header}>
                        <button className={styles.backStep} onClick={() => setStep(2)} type="button">
                            <ArrowLeft size={15} /> Back
                        </button>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                            <div className={styles.selectedTypePill} style={{ background: selectedTypeDef.bg, color: selectedTypeDef.color }}>
                                <selectedTypeDef.icon size={13} /> {selectedTypeDef.label}
                            </div>
                            <div className={styles.selectedTypePill} style={{ background: selectedProfileDef.bg, color: selectedProfileDef.color }}>
                                {selectedProfileDef.emoji} {selectedProfileDef.label}
                            </div>
                        </div>
                        <h1 className={styles.title}>Add your website</h1>
                        <p className={styles.subtitle}>Fill in the details to start monitoring.</p>
                    </div>

                    {error && <div className={styles.error}>{error}</div>}

                    <div className={styles.step2Layout}>
                        <form onSubmit={handleSubmit} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Website Name</label>
                                <input type="text" className={styles.input} placeholder="My Website"
                                    value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                                <span className={styles.hint}>A friendly name to identify this website</span>
                            </div>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Website URL</label>
                                <input type="text" className={styles.input} placeholder="https://example.com"
                                    value={formData.url} onChange={(e) => setFormData({ ...formData, url: e.target.value })} required />
                                <span className={styles.hint}>The URL we'll be monitoring</span>
                            </div>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Uptime Check Interval</label>
                                <select className={styles.select} value={formData.checkInterval}
                                    onChange={(e) => setFormData({ ...formData, checkInterval: parseInt(e.target.value) })}>
                                    <option value={5}>Every 5 minutes — Starter</option>
                                    <option value={1}>Every 1 minute — Freelancer &amp; Agency</option>
                                    <option value={0.5}>Every 30 seconds — Pro Agency &amp; Enterprise</option>
                                </select>
                                <span className={styles.hint}>Broken link scans run every 12 hours automatically</span>
                            </div>
                            <div className={styles.actions}>
                                <button type="button" className={styles.cancelBtn} onClick={() => setStep(2)}>Back</button>
                                <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                                    {isLoading ? <><Loader2 size={16} className={styles.spinner} /> Adding...</> : <><Plus size={16} /> Add Website</>}
                                </button>
                            </div>
                        </form>

                        <div className={styles.featurePanel} style={{ borderColor: selectedTypeDef.color + '33' }}>
                            <p className={styles.featurePanelTitle} style={{ color: selectedTypeDef.color }}>What you'll get</p>
                            <ul className={styles.featureList}>
                                {selectedTypeDef.features.map((f) => (
                                    <li key={f} className={styles.featureItem}>
                                        <span className={styles.featureDot} style={{ background: selectedTypeDef.color }} />{f}
                                    </li>
                                ))}
                            </ul>
                            <div style={{ borderTop: '1px solid #ebebeb', paddingTop: 12, marginTop: 4 }}>
                                <p className={styles.featurePanelTitle} style={{ color: selectedProfileDef.color }}>Revenue tracking</p>
                                <p className={styles.featurePanelNote} style={{ marginTop: 6 }}>
                                    {selectedProfileDef.emoji} {selectedProfileDef.benefit}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
