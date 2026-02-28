'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [focused, setFocused] = useState<string | null>(null)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        })
        if (res.ok) {
            router.push('/dashboard')
        } else {
            const data = await res.json()
            setError(data.error || 'Login failed')
        }
        setLoading(false)
    }

    const inputStyle = (field: string) => ({
        width: '100%',
        padding: '13px 16px',
        background: 'rgba(255,255,255,0.04)',
        border: `1.5px solid ${focused === field ? '#A3FF3F' : 'rgba(255,255,255,0.08)'}`,
        borderRadius: 12,
        color: '#f1f5f9',
        fontSize: '0.9rem',
        outline: 'none',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        boxShadow: focused === field ? '0 0 0 3px rgba(163,255,63,0.1)' : 'none',
        fontFamily: 'inherit',
    } as React.CSSProperties)

    return (
        <div style={{
            minHeight: '100vh',
            background: '#080e1a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: "'Inter', system-ui, sans-serif",
            position: 'relative',
            overflow: 'hidden',
        }}>
            {/* Ambient glow blobs */}
            <div style={{
                position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)',
                width: 600, height: 300,
                background: 'radial-gradient(ellipse, rgba(163,255,63,0.06) 0%, transparent 70%)',
                pointerEvents: 'none',
            }} />
            <div style={{
                position: 'absolute', bottom: '5%', right: '10%',
                width: 400, height: 400,
                background: 'radial-gradient(ellipse, rgba(129,140,248,0.06) 0%, transparent 70%)',
                pointerEvents: 'none',
            }} />

            {/* Grid pattern overlay */}
            <div style={{
                position: 'absolute', inset: 0,
                backgroundImage: 'linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)',
                backgroundSize: '60px 60px',
                pointerEvents: 'none',
            }} />

            <div style={{ width: '100%', maxWidth: 420, padding: '0 20px', position: 'relative', zIndex: 1 }}>
                {/* Logo + title */}
                <div style={{ textAlign: 'center', marginBottom: 36 }}>
                    <div style={{
                        width: 56, height: 56,
                        background: '#0f172a',
                        border: '1.5px solid rgba(163,255,63,0.3)',
                        borderRadius: 18,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 18px',
                        boxShadow: '0 0 32px rgba(163,255,63,0.15)',
                        fontSize: 22,
                    }}>⚡</div>
                    <h1 style={{ color: '#f1f5f9', fontSize: '1.65rem', fontWeight: 800, marginBottom: 8, letterSpacing: '-0.03em' }}>
                        Founder Portal
                    </h1>
                    <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
                        SilentPulse · Internal Command Centre
                    </p>
                </div>

                {/* Card */}
                <div style={{
                    background: 'rgba(15,23,42,0.8)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    borderRadius: 24,
                    padding: '32px 28px',
                    backdropFilter: 'blur(20px)',
                    boxShadow: '0 32px 64px rgba(0,0,0,0.4)',
                }}>
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                        <div>
                            <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.72rem', fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                onFocus={() => setFocused('email')}
                                onBlur={() => setFocused(null)}
                                required
                                autoComplete="email"
                                placeholder="your@email.com"
                                style={inputStyle('email')}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.72rem', fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                                Password
                            </label>
                            <input
                                type="password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                onFocus={() => setFocused('password')}
                                onBlur={() => setFocused(null)}
                                required
                                autoComplete="current-password"
                                placeholder="••••••••••"
                                style={inputStyle('password')}
                            />
                        </div>

                        {error && (
                            <div style={{
                                background: 'rgba(239,68,68,0.08)',
                                border: '1px solid rgba(239,68,68,0.25)',
                                borderRadius: 10, padding: '11px 14px',
                                color: '#fca5a5', fontSize: '0.82rem',
                                display: 'flex', alignItems: 'center', gap: 8,
                            }}>
                                <span style={{ fontSize: '1rem' }}>⚠️</span> {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                width: '100%', padding: '13px',
                                background: loading ? 'rgba(163,255,63,0.6)' : '#A3FF3F',
                                color: '#0a0f1a',
                                border: 'none', borderRadius: 12,
                                fontSize: '0.92rem', fontWeight: 800,
                                cursor: loading ? 'not-allowed' : 'pointer',
                                letterSpacing: '-0.01em',
                                transition: 'all 0.2s',
                                boxShadow: loading ? 'none' : '0 0 24px rgba(163,255,63,0.3)',
                                marginTop: 4,
                                fontFamily: 'inherit',
                            }}
                        >
                            {loading ? '⏳ Signing in…' : 'Access Dashboard →'}
                        </button>
                    </form>
                </div>

                <p style={{ textAlign: 'center', color: '#1e293b', fontSize: '0.72rem', marginTop: 24 }}>
                    🔒 Admin access only · SilentPulse Founder Portal
                </p>
            </div>
        </div>
    )
}
