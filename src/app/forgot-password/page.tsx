'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Zap, Mail, Lock, ArrowRight, Loader2, ArrowLeft, KeyRound } from 'lucide-react'
import styles from '../login/auth.module.css'

export default function ForgotPasswordPage() {
    const router = useRouter()
    const [step, setStep] = useState<'email' | 'code' | 'newPassword'>('email')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [formData, setFormData] = useState({
        email: '',
        code: '',
        newPassword: '',
        confirmPassword: '',
    })

    const handleRequestCode = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const response = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: formData.email }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to send reset code')
            }

            setSuccess('If an account exists, you will receive a reset code.')
            setStep('code')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        if (formData.newPassword !== formData.confirmPassword) {
            setError('Passwords do not match')
            return
        }

        setIsLoading(true)

        try {
            const response = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: formData.email,
                    code: formData.code,
                    newPassword: formData.newPassword,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to reset password')
            }

            setSuccess('Password reset successfully!')
            setTimeout(() => router.push('/login'), 2000)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className={styles.authPage}>
            {/* Left Panel */}
            <div className={styles.leftPanel}>
                <div className={styles.brandSection}>
                    <div className={styles.brandLogo}>
                        <div className={styles.brandIcon}>
                            <Zap size={24} />
                        </div>
                        <span className={styles.brandName}>SilentPulse</span>
                    </div>

                    <h1 className={styles.headline}>
                        Reset your
                        <br />
                        password.
                    </h1>
                    <p className={styles.tagline}>
                        We'll send a verification code to your email to reset your password securely.
                    </p>
                </div>

                <div className={styles.trustedBy}>
                    <span>Secure password recovery</span>
                </div>
            </div>

            {/* Right Panel - Form */}
            <div className={styles.rightPanel}>
                <div className={styles.formContainer}>
                    <Link href="/" className={styles.mobilelogo}>
                        <div className={styles.mobileLogoIcon}>
                            <Zap size={20} />
                        </div>
                        <span className={styles.mobileLogoText}>SilentPulse</span>
                    </Link>

                    <div className={styles.formHeader}>
                        <h1 className={styles.title}>
                            {step === 'email' && 'Forgot Password'}
                            {step === 'code' && 'Enter Code'}
                            {step === 'newPassword' && 'New Password'}
                        </h1>
                        <p className={styles.subtitle}>
                            {step === 'email' && 'Enter your email to receive a reset code'}
                            {step === 'code' && 'Enter the 6-digit code sent to your email'}
                            {step === 'newPassword' && 'Create a new secure password'}
                        </p>
                    </div>

                    {error && <div className={styles.error}>{error}</div>}
                    {success && <div className={styles.success}>{success}</div>}

                    {step === 'email' && (
                        <form onSubmit={handleRequestCode} className={styles.form}>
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

                            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                                {isLoading ? (
                                    <>
                                        <Loader2 size={18} className={styles.spinner} />
                                        Sending...
                                    </>
                                ) : (
                                    <>
                                        Send Reset Code
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    {step === 'code' && (
                        <form onSubmit={(e) => { e.preventDefault(); setStep('newPassword') }} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Verification Code</label>
                                <div className={styles.inputWrapper}>
                                    <KeyRound size={18} className={styles.inputIcon} />
                                    <input
                                        type="text"
                                        className={styles.input}
                                        placeholder="123456"
                                        value={formData.code}
                                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                        required
                                        maxLength={6}
                                        pattern="[0-9]{6}"
                                    />
                                </div>
                            </div>

                            <button type="submit" className={styles.submitBtn}>
                                Verify Code
                                <ArrowRight size={18} />
                            </button>
                        </form>
                    )}

                    {step === 'newPassword' && (
                        <form onSubmit={handleResetPassword} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>New Password</label>
                                <div className={styles.inputWrapper}>
                                    <Lock size={18} className={styles.inputIcon} />
                                    <input
                                        type="password"
                                        className={styles.input}
                                        placeholder="Minimum 8 characters"
                                        value={formData.newPassword}
                                        onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                                        required
                                        minLength={8}
                                    />
                                </div>
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Confirm Password</label>
                                <div className={styles.inputWrapper}>
                                    <Lock size={18} className={styles.inputIcon} />
                                    <input
                                        type="password"
                                        className={styles.input}
                                        placeholder="Confirm your password"
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                        required
                                        minLength={8}
                                    />
                                </div>
                            </div>

                            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                                {isLoading ? (
                                    <>
                                        <Loader2 size={18} className={styles.spinner} />
                                        Resetting...
                                    </>
                                ) : (
                                    <>
                                        Reset Password
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    <p className={styles.altAction}>
                        <Link href="/login" className={styles.altLink}>
                            <ArrowLeft size={16} />
                            Back to login
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    )
}
