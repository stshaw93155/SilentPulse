'use client'

import { useState, useEffect } from 'react'
import { Copy, Check, Code, AlertTriangle } from 'lucide-react'
import styles from './TrackingSnippet.module.css'

interface TrackingSnippetProps {
    websiteId: string
}

export function TrackingSnippet({ websiteId }: TrackingSnippetProps) {
    const [copied, setCopied] = useState(false)
    const [appUrl, setAppUrl] = useState('https://your-app-domain.com')

    useEffect(() => {
        // Get the current app URL dynamically
        setAppUrl(window.location.origin)
    }, [])

    const isLocalhost = appUrl.includes('localhost')

    // In a real scenario, this would point to a hosted JS file
    // For MVP, we'll provide a small inline script
    const snippetCode = `<script>
  (function() {
    try {
      var d = document, w = window;
      var url = w.location.href;
      var ref = d.referrer;
      
      fetch('${appUrl}/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          websiteId: '${websiteId}',
          url: url,
          referrer: ref
        })
      }).catch(e => console.error('Tracking err:', e));
    } catch(e) {}
  })();
</script>`

    const handleCopy = () => {
        navigator.clipboard.writeText(snippetCode)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div className={styles.container}>
            {isLocalhost && (
                <div className={styles.warningBanner}>
                    <AlertTriangle size={16} />
                    <span>You're on localhost! External websites can't send data here. Use the "Send Test Signal" button above to test, or deploy your app first.</span>
                </div>
            )}
            <div className={styles.header}>
                <div className={styles.title}>
                    <Code size={18} className={styles.icon} />
                    <h3>Installation</h3>
                </div>
                <p className={styles.subtitle}>
                    Add this code to the <code>&lt;head&gt;</code> of your website to start tracking traffic.
                </p>
            </div>

            <div className={styles.snippetBox}>
                <pre className={styles.code}>
                    {snippetCode}
                </pre>
                <button
                    className={styles.copyBtn}
                    onClick={handleCopy}
                    aria-label="Copy snippet"
                >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? 'Copied!' : 'Copy Code'}
                </button>
            </div>
        </div>
    )
}
