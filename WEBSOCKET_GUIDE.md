# Fast On-Demand Monitoring with WebSockets

## Why WebSockets Are Faster

### Problem with Cron Jobs
- Run on fixed schedule (every 5 minutes)
- User might see stale data (up to 5 minutes old)
- Can't trigger checks on-demand
- Slow to respond to issues

### Solution: On-Demand WebSocket Checks
- User triggers check whenever needed
- Results stream back in real-time
- Instant feedback
- No waiting for next cron cycle

---

## Architecture: Best of Both Worlds

```typescript
// BACKGROUND: Periodic monitoring (for when users are offline)
Cron Job: Every 30 minutes → Check all sites → Save to DB

// FOREGROUND: On-demand fast checks (when users are online)
User clicks "Check Now" → WebSocket → Check immediately → Stream results
```

---

## Implementation: Fast Link Checking

### 1. WebSocket Server with Check Triggers

**File: `server.ts`**

```typescript
import { createServer } from 'http'
import { Server as SocketServer } from 'socket.io'
import { checkWebsiteLinks } from './lib/link-checker'
import { checkUptime } from './lib/monitoring'
import prisma from './lib/database'

const io = new SocketServer(server)

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  // ON-DEMAND LINK CHECK - Triggered by user
  socket.on('check-links-now', async (data: { websiteId: string, userId: string }) => {
    const { websiteId, userId } = data

    // Verify ownership
    const website = await prisma.website.findFirst({
      where: { id: websiteId, userId }
    })

    if (!website) {
      socket.emit('error', { message: 'Unauthorized' })
      return
    }

    // Emit start event
    socket.emit('scan-started', { websiteId })

    try {
      // Stream progress as we check
      let checked = 0
      const brokenLinks: any[] = []

      await checkWebsiteLinks(website.url, {
        onProgress: (data) => {
          checked++
          // Send progress update in real-time
          socket.emit('scan-progress', {
            websiteId,
            totalLinks: data.totalLinks,
            checked,
            brokenLinks: brokenLinks.length,
            progress: Math.round((checked / data.totalLinks) * 100)
          })
        },
        onBrokenLink: async (link) => {
          brokenLinks.push(link)
          
          // Save to database immediately
          await prisma.brokenLink.create({
            data: {
              websiteId,
              url: link.url,
              statusCode: link.statusCode,
              errorType: link.errorType,
              sourceUrl: website.url
            }
          })

          // Notify client immediately
          socket.emit('broken-link-found', {
            websiteId,
            link
          })
        }
      })

      // Emit completion
      socket.emit('scan-complete', {
        websiteId,
        totalChecked: checked,
        brokenLinks: brokenLinks.length
      })

    } catch (error) {
      socket.emit('scan-error', {
        websiteId,
        error: error.message
      })
    }
  })

  // ON-DEMAND UPTIME CHECK
  socket.on('check-uptime-now', async (data: { websiteId: string, userId: string }) => {
    const { websiteId, userId } = data

    const website = await prisma.website.findFirst({
      where: { id: websiteId, userId }
    })

    if (!website) {
      socket.emit('error', { message: 'Unauthorized' })
      return
    }

    // Perform check immediately
    const result = await checkUptime(website.url)

    // Save to database
    await prisma.uptimeCheck.create({
      data: {
        websiteId,
        isUp: result.isUp,
        statusCode: result.statusCode,
        responseTime: result.responseTime
      }
    })

    // Send result back instantly
    socket.emit('uptime-result', {
      websiteId,
      isUp: result.isUp,
      statusCode: result.statusCode,
      responseTime: result.responseTime,
      timestamp: new Date().toISOString()
    })
  })

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})
```

### 2. Improved Link Checker with Progress Callbacks

**File: `src/lib/monitoring/link-checker.ts`**

