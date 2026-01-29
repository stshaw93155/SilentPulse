'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Zap, Mail, Lock, User, Eye, EyeOff, ArrowRight, Loader2, Check, CheckCircle2, Link2, Globe } from 'lucide-react'
import styles from '../login/auth.module.css'

function SignupForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const plan = searchParams.get('plan') || 'free'

    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [step, setStep] = useState<'signup' | 'verify'>('signup')
    const [verificationCode, setVerificationCode] = useState('')
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, plan: plan.toUpperCase() }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Registration failed')
            }

            if (data.requiresVerification) {
                setStep('verify')
                setIsLoading(false)
                return
            }

            router.push('/dashboard')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
            setIsLoading(false)
        }
    }

    const handleVerify = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const response = await fetch('/api/auth/verify-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    code: verificationCode,
                    type: 'EMAIL_VERIFICATION'
                }),
            })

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

    const getPlanName = () => {
        switch (plan) {
            case 'starter': return 'Starter Plan'
            case 'pro': return 'Pro Plan'
            case 'agency': return 'Agency Plan'
            case 'enterprise': return 'Enterprise Plan'
            default: return 'Free Forever'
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
                        Start monitoring
                        <br />
                        in 60 seconds.
                    </h1>
                    <p className={styles.tagline}>
                        No credit card required. Set up in minutes. Get instant alerts when something breaks.
                    </p>
                </div>

                {/* Dashboard Preview */}
                <div className={styles.dashboardPreview}>
                    {/* Stats Row */}
                    <div className={styles.statsRow}>
                        <div className={styles.statCard}>
                            <div className={styles.statHeader}>
                                <span className={styles.statLabel}>Sites</span>
                                <Globe size={14} className={styles.statTrend} />
                            </div>
                            <div className={styles.statValue}>12</div>
                            <div className={styles.statBar}>
                                <div className={styles.statBarFill} style={{ width: '60%' }}></div>
                            </div>
                        </div>
                        <div className={styles.statCard}>
                            <div className={styles.statHeader}>
                                <span className={styles.statLabel}>Links</span>
                                <Link2 size={14} className={styles.statTrend} />
                            </div>
                            <div className={styles.statValue}>2,847</div>
                            <div className={styles.statBar}>
                                <div className={styles.statBarFillGreen} style={{ width: '92%' }}></div>
                            </div>
                        </div>
                    </div>

                    {/* Features Checklist */}
                    <div className={styles.sitesList}>
                        <div className={styles.sitesHeader}>What you get</div>
                        <div className={styles.siteItem}>
                            <CheckCircle2 size={16} className={styles.siteStatusUp} />
                            <span className={styles.siteName}>24/7 uptime monitoring</span>
                        </div>
                        <div className={styles.siteItem}>
                            <CheckCircle2 size={16} className={styles.siteStatusUp} />
                            <span className={styles.siteName}>Broken link detection</span>
                        </div>
                        <div className={styles.siteItem}>
                            <CheckCircle2 size={16} className={styles.siteStatusUp} />
                            <span className={styles.siteName}>Instant email alerts</span>
                        </div>
                        <div className={styles.siteItem}>
                            <CheckCircle2 size={16} className={styles.siteStatusUp} />
                            <span className={styles.siteName}>Performance analytics</span>
                        </div>
                    </div>

                    {/* Uptime Chart */}
                    <div className={styles.chartSection}>
                        <div className={styles.chartHeader}>Sample Uptime Data</div>
                        <div className={styles.uptimeChart}>
                            {[...Array(24)].map((_, i) => (
                                <div
                                    key={i}
                                    className={`${styles.uptimeBar} ${styles.uptimeBarUp}`}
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
                    <span>Join 5,000+ websites already monitoring</span>
                </div>
            </div>

            {/* Right Panel - Signup Form */}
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
                        <div className={styles.planIndicator}>
                            <Check size={16} />
                            {getPlanName()}
                        </div>
                        <h1 className={styles.title}>Create your account</h1>
                        <p className={styles.subtitle}>Start monitoring your websites in minutes</p>
                    </div>

                    {error && (
                        <div className={styles.error}>
                            {error}
                        </div>
                    )}

                    {step === 'signup' ? (
                        <form onSubmit={handleSubmit} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Full name</label>
                                <div className={styles.inputWrapper}>
                                    <User size={18} className={styles.inputIcon} />
                                    <input
                                        type="text"
                                        className={styles.input}
                                        placeholder="John Doe"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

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
                                <label className={styles.label}>Password</label>
                                <div className={styles.inputWrapper}>
                                    <Lock size={18} className={styles.inputIcon} />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className={styles.input}
                                        placeholder="Minimum 8 characters"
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

                            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                                {isLoading ? (
                                    <>
                                        <Loader2 size={18} className={styles.spinner} />
                                        Creating account...
                                    </>
                                ) : (
                                    <>
                                        Create account
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>

                            <p className={styles.terms}>
                                By creating an account, you agree to our{' '}
                                <Link href="/terms" className={styles.termsLink}>Terms of Service</Link>
                                {' '}and{' '}
                                <Link href="/privacy" className={styles.termsLink}>Privacy Policy</Link>
                            </p>
                        </form>
                    ) : (
                        <form onSubmit={handleVerify} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Verification Code</label>
                                <div className={styles.inputWrapper}>
                                    <Check size={18} className={styles.inputIcon} />
                                    <input
                                        type="text"
                                        className={styles.input}
                                        placeholder="123456"
                                        value={verificationCode}
                                        onChange={(e) => setVerificationCode(e.target.value)}
                                        required
                                        maxLength={6}
                                        pattern="[0-9]{6}"
                                        autoFocus
                                    />
                                </div>
                                <p className={styles.helperText}>Enter the code sent to your email to verify your account.</p>
                            </div>

                            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                                {isLoading ? (
                                    <>
                                        <Loader2 size={18} className={styles.spinner} />
                                        Verifying...
                                    </>
                                ) : (
                                    <>
                                        Verify Email
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    <p className={styles.altAction}>
                        Already have an account?{' '}
                        <Link href="/login" className={styles.altLink}>Sign in</Link>
                    </p>
                </div>
            </div>
        </div>
    )
}

export default function SignupPage() {
    return (
        <Suspense fallback={<div className={styles.authPage}><div className={styles.leftPanel}></div><div className={styles.rightPanel}></div></div>}>
            <SignupForm />
        </Suspense>
    )
}
