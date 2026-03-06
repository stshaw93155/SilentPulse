'use client'

import { useState, useEffect } from 'react'
import { X, Globe, CheckCircle, Link2, Bell, Sparkles, ArrowRight } from '@/lib/icons'
import Link from 'next/link'
import styles from './OnboardingModal.module.css'

interface OnboardingModalProps {
    isOpen: boolean
    onClose: () => void
}

const steps = [
    {
        icon: Globe,
        title: 'Add Your Websites',
        description: 'Start by adding the websites you want to monitor. We\'ll begin checking them immediately.',
    },
    {
        icon: CheckCircle,
        title: 'Uptime Monitoring',
        description: 'We check your sites every 5 minutes (or faster on paid plans) and alert you if they go down.',
    },
    {
        icon: Link2,
        title: 'Broken Link Detection',
        description: 'We automatically crawl your pages to find broken links that hurt your SEO and user experience.',
    },
    {
        icon: Bell,
        title: 'Instant Alerts',
        description: 'Get notified via email, Slack, or SMS the moment something goes wrong.',
    },
]

export default function OnboardingModal({ isOpen, onClose }: OnboardingModalProps) {
    const [currentStep, setCurrentStep] = useState(0)

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => {
            document.body.style.overflow = ''
        }
    }, [isOpen])

    if (!isOpen) return null

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1)
        }
    }

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(currentStep - 1)
        }
    }

    const handleSkip = () => {
        localStorage.setItem('SilentPulse_onboarding_complete', 'true')
        onClose()
    }

    const handleGetStarted = () => {
        localStorage.setItem('SilentPulse_onboarding_complete', 'true')
        onClose()
    }

    const CurrentIcon = steps[currentStep].icon

    return (
        <div className={styles.overlay} onClick={handleSkip}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <button className={styles.closeBtn} onClick={handleSkip}>
                    <X size={20} />
                </button>

                <div className={styles.header}>
                    <div className={styles.sparkle}>
                        <Sparkles size={24} />
                    </div>
                    <h2 className={styles.title}>Welcome to SilentPulse!</h2>
                    <p className={styles.subtitle}>Let's get you started with monitoring your websites</p>
                </div>

                <div className={styles.content}>
                    <div className={styles.iconWrapper}>
                        <CurrentIcon size={48} />
                    </div>
                    <h3 className={styles.stepTitle}>{steps[currentStep].title}</h3>
                    <p className={styles.stepDescription}>{steps[currentStep].description}</p>
                </div>

                <div style={{ padding: '0 28px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className={styles.dots}>
                        {steps.map((_, index) => (
                            <button
                                key={index}
                                className={`${styles.dot} ${index === currentStep ? styles.active : ''}`}
                                onClick={() => setCurrentStep(index)}
                            />
                        ))}
                    </div>

                    <div className={styles.actions} style={{ justifyContent: currentStep < steps.length - 1 ? 'space-between' : 'center' }}>
                        {currentStep < steps.length - 1 ? (
                            <>
                                <button className={styles.skipBtn} onClick={handleSkip}>
                                    Skip
                                </button>
                                <button className={styles.nextBtn} onClick={handleNext}>
                                    Next
                                    <ArrowRight size={16} />
                                </button>
                            </>
                        ) : (
                            <>
                                <button className={styles.skipBtn} onClick={handleBack}>
                                    ← Back
                                </button>
                                <Link
                                    href="/dashboard/websites/new"
                                    className={styles.getStartedBtn}
                                    onClick={handleGetStarted}
                                >
                                    <Globe size={18} />
                                    Add Your First Website
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
