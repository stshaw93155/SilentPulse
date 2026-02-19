'use client'

import { useState } from 'react'
import { ChevronRight, Globe, Bell, Link2, Settings, Zap, Shield, Code } from 'lucide-react'
import styles from './DocsPage.module.css'

const sections = [
    {
        id: 'getting-started',
        icon: Zap,
        title: 'Getting Started',
        content: `
## Quick Start Guide

Welcome to SilentPulse! Follow these steps to start monitoring your websites:

### 1. Create an Account
Sign up for a free account at [SilentPulse.com/signup](/signup). No credit card required.

### 2. Add Your First Website
1. Go to your Dashboard
2. Click "Add Website"
3. Enter your website name and URL
4. Choose your monitoring interval
5. Click "Add Website"

### 3. View Your Dashboard
After adding a website, you'll see:
- **Uptime Status** - Whether your site is up or down
- **Response Time** - How fast your site responds
- **Broken Links** - Any broken links found
- **Incidents** - History of any downtime
        `,
    },
    {
        id: 'uptime-monitoring',
        icon: Globe,
        title: 'Uptime Monitoring',
        content: `
## How Uptime Monitoring Works

SilentPulse checks your website at regular intervals to ensure it's accessible.

### Check Intervals
- **Free Plan**: Every 30 minutes
- **Starter**: Every 5 minutes
- **Pro**: Every 1 minute
- **Agency**: Every 1 minute with multi-region

### What We Check
- HTTP/HTTPS response codes
- SSL certificate validity
- Response time
- Content verification (optional)

### Incident Detection
When your site goes down, we:
1. Immediately mark it as "Down"
2. Create an incident record
3. Send alerts based on your settings
4. Track the duration of downtime

### Uptime Percentage
Your uptime is calculated as:
\`\`\`
Uptime % = (Total checks - Failed checks) / Total checks × 100
\`\`\`
        `,
    },
    {
        id: 'broken-links',
        icon: Link2,
        title: 'Broken Link Detection',
        content: `
## Finding Broken Links

SilentPulse crawls your website to find broken links that hurt your SEO and user experience.

### How It Works
1. We start from your homepage
2. Discover all links on each page
3. Check each link for validity
4. Report any 404s or errors

### Crawl Limits by Plan
- **Free**: 50 pages
- **Starter**: 100 pages
- **Pro**: 500 pages
- **Agency**: 1000 pages

### Types of Links Checked
- Internal links (same domain)
- External links (other domains)
- Images and media
- Scripts and stylesheets

### Fixing Broken Links
1. Go to Dashboard → Broken Links
2. View the source page and broken URL
3. Fix or remove the link on your site
4. Mark as resolved in SilentPulse
        `,
    },
    {
        id: 'alerts',
        icon: Bell,
        title: 'Alerts & Notifications',
        content: `
## Setting Up Alerts

Get notified instantly when something goes wrong.

### Alert Channels
- **Email** - All plans
- **Slack** - Starter and above
- **Discord** - Starter and above
- **SMS** - Pro and above
- **Webhook** - Agency only

### Setting Up Email Alerts
1. Go to Dashboard → Alerts
2. Click "Add Alert"
3. Select "Email" as channel
4. Enter your email address
5. Choose alert types
6. Save

### Setting Up Slack
1. Create a Slack webhook in your workspace
2. Go to Dashboard → Alerts
3. Add new Slack alert
4. Paste your webhook URL
5. Test and save

### Alert Types
- **Site Down** - Immediate notification
- **Site Recovered** - When it comes back up
- **SSL Expiring** - 30, 14, 7 days before
- **Broken Links Found** - After crawl
        `,
    },
    {
        id: 'api',
        icon: Code,
        title: 'API Reference',
        content: `
## API Documentation

Access SilentPulse programmatically with our REST API (Agency plan only).

### Authentication
Include your API key in the header:
\`\`\`
Authorization: Bearer YOUR_API_KEY
\`\`\`

### Endpoints

#### List Websites
\`\`\`
GET /api/v1/websites
\`\`\`

#### Get Website Status
\`\`\`
GET /api/v1/websites/{id}
\`\`\`

#### Trigger Check
\`\`\`
POST /api/v1/websites/{id}/check
\`\`\`

#### Get Broken Links
\`\`\`
GET /api/v1/websites/{id}/broken-links
\`\`\`

### Rate Limits
- 100 requests per minute
- 10,000 requests per day
        `,
    },
    {
        id: 'security',
        icon: Shield,
        title: 'Security & Privacy',
        content: `
## Security Information

Your security is our priority.

### Data Protection
- All data encrypted at rest (AES-256)
- All connections use TLS 1.3
- SOC 2 Type II compliant
- GDPR compliant

### What We Store
- Website URLs you add
- Uptime check results
- Broken link discoveries
- Alert configurations

### What We DON'T Store
- Your website content
- User credentials
- Payment card numbers (handled by payment processor)

### Account Security
- Secure password hashing (bcrypt)
- Session tokens with expiry
- Two-factor authentication (coming soon)

### Data Retention
Data is retained based on your plan:
- Free: 7 days
- Starter: 30 days
- Pro: 90 days
- Agency: 1 year
        `,
    },
]

export default function DocsPage() {
    const [activeSection, setActiveSection] = useState('getting-started')

    const currentSection = sections.find(s => s.id === activeSection)

    return (
        <div className={styles.docs}>
            <div className={styles.container}>
                <div className={styles.sidebar}>
                    <h2 className={styles.sidebarTitle}>Documentation</h2>
                    <nav className={styles.nav}>
                        {sections.map(section => {
                            const Icon = section.icon
                            return (
                                <button
                                    key={section.id}
                                    className={`${styles.navItem} ${activeSection === section.id ? styles.active : ''}`}
                                    onClick={() => setActiveSection(section.id)}
                                >
                                    <Icon size={18} />
                                    <span>{section.title}</span>
                                    <ChevronRight size={16} className={styles.chevron} />
                                </button>
                            )
                        })}
                    </nav>
                </div>

                <article className={styles.content}>
                    {currentSection && (
                        <>
                            <div className={styles.contentHeader}>
                                <currentSection.icon size={32} className={styles.contentIcon} />
                                <h1>{currentSection.title}</h1>
                            </div>
                            <div
                                className={styles.markdown}
                                dangerouslySetInnerHTML={{ __html: formatMarkdown(currentSection.content) }}
                            />
                        </>
                    )}
                </article>
            </div>
        </div>
    )
}

// Simple markdown formatter
function formatMarkdown(content: string): string {
    return content
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
        .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/^\d\. (.*$)/gim, '<li>$1</li>')
        .replace(/^- (.*$)/gim, '<li>$1</li>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/^(.*)$/gim, '<p>$1</p>')
        .replace(/<p><\/p>/g, '')
        .replace(/<p>(<h[23]>)/g, '$1')
        .replace(/(<\/h[23]>)<\/p>/g, '$1')
        .replace(/<p>(<li>)/g, '$1')
        .replace(/(<\/li>)<\/p>/g, '$1')
        .replace(/<p>(<pre>)/g, '$1')
        .replace(/(<\/pre>)<\/p>/g, '$1')
}
