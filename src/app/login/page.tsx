'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Zap, Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, CheckCircle2, AlertCircle, TrendingUp, KeyRound } from 'lucide-react'
import styles from './auth.module.css'

export default function LoginPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp')
    const [otpSent, setOtpSent] = useState(false)
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        otp: '',
    })

    // Check for verification status from URL params
    useEffect(() => {
        const verified = searchParams.get('verified')
        const errorParam = searchParams.get('error')

        if (verified === 'true') {
            setSuccess('Email verified successfully! You can now log in.')
        } else if (errorParam === 'invalid_token') {
            setError('Invalid or already used verification link.')
        } else if (errorParam === 'expired_token') {
            setError('Verification link has expired. Please contact support.')
        } else if (errorParam === 'verification_failed') {
            setError('Email verification failed. Please try again.')
        }
    }, [searchParams])

    const handleRequestOtp = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setSuccess('')
        setIsLoading(true)

        try {
            const response = await fetch('/api/auth/request-login-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: formData.email }),
            })

            const contentType = response.headers.get('content-type')
            if (!contentType || !contentType.includes('application/json')) {
                throw new Error('Server error - please try again')
            }

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to send code')
            }

            setOtpSent(true)
            setSuccess('Verification code sent to your email! Check your terminal for the code.')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const response = await fetch('/api/auth/verify-login-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: formData.email,
                    code: formData.otp
                }),
            })

            const contentType = response.headers.get('content-type')
            if (!contentType || !contentType.includes('application/json')) {
                throw new Error('Server error - please try again')
            }

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Verification failed')
            }

            router.push('/dashboard')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    // Password-based login (legacy)
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setSuccess('')
        setIsLoading(true)

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: formData.email,
                    password: formData.password
                }),
            })

            const contentType = response.headers.get('content-type')
            if (!contentType || !contentType.includes('application/json')) {
                throw new Error('Server error - please try again')
            }

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Login failed')
            }

            router.push('/dashboard')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className={styles.authPage}>
            {/* Left Panel - Dashboard Preview */}
            <div className={styles.leftPanel}>
                <div className={styles.brandSection}>
                    <div className={styles.brandLogo}>
                        <div className={styles.brandIcon}>
                            <Zap size={24} />
                        </div>
                        <span className={styles.brandName}>BrokFinder</span>
                    </div>

                    <h1 className={styles.headline}>
                        Your websites,
                        <br />
                        always monitored.
                    </h1>
                    <p className={styles.tagline}>
                        Real-time uptime monitoring and broken link detection for modern websites.
                    </p>
                </div>

                {/* Dashboard Preview */}
                <div className={styles.dashboardPreview}>
                    {/* Stats Row */}
                    <div className={styles.statsRow}>
                        <div className={styles.statCard}>
                            <div className={styles.statHeader}>
                                <span className={styles.statLabel}>Uptime</span>
                                <TrendingUp size={14} className={styles.statTrend} />
                            </div>
                            <div className={styles.statValue}>99.98%</div>
                            <div className={styles.statBar}>
                                <div className={styles.statBarFill} style={{ width: '99.98%' }}></div>
                            </div>
                        </div>
                        <div className={styles.statCard}>
                            <div className={styles.statHeader}>
                                <span className={styles.statLabel}>Response</span>
                                <TrendingUp size={14} className={styles.statTrend} />
                            </div>
                            <div className={styles.statValue}>142ms</div>
                            <div className={styles.statBar}>
                                <div className={styles.statBarFillGreen} style={{ width: '85%' }}></div>
                            </div>
                        </div>
                    </div>

                    {/* Sites List */}
                    <div className={styles.sitesList}>
                        <div className={styles.sitesHeader}>Recent Checks</div>
                        <div className={styles.siteItem}>
                            <CheckCircle2 size={16} className={styles.siteStatusUp} />
                            <span className={styles.siteName}>example.com</span>
                            <span className={styles.siteTime}>2s ago</span>
                        </div>
                        <div className={styles.siteItem}>
                            <CheckCircle2 size={16} className={styles.siteStatusUp} />
                            <span className={styles.siteName}>myapp.io</span>
                            <span className={styles.siteTime}>5s ago</span>
                        </div>
                        <div className={styles.siteItem}>
                            <AlertCircle size={16} className={styles.siteStatusWarning} />
                            <span className={styles.siteName}>blog.example.com</span>
                            <span className={styles.siteTime}>1 broken link</span>
                        </div>
                    </div>

                    {/* Uptime Chart */}
                    <div className={styles.chartSection}>
                        <div className={styles.chartHeader}>Last 24 Hours</div>
                        <div className={styles.uptimeChart}>
                            {[...Array(24)].map((_, i) => (
                                <div
                                    key={i}
                                    className={`${styles.uptimeBar} ${i === 14 ? styles.uptimeBarWarning : styles.uptimeBarUp}`}
                                ></div>
                            ))}
                        </div>
                        <div className={styles.chartLabels}>
                            <span>12am</span>
                            <span>6am</span>
                            <span>12pm</span>
                            <span>6pm</span>
                            <span>Now</span>
                        </div>
                    </div>
                </div>

                <div className={styles.trustedBy}>
                    <span>Trusted by 5,000+ websites worldwide</span>
                </div>
            </div>

            {/* Right Panel - Login Form */}
            <div className={styles.rightPanel}>
                <div className={styles.formContainer}>
                    {/* Mobile Logo */}
                    <Link href="/" className={styles.mobilelogo}>
                        <div className={styles.mobileLogoIcon}>
                            <Zap size={20} />
                        </div>
                        <span className={styles.mobileLogoText}>BrokFinder</span>
                    </Link>

                    <div className={styles.formHeader}>
                        <h1 className={styles.title}>Welcome back</h1>
                        <p className={styles.subtitle}>Sign in to your account to continue</p>
                    </div>

                    {error && (
                        <div className={styles.error}>
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className={styles.success}>
                            {success}
                        </div>
                    )}

                    {/* Login Method Toggle */}
                    <div className={styles.methodToggle}>
                        <button
                            type="button"
                            className={loginMethod === 'otp' ? styles.methodActive : styles.methodInactive}
                            onClick={() => {
                                setLoginMethod('otp')
                                setOtpSent(false)
                                setError('')
                                setSuccess('')
                            }}
                        >
                            <KeyRound size={16} />
                            Login with OTP
                        </button>
                        <button
                            type="button"
                            className={loginMethod === 'password' ? styles.methodActive : styles.methodInactive}
                            onClick={() => {
                                setLoginMethod('password')
                                setOtpSent(false)
                                setError('')
                                setSuccess('')
                            }}
                        >
                            <Lock size={16} />
                            Login with Password
                        </button>
                    </div>

                    {/* OTP Login Flow */}
                    {loginMethod === 'otp' && !otpSent && (
                        <form onSubmit={handleRequestOtp} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Email</label>
                                <div className={styles.inputWrapper}>
                                    <Mail size={18} className={styles.inputIcon} />
                                    <input
                                        type="email"
                                        className={styles.input}
                                        placeholder="you@example.com"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className={styles.submitButton}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className={styles.spinner} size={18} />
                                        Sending code...
                                    </>
                                ) : (
                                    <>
                                        Send Login Code
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>

                            <p className={styles.helperText}>
                                We'll send a 6-digit code to your email
                            </p>
                        </form>
                    )}

                    {/* OTP Verification */}
                    {loginMethod === 'otp' && otpSent && (
                        <form onSubmit={handleVerifyOtp} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Verification Code</label>
                                <div className={styles.inputWrapper}>
                                    <KeyRound size={18} className={styles.inputIcon} />
                                    <input
                                        type="text"
                                        className={styles.input}
                                        placeholder="Enter 6-digit code"
                                        value={formData.otp}
                                        onChange={(e) => setFormData({ ...formData, otp: e.target.value })}
                                        required
                                        maxLength={6}
                                        pattern="[0-9]{6}"
                                        autoFocus
                                    />
                                </div>
                                <p className={styles.helperText}>
                                    Check your terminal for the OTP code sent to {formData.email}
                                </p>
                            </div>

                            <button
                                type="submit"
                                className={styles.submitButton}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className={styles.spinner} size={18} />
                                        Verifying...
                                    </>
                                ) : (
                                    <>
                                        Verify & Login
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                className={styles.linkButton}
                                onClick={() => {
                                    setOtpSent(false)
                                    setError('')
                                    setSuccess('')
                                }}
                            >
                                ← Use different email
                            </button>
                        </form>
                    )}

                    {/* Password Login Flow (Legacy) */}
                    {loginMethod === 'password' && (
                        <form onSubmit={handleSubmit} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Email</label>
                                <div className={styles.inputWrapper}>
                                    <Mail size={18} className={styles.inputIcon} />
                                    <input
                                        type="email"
                                        className={styles.input}
                                        placeholder="you@example.com"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            <div className={styles.inputGroup}>
                                <div className={styles.labelRow}>
                                    <label className={styles.label}>Password</label>
                                    <Link href="/forgot-password" className={styles.forgotLink}>
                                        Forgot password?
                                    </Link>
                                </div>
                                <div className={styles.inputWrapper}>
                                    <Lock size={18} className={styles.inputIcon} />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className={styles.input}
                                        placeholder="••••••••"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        required
                                        minLength={8}
                                    />
                                    <button
                                        type="button"
                                        className={styles.passwordToggle}
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className={styles.submitButton}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className={styles.spinner} size={18} />
                                        Signing in...
                                    </>
                                ) : (
                                    <>
                                        Sign In
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    <div className={styles.divider}>
                        <span>New to BrokFinder?</span>
                    </div>

                    <Link href="/signup" className={styles.secondaryButton}>
                        Create an account
                    </Link>
                </div>
            </div>
        </div>
    )
}