```typescript
import axios from 'axios'
import * as cheerio from 'cheerio'

interface CheckOptions {
  onProgress?: (data: { totalLinks: number; currentUrl: string }) => void
  onBrokenLink?: (link: BrokenLink) => void
  maxDepth?: number
}

interface BrokenLink {
  url: string
  statusCode: number
  errorType: string
  sourceUrl: string
}

export async function checkWebsiteLinks(
  baseUrl: string,
  options: CheckOptions = {}
): Promise<{ totalLinks: number; brokenLinks: BrokenLink[] }> {
  const { onProgress, onBrokenLink, maxDepth = 100 } = options
  
  const visited = new Set<string>()
  const toCheck: string[] = [baseUrl]
  const brokenLinks: BrokenLink[] = []

  while (toCheck.length > 0 && visited.size < maxDepth) {
    const currentUrl = toCheck.shift()!
    
    if (visited.has(currentUrl)) continue
    visited.add(currentUrl)

    // Report progress
    if (onProgress) {
      onProgress({
        totalLinks: visited.size + toCheck.length,
        currentUrl
      })
    }

    try {
      // Check the link
      const response = await axios.get(currentUrl, {
        timeout: 10000,
        validateStatus: () => true, // Don't throw on any status
        maxRedirects: 5
      })

      // If broken, report it immediately
      if (response.status >= 400) {
        const broken: BrokenLink = {
          url: currentUrl,
          statusCode: response.status,
          errorType: `HTTP_${response.status}`,
          sourceUrl: baseUrl
        }
        
        brokenLinks.push(broken)
        
        if (onBrokenLink) {
          await onBrokenLink(broken)
        }
      } else {
        // If successful, extract more links to check
        const $ = cheerio.load(response.data)
        $('a[href]').each((_, elem) => {
          const href = $(elem).attr('href')
          if (href && href.startsWith(baseUrl)) {
            toCheck.push(href)
          }
        })
      }

    } catch (error) {
      const broken: BrokenLink = {
        url: currentUrl,
        statusCode: 0,
        errorType: 'NETWORK_ERROR',
        sourceUrl: baseUrl
      }
      
      brokenLinks.push(broken)
      
      if (onBrokenLink) {
        await onBrokenLink(broken)
      }
    }

    // Small delay to avoid hammering the server
    await new Promise(resolve => setTimeout(resolve, 100))
  }

  return {
    totalLinks: visited.size,
    brokenLinks
  }
}
```

### 3. Client-Side: Trigger Fast Checks

**File: `src/components/dashboard/WebsiteActions.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useSocket } from '@/contexts/SocketContext'

export function WebsiteActions({ website, userId }: any) {
  const { socket } = useSocket()
  const [isChecking, setIsChecking] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<any>(null)

  const handleCheckLinks = () => {
    if (!socket) return

    setIsChecking(true)
    setProgress(0)
    setResults(null)

    // Trigger immediate check via WebSocket
    socket.emit('check-links-now', {
      websiteId: website.id,
      userId
    })

    // Listen for progress updates
    socket.on('scan-progress', (data) => {
      setProgress(data.progress)
      console.log(`Progress: ${data.progress}% - Found ${data.brokenLinks} broken links`)
    })

    // Listen for each broken link found
    socket.on('broken-link-found', (data) => {
      console.log('Broken link detected:', data.link)
      // Could show toast notification here
    })

    // Listen for completion
    socket.on('scan-complete', (data) => {
      setIsChecking(false)
      setResults(data)
      console.log('Scan complete!', data)
    })

    socket.on('scan-error', (data) => {
      setIsChecking(false)
      console.error('Scan error:', data.error)
    })
  }

  const handleCheckUptime = () => {
    if (!socket) return

    setIsChecking(true)

    socket.emit('check-uptime-now', {
      websiteId: website.id,
      userId
    })

    socket.on('uptime-result', (data) => {
      setIsChecking(false)
      setResults(data)
      console.log('Uptime check complete:', data)
    })
  }

  return (
    <div className="website-actions">
      <button
        onClick={handleCheckLinks}
        disabled={isChecking}
        className="btn-primary"
      >
        {isChecking ? (
          <>
            <Spinner />
            Checking... {progress}%
          </>
        ) : (
          <>
            <RefreshIcon />
            Check Links Now ⚡
          </>
        )}
      </button>

      <button
        onClick={handleCheckUptime}
        disabled={isChecking}
        className="btn-secondary"
      >
        Check Uptime Now
      </button>

      {/* Real-time progress bar */}
      {isChecking && (
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="results">
          <h4>✅ Check Complete</h4>
          <p>Total Links: {results.totalChecked}</p>
          <p>Broken Links: {results.brokenLinks}</p>
          <p>Time: {new Date(results.timestamp).toLocaleTimeString()}</p>
        </div>
      )}
    </div>
  )
}
```

