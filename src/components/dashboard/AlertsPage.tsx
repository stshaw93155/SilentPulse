'use client'

import { useState } from 'react'
import { Bell, Plus, Mail, MessageSquare, Phone, Webhook, Trash2, Power, X } from 'lucide-react'
import styles from './AlertsPage.module.css'

interface AlertConfig {
    id: string
    channel: string
    destination: string
    alertTypes: string[]
    isEnabled: boolean
    websiteId: string | null
    websiteName: string
    quietStart: string | null
    quietEnd: string | null
}

interface AlertsData {
    planTier: string
    alertConfigs: AlertConfig[]
    websites: Array<{ id: string; name: string }>
}

const channelIcons: Record<string, typeof Mail> = {
    EMAIL: Mail,
    SLACK: MessageSquare,
    DISCORD: MessageSquare,
    SMS: Phone,
    WEBHOOK: Webhook,
}

export default function AlertsPage({ data }: { data: AlertsData }) {
    const [showModal, setShowModal] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [newAlert, setNewAlert] = useState({
        channel: 'EMAIL',
        destination: '',
        websiteId: '',
        alertTypes: ['critical', 'recovery'],
    })

    const availableChannels: Record<string, string[]> = {
        FREE: ['EMAIL'],
        BETA: ['EMAIL'],
        BASIC: ['EMAIL'],
        PRO: ['EMAIL', 'SLACK', 'DISCORD'],
        PREMIUM: ['EMAIL', 'SLACK', 'DISCORD', 'SMS', 'WEBHOOK'],
        ENTERPRISE: ['EMAIL', 'SLACK', 'DISCORD', 'SMS', 'WEBHOOK'],
        SOLO: ['EMAIL'],
        FREELANCER: ['EMAIL', 'SLACK', 'DISCORD'],
        AGENCY: ['EMAIL', 'SLACK', 'DISCORD', 'SMS', 'WEBHOOK'],
        PRO_AGENCY: ['EMAIL', 'SLACK', 'DISCORD', 'SMS', 'WEBHOOK'],
    }

    const channels = availableChannels[data.planTier as keyof typeof availableChannels] || ['EMAIL']

    const handleCreate = async () => {
        setIsLoading(true)
        try {
            const res = await fetch('/api/alerts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newAlert),
            })
            const data = await res.json()
            if (res.ok) {
                setShowModal(false)
                window.location.reload()
            } else {
                alert(data.error || 'Failed to create alert')
            }
        } catch (err) {
            alert('Failed to create alert')
        } finally {
            setIsLoading(false)
        }
    }

    const handleToggle = async (id: string, enabled: boolean) => {
        await fetch(`/api/alerts/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isEnabled: !enabled }),
        })
        window.location.reload()
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this alert configuration?')) return
        await fetch(`/api/alerts/${id}`, { method: 'DELETE' })
        window.location.reload()
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Alerts</h1>
                    <p className={styles.subtitle}>Configure how you get notified when something goes wrong</p>
                </div>
                <button onClick={() => setShowModal(true)} className={styles.addBtn}>
                    <Plus size={18} />
                    Add Alert
                </button>
            </div>

            {data.alertConfigs.length === 0 ? (
                <div className={styles.emptyState}>
                    <Bell size={64} className={styles.emptyIcon} />
                    <h2>No alerts configured</h2>
                    <p>Add your first alert to get notified when your sites go down or have issues.</p>
                    <button onClick={() => setShowModal(true)} className={styles.emptyBtn}>
                        <Plus size={18} />
                        Create Your First Alert
                    </button>
                </div>
            ) : (
                <div className={styles.alertsList}>
                    {data.alertConfigs.map(alert => {
                        const Icon = channelIcons[alert.channel] || Bell
                        return (
                            <div key={alert.id} className={`${styles.alertCard} ${!alert.isEnabled ? styles.disabled : ''}`}>
                                <div className={styles.alertIcon}>
                                    <Icon size={20} />
                                </div>
                                <div className={styles.alertInfo}>
                                    <div className={styles.alertHeader}>
                                        <span className={styles.alertChannel}>{alert.channel}</span>
                                        <span className={styles.alertWebsite}>{alert.websiteName}</span>
                                    </div>
                                    <span className={styles.alertDestination}>{alert.destination}</span>
                                    <div className={styles.alertTypes}>
                                        {alert.alertTypes.map(type => (
                                            <span key={type} className={styles.alertType}>{type}</span>
                                        ))}
                                    </div>
                                </div>
                                <div className={styles.alertActions}>
                                    <button
                                        className={`${styles.toggleBtn} ${alert.isEnabled ? styles.enabled : ''}`}
                                        onClick={() => handleToggle(alert.id, alert.isEnabled)}
                                        title={alert.isEnabled ? 'Disable' : 'Enable'}
                                    >
                                        <Power size={16} />
                                    </button>
                                    <button
                                        className={styles.deleteBtn}
                                        onClick={() => handleDelete(alert.id)}
                                        title="Delete"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Add Alert Modal */}
            {showModal && (
                <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
                    <div className={styles.modal} onClick={e => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h2>Add Alert</h2>
                            <button onClick={() => setShowModal(false)} className={styles.closeBtn}>
                                <X size={20} />
                            </button>
                        </div>

                        <div className={styles.modalBody}>
                            <div className={styles.inputGroup}>
                                <label>Channel</label>
                                <select
                                    value={newAlert.channel}
                                    onChange={e => setNewAlert({ ...newAlert, channel: e.target.value })}
                                >
                                    {channels.map(ch => (
                                        <option key={ch} value={ch}>{ch}</option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.inputGroup}>
                                <label>
                                    {newAlert.channel === 'EMAIL' ? 'Email Address' :
                                        newAlert.channel === 'SLACK' ? 'Slack Webhook URL' :
                                            newAlert.channel === 'DISCORD' ? 'Discord Webhook URL' :
                                                newAlert.channel === 'SMS' ? 'Phone Number' :
                                                    'Webhook URL'}
                                </label>
                                <input
                                    type={newAlert.channel === 'EMAIL' ? 'email' : 'text'}
                                    placeholder={newAlert.channel === 'EMAIL' ? 'you@example.com' : 'https://...'}
                                    value={newAlert.destination}
                                    onChange={e => setNewAlert({ ...newAlert, destination: e.target.value })}
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label>Website (optional)</label>
                                <select
                                    value={newAlert.websiteId}
                                    onChange={e => setNewAlert({ ...newAlert, websiteId: e.target.value })}
                                >
                                    <option value="">All Websites</option>
                                    {data.websites.map(w => (
                                        <option key={w.id} value={w.id}>{w.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.inputGroup}>
                                <label>Alert Types</label>
                                <div className={styles.checkboxGroup}>
                                    {['critical', 'warning', 'info', 'recovery'].map(type => (
                                        <label key={type} className={styles.checkbox}>
                                            <input
                                                type="checkbox"
                                                checked={newAlert.alertTypes.includes(type)}
                                                onChange={e => {
                                                    if (e.target.checked) {
                                                        setNewAlert({ ...newAlert, alertTypes: [...newAlert.alertTypes, type] })
                                                    } else {
                                                        setNewAlert({ ...newAlert, alertTypes: newAlert.alertTypes.filter(t => t !== type) })
                                                    }
                                                }}
                                            />
                                            <span>{type}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className={styles.modalFooter}>
                            <button onClick={() => setShowModal(false)} className={styles.cancelBtn}>
                                Cancel
                            </button>
                            <button
                                onClick={handleCreate}
                                className={styles.submitBtn}
                                disabled={!newAlert.destination || isLoading}
                            >
                                {isLoading ? 'Creating...' : 'Create Alert'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
