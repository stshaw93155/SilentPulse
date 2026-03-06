'use client'

import { useState } from 'react'
import { Bell, Plus, Mail, MessageSquare, Phone, Webhook, Trash2, Power, X, Send } from '@/lib/icons'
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
    DISCORD_DM: MessageSquare,
    SMS: Phone,
    WEBHOOK: Webhook,
    TELEGRAM: Send,
}

export default function AlertsPage({ data }: { data: AlertsData }) {
    const [showModal, setShowModal] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [isTesting, setIsTesting] = useState(false)
    const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null)
    const [tgPolling, setTgPolling] = useState(false)
    const [tgDetected, setTgDetected] = useState<{ chatId: string; label: string } | null>(null)
    const [tgOffset, setTgOffset] = useState<string | null>(null)
    const tgPollRef = useState<ReturnType<typeof setTimeout> | null>(null)
    // Discord DM connect state
    const [dcPolling, setDcPolling] = useState(false)
    const [dcDetected, setDcDetected] = useState<{ discordId: string; username: string; avatarUrl: string | null } | null>(null)
    const [newAlert, setNewAlert] = useState({
        channel: 'EMAIL',
        destination: '',
        websiteId: '',
        alertTypes: ['critical', 'recovery'],
    })

    const availableChannels: Record<string, string[]> = {
        FREE: ['EMAIL', 'TELEGRAM'],
        STARTER: ['EMAIL', 'TELEGRAM'],
        BETA: ['EMAIL', 'TELEGRAM'],
        SOLO: ['EMAIL', 'TELEGRAM'],
        FREELANCER: ['EMAIL', 'TELEGRAM', 'SLACK', 'DISCORD', 'DISCORD_DM'],
        AGENCY: ['EMAIL', 'TELEGRAM', 'SLACK', 'DISCORD', 'DISCORD_DM', 'SMS', 'WEBHOOK'],
        PRO_AGENCY: ['EMAIL', 'TELEGRAM', 'SLACK', 'DISCORD', 'DISCORD_DM', 'SMS', 'WEBHOOK'],
        ENTERPRISE: ['EMAIL', 'TELEGRAM', 'SLACK', 'DISCORD', 'DISCORD_DM', 'SMS', 'WEBHOOK'],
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

    const handleTestTelegram = async () => {
        const chatId = newAlert.destination.trim()
        if (!chatId) return
        setIsTesting(true)
        setTestResult(null)
        try {
            const res = await fetch('/api/alerts/test-telegram', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chatId }),
            })
            const json = await res.json()
            setTestResult({ ok: json.success, msg: json.message || json.error || 'Unknown result' })
        } catch {
            setTestResult({ ok: false, msg: 'Network error — check console' })
        } finally {
            setIsTesting(false)
        }
    }

    const handleTestDiscord = async () => {
        const webhookUrl = newAlert.destination.trim()
        if (!webhookUrl) return
        setIsTesting(true)
        setTestResult(null)
        try {
            const res = await fetch('/api/alerts/test-discord', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ webhookUrl }),
            })
            const json = await res.json()
            setTestResult({ ok: json.success, msg: json.message || json.error || 'Unknown result' })
        } catch {
            setTestResult({ ok: false, msg: 'Network error — check console' })
        } finally {
            setIsTesting(false)
        }
    }

    const handleTestDiscordDm = async () => {
        const discordUserId = newAlert.destination.trim()
        if (!discordUserId) return
        setIsTesting(true)
        setTestResult(null)
        try {
            const res = await fetch('/api/alerts/test-discord-dm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ discordUserId }),
            })
            const json = await res.json()
            setTestResult({ ok: json.success, msg: json.message || json.error || 'Unknown result' })
        } catch {
            setTestResult({ ok: false, msg: 'Network error — check console' })
        } finally {
            setIsTesting(false)
        }
    }

    const startDiscordConnect = () => {
        // Generate a random state key for this session
        const state = Math.random().toString(36).slice(2) + Date.now().toString(36)
        const appUrl = window.location.origin
        const clientId = process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID
        const redirectUri = encodeURIComponent(`${appUrl}/api/alerts/discord-connect`)
        const scope = encodeURIComponent('identify')
        const oauthUrl = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}`

        window.open(oauthUrl, 'discord-connect', 'width=500,height=700,scrollbars=yes')
        setDcPolling(true)
        setDcDetected(null)

        const deadline = Date.now() + 3 * 60 * 1000 // 3 minute timeout

        const poll = async (): Promise<void> => {
            if (Date.now() > deadline) { setDcPolling(false); return }
            try {
                const res = await fetch('/api/alerts/discord-connect', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ state }),
                })
                const json = await res.json()
                if (json.found) {
                    setDcDetected({ discordId: json.discordId, username: json.username, avatarUrl: json.avatarUrl })
                    setNewAlert(prev => ({ ...prev, destination: json.discordId }))
                    setDcPolling(false)
                    return
                }
            } catch { /* network hiccup — retry */ }
            await new Promise(r => setTimeout(r, 1500))
            return poll()
        }
        poll()
    }

    const startTelegramConnect = async () => {
        // Open the bot in Telegram
        window.open('https://t.me/SilentPulse_alerts_bot?start=connect', '_blank')

        setTgPolling(true)
        setTgDetected(null)

        let offset: string | null = null
        const deadline = Date.now() + 2 * 60 * 1000 // Stop after 2 minutes

        const poll = async (): Promise<void> => {
            if (Date.now() > deadline) {
                setTgPolling(false)
                return
            }
            try {
                const url = `/api/alerts/telegram-connect${offset ? `?offset=${offset}` : ''}`
                const res = await fetch(url)
                const json = await res.json()

                if (json.chatId) {
                    // ✅ Got a Chat ID — auto-fill and stop
                    const label = json.username || json.firstName || json.chatId
                    setTgDetected({ chatId: json.chatId, label })
                    setNewAlert(prev => ({ ...prev, destination: json.chatId }))
                    setTgPolling(false)
                    return
                }

                // Update offset for next poll, wait 1.5s then poll again
                if (json.nextOffset) offset = json.nextOffset
                await new Promise(r => setTimeout(r, 1500))
                return poll()
            } catch {
                // Network error — pause 3s and retry
                await new Promise(r => setTimeout(r, 3000))
                return poll()
            }
        }

        poll()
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

                            {/* Show normal destination field for non-special channels */}
                            {newAlert.channel !== 'TELEGRAM' && newAlert.channel !== 'DISCORD' && newAlert.channel !== 'DISCORD_DM' && (
                                <div className={styles.inputGroup}>
                                    <label>
                                        {newAlert.channel === 'EMAIL' ? 'Email Address' :
                                            newAlert.channel === 'SLACK' ? 'Slack Webhook URL' :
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
                            )}

                            {/* Discord: Webhook URL with setup guide */}
                            {newAlert.channel === 'DISCORD' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                    <div style={{ background: 'linear-gradient(135deg, #eef2ff 0%, #f5f3ff 100%)', border: '1px solid #c7d2fe', borderRadius: 12, padding: '16px 18px' }}>
                                        <div style={{ fontWeight: 700, color: '#4338ca', fontSize: '0.85rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <span style={{ fontSize: '1.1rem' }}>🎮</span> How to get your Discord Webhook URL
                                        </div>
                                        <ol style={{ margin: 0, paddingLeft: 18, fontSize: '0.78rem', color: '#4338ca', lineHeight: 1.8 }}>
                                            <li>Open your Discord server → <strong>Server Settings</strong></li>
                                            <li>Go to <strong>Integrations</strong> → <strong>Webhooks</strong></li>
                                            <li>Click <strong>New Webhook</strong> → choose channel → <strong>Copy Webhook URL</strong></li>
                                            <li>Paste it below</li>
                                        </ol>
                                    </div>
                                    <div className={styles.inputGroup} style={{ margin: 0 }}>
                                        <label>Discord Webhook URL</label>
                                        <input
                                            type="text"
                                            placeholder="https://discord.com/api/webhooks/..."
                                            value={newAlert.destination}
                                            onChange={e => setNewAlert({ ...newAlert, destination: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Discord Bot DM: OAuth Connect flow */}
                            {newAlert.channel === 'DISCORD_DM' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                                    {/* State 1: Not connected */}
                                    {!dcPolling && !dcDetected && (
                                        <div style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)', border: '1px solid #5865F2', borderRadius: 12, padding: '20px', textAlign: 'center' }}>
                                            <button
                                                onClick={startDiscordConnect}
                                                style={{
                                                    display: 'inline-flex', alignItems: 'center', gap: 10,
                                                    padding: '12px 28px', borderRadius: 9999,
                                                    background: '#5865F2', color: '#fff',
                                                    fontWeight: 700, fontSize: '0.95rem',
                                                    border: 'none', cursor: 'pointer',
                                                    boxShadow: '0 4px 18px rgba(88,101,242,0.5)',
                                                }}
                                            >
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.079.11 18.1.127 18.114a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" /></svg>
                                                Connect Discord
                                            </button>
                                            <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: '#6b7280', lineHeight: 1.5 }}>
                                                Authorise with your Discord account → User ID is auto-detected
                                            </p>
                                        </div>
                                    )}

                                    {/* State 2: Waiting / polling */}
                                    {dcPolling && (
                                        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
                                            <div style={{ width: 16, height: 16, border: '2.5px solid #5865F2', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }} />
                                            <div>
                                                <div style={{ fontWeight: 700, color: '#92400e', fontSize: '0.875rem' }}>Waiting for Discord authorization…</div>
                                                <div style={{ fontSize: '0.75rem', color: '#b45309', marginTop: 2 }}>Authorize in the popup window that opened</div>
                                            </div>
                                            <button onClick={() => setDcPolling(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: '#b45309' }}>✕</button>
                                        </div>
                                    )}

                                    {/* State 3: Connected ✅ */}
                                    {dcDetected && (
                                        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
                                            {dcDetected.avatarUrl
                                                ? <img src={dcDetected.avatarUrl} alt="" style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0 }} />
                                                : <span style={{ fontSize: '1.8rem' }}>✅</span>
                                            }
                                            <div>
                                                <div style={{ fontWeight: 700, color: '#166534', fontSize: '0.875rem' }}>Connected as {dcDetected.username}</div>
                                                <div style={{ fontSize: '0.75rem', color: '#15803d', marginTop: 2 }}>ID: <code>{dcDetected.discordId}</code> auto-filled</div>
                                            </div>
                                            <button
                                                onClick={() => { setDcDetected(null); setNewAlert(p => ({ ...p, destination: '' })) }}
                                                style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.75rem', color: '#166534', textDecoration: 'underline' }}
                                            >Change</button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {newAlert.channel === 'TELEGRAM' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                                    {/* ── State 1: Not yet connected ── */}
                                    {!tgPolling && !tgDetected && (
                                        <div style={{ background: 'linear-gradient(135deg, #e8f4fd 0%, #f0f9ff 100%)', border: '1px solid #bae6fd', borderRadius: 12, padding: '18px 20px', textAlign: 'center' }}>
                                            <button
                                                onClick={startTelegramConnect}
                                                style={{
                                                    display: 'inline-flex', alignItems: 'center', gap: 10,
                                                    padding: '12px 28px', borderRadius: 9999,
                                                    background: '#0088cc', color: '#fff',
                                                    fontWeight: 700, fontSize: '0.95rem',
                                                    border: 'none', cursor: 'pointer',
                                                    boxShadow: '0 4px 14px rgba(0,136,204,0.4)',
                                                }}
                                            >
                                                <Send size={18} />
                                                Connect Telegram
                                            </button>
                                            <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: '#0369a1', lineHeight: 1.5 }}>
                                                Opens <strong>@SilentPulse_alerts_bot</strong> → click <strong>Start</strong> → Chat ID is auto-detected
                                            </p>
                                        </div>
                                    )}

                                    {/* ── State 2: Polling / waiting ── */}
                                    {tgPolling && (
                                        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
                                            <div style={{ width: 16, height: 16, border: '2.5px solid #f59e0b', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }} />
                                            <div>
                                                <div style={{ fontWeight: 700, color: '#92400e', fontSize: '0.875rem' }}>Waiting for connection…</div>
                                                <div style={{ fontSize: '0.75rem', color: '#b45309', marginTop: 2 }}>
                                                    Open Telegram → find <strong>@SilentPulse_alerts_bot</strong> → tap <strong>Start</strong>
                                                </div>
                                            </div>
                                            <button onClick={() => setTgPolling(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: '#b45309' }}>✕</button>
                                        </div>
                                    )}

                                    {/* ── State 3: Detected ✅ ── */}
                                    {tgDetected && (
                                        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
                                            <span style={{ fontSize: '1.4rem' }}>✅</span>
                                            <div>
                                                <div style={{ fontWeight: 700, color: '#166534', fontSize: '0.875rem' }}>Connected as {tgDetected.label}</div>
                                                <div style={{ fontSize: '0.75rem', color: '#15803d', marginTop: 2 }}>Chat ID: <code>{tgDetected.chatId}</code> auto-filled</div>
                                            </div>
                                            <button
                                                onClick={() => { setTgDetected(null); setNewAlert(p => ({ ...p, destination: '' })) }}
                                                style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.75rem', color: '#166534', textDecoration: 'underline' }}
                                            >
                                                Change
                                            </button>
                                        </div>
                                    )}

                                    {/* Manual override always visible */}
                                    <div className={styles.inputGroup} style={{ margin: 0 }}>
                                        <label style={{ fontSize: '0.8rem', color: '#888' }}>
                                            {tgDetected ? 'Chat ID (auto-detected)' : 'Or enter Chat ID manually'}
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="-1001234567890 or @yourchannel"
                                            value={newAlert.destination}
                                            onChange={e => setNewAlert({ ...newAlert, destination: e.target.value })}
                                            style={{ color: tgDetected ? '#166534' : undefined, fontWeight: tgDetected ? 600 : undefined }}
                                        />
                                    </div>
                                </div>
                            )}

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

                        <div className={styles.modalFooter} style={{ flexDirection: 'column', gap: 10, alignItems: 'stretch' }}>
                            {testResult && (
                                <div style={{ fontSize: '0.8rem', padding: '8px 12px', borderRadius: 8, background: testResult.ok ? '#f0fdf4' : '#fef2f2', color: testResult.ok ? '#166534' : '#991b1b', border: `1px solid ${testResult.ok ? '#bbf7d0' : '#fecaca'}` }}>
                                    {testResult.ok ? '✅' : '❌'} {testResult.msg}
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                <button onClick={() => setShowModal(false)} className={styles.cancelBtn}>
                                    Cancel
                                </button>
                                {(newAlert.channel === 'TELEGRAM' || newAlert.channel === 'DISCORD' || newAlert.channel === 'DISCORD_DM') && (
                                    <button
                                        onClick={
                                            newAlert.channel === 'TELEGRAM' ? handleTestTelegram :
                                                newAlert.channel === 'DISCORD_DM' ? handleTestDiscordDm :
                                                    handleTestDiscord
                                        }
                                        disabled={isTesting || !newAlert.destination.trim()}
                                        style={{ padding: '10px 20px', borderRadius: 9999, border: '1px solid #d1d5db', background: '#fff', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', opacity: isTesting ? 0.6 : 1 }}
                                    >
                                        {isTesting ? 'Sending...' :
                                            newAlert.channel === 'DISCORD' ? '🎮 Send Test' :
                                                newAlert.channel === 'DISCORD_DM' ? '🤖 Send Test DM' :
                                                    '🤖 Send Test'}
                                    </button>
                                )}
                                <button
                                    onClick={handleCreate}
                                    className={styles.submitBtn}
                                    disabled={isLoading || !newAlert.destination.trim()}
                                >
                                    {isLoading ? 'Creating...' : 'Create Alert'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