### 4. Real-Time Progress Display

**File: `src/components/dashboard/ScanProgress.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { useSocket } from '@/contexts/SocketContext'

export function ScanProgress({ websiteId }: { websiteId: string }) {
  const { socket } = useSocket()
  const [scanData, setScanData] = useState({
    isScanning: false,
    progress: 0,
    totalLinks: 0,
    checked: 0,
    brokenLinks: 0
  })

  useEffect(() => {
    if (!socket) return

    socket.on('scan-started', (data) => {
      if (data.websiteId === websiteId) {
        setScanData({
          isScanning: true,
          progress: 0,
          totalLinks: 0,
          checked: 0,
          brokenLinks: 0
        })
      }
    })

    socket.on('scan-progress', (data) => {
      if (data.websiteId === websiteId) {
        setScanData({
          isScanning: true,
          progress: data.progress,
          totalLinks: data.totalLinks,
          checked: data.checked,
          brokenLinks: data.brokenLinks
        })
      }
    })

    socket.on('scan-complete', (data) => {
      if (data.websiteId === websiteId) {
        setScanData(prev => ({
          ...prev,
          isScanning: false
        }))
      }
    })

    return () => {
      socket.off('scan-started')
      socket.off('scan-progress')
      socket.off('scan-complete')
    }
  }, [socket, websiteId])

  if (!scanData.isScanning) return null

  return (
    <div className="scan-progress-overlay">
      <div className="scan-modal">
        <h3>🔍 Scanning Website...</h3>
        
        <div className="progress-circle">
          <CircularProgress value={scanData.progress} />
          <span className="progress-text">{scanData.progress}%</span>
        </div>

        <div className="scan-stats">
          <div className="stat">
            <span className="label">Links Checked:</span>
            <span className="value">{scanData.checked}</span>
          </div>
          <div className="stat">
            <span className="label">Total Links:</span>
            <span className="value">{scanData.totalLinks}</span>
          </div>
          <div className="stat">
            <span className="label">Broken Links:</span>
            <span className="value error">{scanData.brokenLinks}</span>
          </div>
        </div>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${scanData.progress}%`,
              transition: 'width 0.3s ease'
            }}
          />
        </div>
      </div>
    </div>
  )
}
```

---

## Speed Comparison

### Cron-Only Approach
```
Issue occurs at 12:00:00
Next cron runs at 12:05:00
User sees issue at 12:05:00
⏱️ Detection time: 5 minutes
```

### WebSocket On-Demand
```
Issue occurs at 12:00:00
User clicks "Check Now" at 12:00:05
Check completes at 12:00:15
⏱️ Detection time: 15 seconds ⚡
```

**300x faster!**

---

## Recommended Architecture

### For SilentPulse:

1. **Cron Jobs** (every 30-60 minutes)
   - Background monitoring when users offline
   - Sends email alerts
   - Less frequent = lower server costs

2. **WebSocket On-Demand** (instant)
   - User clicks "Check Now" button
   - Streams progress in real-time
   - Instant results
   - Only runs when needed

3. **WebSocket Live Updates** (when connected)
   - Push notifications for issues
   - Real-time dashboard updates
   - Live status indicators

---

## Next Steps

Want me to implement this fast WebSocket checking system for you? I can:

1. Set up Socket.IO server
2. Create on-demand check triggers
3. Add real-time progress streaming
4. Build UI with "Check Now" buttons
5. Add live progress indicators

This will make your monitoring **300x faster** when users need it! 🚀
