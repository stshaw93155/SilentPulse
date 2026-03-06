'use client'

import { useState } from 'react'
import { User, Mail, Lock, CreditCard, Loader2, Check, Shield, Smartphone, Copy } from '@/lib/icons'
import { format } from 'date-fns'
import styles from './SettingsPage.module.css'

interface SettingsData {
    user: {
        id: string
        email: string
        name: string | null
        planTier: string
        createdAt: Date
        websiteCount: number
        twoFactorEnabled: boolean
    } | null
}

import { PLAN_LIMITS } from '@/lib/payment/plans'
import { PLAN_PRICING, formatPrice } from '@/lib/payment/pricing'

export default function SettingsPage({ data }: { data: SettingsData }) {
    const [isLoading, setIsLoading] = useState(false)
    const [message, setMessage] = useState('')
    const [profile, setProfile] = useState({
        name: data.user?.name || '',
        email: data.user?.email || '',
    })
    const [passwords, setPasswords] = useState({
        current: '',
        new: '',
        confirm: '',
    })

    // 2FA State
    const [twoFactorEnabled, setTwoFactorEnabled] = useState(data.user?.twoFactorEnabled || false)
    const [isSetup2FA, setIsSetup2FA] = useState(false)
    const [qrCode, setQrCode] = useState('')
    const [secret, setSecret] = useState('')
    const [verificationCode, setVerificationCode] = useState('')

    // Coupon State
    const [couponCode, setCouponCode] = useState('')
    const [couponLoading, setCouponLoading] = useState(false)
    const [couponMessage, setCouponMessage] = useState('')

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setMessage('')

        const res = await fetch('/api/user/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profile),
        })

        if (res.ok) {
            setMessage('Profile updated successfully!')
        } else {
            const data = await res.json()
            setMessage(data.error || 'Failed to update profile')
        }
        setIsLoading(false)
    }

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault()
        if (passwords.new !== passwords.confirm) {
            setMessage('Passwords do not match')
            return
        }
        setIsLoading(true)
        setMessage('')

        const res = await fetch('/api/user/password', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                currentPassword: passwords.current,
                newPassword: passwords.new,
            }),
        })

        if (res.ok) {
            setMessage('Password changed successfully!')
            setPasswords({ current: '', new: '', confirm: '' })
        } else {
            const data = await res.json()
            setMessage(data.error || 'Failed to change password')
        }
        setIsLoading(false)
    }

    const start2FASetup = async () => {
        setIsLoading(true)
        try {
            const res = await fetch('/api/auth/2fa')
            const data = await res.json()

            if (res.ok) {
                setQrCode(data.qrCode)
                setSecret(data.secret)
                setIsSetup2FA(true)
            } else {
                setMessage(data.error || 'Failed to start 2FA setup')
            }
        } catch (error) {
            setMessage('Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    const verifyAndEnable2FA = async () => {
        setIsLoading(true)
        try {
            const res = await fetch('/api/auth/2fa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: verificationCode, secret: secret })
            })
            const data = await res.json()

            if (res.ok) {
                setTwoFactorEnabled(true)
                setIsSetup2FA(false)
                setMessage('Two-factor authentication enabled successfully!')
            } else {
                setMessage(data.error || 'Verification failed')
            }
        } catch (error) {
            setMessage('Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    const disable2FA = async () => {
        if (!confirm('Are you sure you want to disable 2FA? This will make your account less secure.')) return

        setIsLoading(true)
        try {
            const res = await fetch('/api/auth/2fa', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: verificationCode }) // In a real app we might ask for password or code
            })
            // For now let's just assume we need code or password, but the API I wrote requires code OR password. 
            // Actually the DELETE route I wrote checks code. So user needs to enter code to disable.
            // Let's prompt for code if enabled.

            // Wait, to disable I should probably ask for password. 
            // But my API implementation in previous turn (Step 558) checks for `code`.
            // Let's stick to the code requirement for now or update API later.
            // For simplicity in UI, if 2FA is enabled, I'll show a "Disable" button that opens a modal/input for code.
            // But for now, let's just handle the "I have the code" flow. 

            // Actually, let's just try without code first and see if my API demands it. 
            // My API: `const { code, password } = await req.json()`. It validates `code`.

            // OK, I'll add a simple prompt for the 2FA code to disable it.
            const code = prompt('Please enter a 2FA code to confirm disabling:')
            if (!code) {
                setIsLoading(false)
                return
            }

            const res2 = await fetch('/api/auth/2fa', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code })
            })

            if (res2.ok) {
                setTwoFactorEnabled(false)
                setMessage('2FA disabled successfully')
            } else {
                const data = await res2.json()
                setMessage(data.error || 'Failed to disable 2FA')
            }
        } catch (error) {
            setMessage('Something went wrong')
        } finally {
            setIsLoading(false)
        }
    }

    const handleCouponRedeem = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!couponCode.trim()) {
            setCouponMessage('Please enter a coupon code')
            return
        }

        setCouponLoading(true)
        setCouponMessage('')

        try {
            const res = await fetch('/api/coupons/redeem', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: couponCode }),
            })

            const data = await res.json()

            if (res.ok) {
                setCouponMessage(data.message || 'Coupon redeemed successfully!')
                setCouponCode('')
                // Reload page to show updated plan
                setTimeout(() => window.location.reload(), 2000)
            } else {
                setCouponMessage(data.error || 'Failed to redeem coupon')
            }
        } catch (error) {
            setCouponMessage('Something went wrong. Please try again.')
        } finally {
            setCouponLoading(false)
        }
    }

    const planLimits = PLAN_LIMITS[data.user?.planTier as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.FREE
    const planPrice = PLAN_PRICING[data.user?.planTier as keyof typeof PLAN_PRICING]?.INR?.monthly || 0

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Settings</h1>

            {message && (
                <div className={`${styles.message} ${message.includes('success') ? styles.success : styles.error}`}>
                    {message}
                </div>
            )}

            <div className={styles.grid}>
                {/* ── Main Column ── */}
                <div className={styles.mainColumn}>
                    {/* Profile Section */}
                    <div className={styles.section}>
                        <div className={styles.sectionHeader}>
                            <User size={20} />
                            <h2>Profile</h2>
                        </div>
                        <form onSubmit={handleProfileUpdate} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label>Name</label>
                                <input
                                    type="text"
                                    value={profile.name}
                                    onChange={e => setProfile({ ...profile, name: e.target.value })}
                                    placeholder="Your name"
                                />
                            </div>
                            <div className={styles.inputGroup}>
                                <label>Email</label>
                                <input
                                    type="email"
                                    value={profile.email}
                                    onChange={e => setProfile({ ...profile, email: e.target.value })}
                                />
                            </div>
                            <button type="submit" className={styles.saveBtn} disabled={isLoading}>
                                {isLoading ? <Loader2 size={16} className={styles.spinner} /> : <Check size={16} />}
                                Save Changes
                            </button>
                        </form>
                    </div>

                    {/* Security Section (Password + 2FA) */}
                    <div className={styles.section}>
                        <div className={styles.sectionHeader}>
                            <Shield size={20} />
                            <h2>Security</h2>
                        </div>

                        <div className={styles.subSection}>
                            <h3 className={styles.subTitle}>Two-Factor Authentication</h3>
                            <p className={styles.subDesc}>
                                Add an extra layer of security to your account by using Google Authenticator or Authy.
                            </p>

                            {twoFactorEnabled ? (
                                <div className={styles.twoFactorActive}>
                                    <div className={styles.statusBadge}>
                                        <Check size={14} />
                                        2FA Enabled
                                    </div>
                                    <button
                                        onClick={disable2FA}
                                        className={`${styles.saveBtn} ${styles.dangerBtn}`}
                                        disabled={isLoading}
                                    >
                                        Disable 2FA
                                    </button>
                                </div>
                            ) : isSetup2FA ? (
                                <div className={styles.setup2FA}>
                                    <div className={styles.qrContainer}>
                                        {qrCode && <img src={qrCode} alt="2FA QR Code" className={styles.qrCode} />}
                                    </div>

                                    <div className={styles.setupSteps}>
                                        <ol>
                                            <li>Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)</li>
                                            <li>Enter the 6-digit code below to verify</li>
                                        </ol>

                                        <div className={styles.inputGroup}>
                                            <label>Verification Code</label>
                                            <input
                                                type="text"
                                                placeholder="123456"
                                                value={verificationCode}
                                                onChange={e => setVerificationCode(e.target.value)}
                                                maxLength={6}
                                                className={styles.codeInput}
                                            />
                                        </div>
                                        <div className={styles.setupActions}>
                                            <button onClick={verifyAndEnable2FA} className={styles.saveBtn} disabled={isLoading || verificationCode.length !== 6}>
                                                Verify & Enable
                                            </button>
                                            <button onClick={() => setIsSetup2FA(false)} className={styles.cancelBtn}>
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <button onClick={start2FASetup} className={styles.saveBtn} disabled={isLoading}>
                                    <Smartphone size={16} />
                                    Enable 2FA
                                </button>
                            )}
                        </div>

                        <div className={styles.divider}></div>

                        <h3 className={styles.subTitle}>Change Password</h3>
                        <form onSubmit={handlePasswordChange} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label>Current Password</label>
                                <input
                                    type="password"
                                    value={passwords.current}
                                    onChange={e => setPasswords({ ...passwords, current: e.target.value })}
                                />
                            </div>
                            <div className={styles.inputGroup}>
                                <label>New Password</label>
                                <input
                                    type="password"
                                    value={passwords.new}
                                    onChange={e => setPasswords({ ...passwords, new: e.target.value })}
                                    minLength={8}
                                />
                            </div>
                            <div className={styles.inputGroup}>
                                <label>Confirm New Password</label>
                                <input
                                    type="password"
                                    value={passwords.confirm}
                                    onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                                />
                            </div>
                            <button type="submit" className={styles.saveBtn} disabled={isLoading}>
                                Update Password
                            </button>
                        </form>
                    </div>

                    {/* Coupon Code Section */}
                    <div className={styles.section}>
                        <div className={styles.sectionHeader}>
                            <CreditCard size={20} />
                            <h2>Redeem Coupon</h2>
                        </div>
                        <p className={styles.subDesc}>
                            Have a promotional code? Redeem it here to unlock premium features!
                        </p>

                        {couponMessage && (
                            <div className={`${styles.message} ${couponMessage.includes('success') || couponMessage.includes('redeemed') ? styles.success : styles.error}`}>
                                {couponMessage}
                            </div>
                        )}

                        <form onSubmit={handleCouponRedeem} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label>Coupon Code</label>
                                <input
                                    type="text"
                                    value={couponCode}
                                    onChange={e => setCouponCode(e.target.value.toUpperCase())}
                                    placeholder="ENTER-YOUR-CODE"
                                    className={styles.couponInput}
                                    disabled={couponLoading}
                                />
                            </div>
                            <button
                                type="submit"
                                className={styles.saveBtn}
                                disabled={couponLoading || !couponCode.trim()}
                            >
                                {couponLoading ? <Loader2 size={16} className={styles.spinner} /> : <Check size={16} />}
                                Redeem Code
                            </button>
                        </form>
                    </div>
                </div>

                {/* ── Side Column ── */}
                <div className={styles.sideColumn}>
                    {/* Plan Section */}
                    <div className={styles.planCard}>
                        <div className={styles.planInfo}>
                            <span className={styles.planName}>{data.user?.planTier}</span>
                            <span className={styles.planPrice}>
                                {formatPrice(planPrice, 'INR')}/month
                            </span>
                        </div>
                        <div className={styles.planDetails}>
                            <p><strong>{data.user?.websiteCount}</strong> of <strong>{planLimits.maxWebsites}</strong> websites used</p>
                            <p>Check interval: Every <strong>{planLimits.checkInterval}</strong> minutes</p>
                            <p>Data retention: <strong>{planLimits.dataRetention}</strong> days</p>
                            <p>Member since: <strong>{data.user ? format(new Date(data.user.createdAt), 'MMM d, yyyy') : '-'}</strong></p>
                        </div>
                        {data.user?.planTier !== 'AGENCY' && data.user?.planTier !== 'ENTERPRISE' && data.user?.planTier !== 'PRO_AGENCY' && (
                            <a href="/pricing" className={styles.upgradeBtn}>
                                Upgrade Plan
                            </a>
                        )}
                    </div>

                    {/* Danger Zone */}
                    <div className={`${styles.section} ${styles.danger}`}>
                        <div className={styles.sectionHeader}>
                            <h2>Danger Zone</h2>
                        </div>
                        <p className={styles.dangerText}>
                            Once you delete your account, there is no going back. All your data will be permanently deleted.
                        </p>
                        <button className={styles.deleteBtn}>Delete Account</button>
                    </div>
                </div>
            </div>
        </div>
    )
}
