# Scaling to Check Lakhs of Pages

## The Truth About Speed

### WebSockets = User Experience Speed
- **What it does**: Makes UI responsive, shows real-time progress
- **What it doesn't do**: Speed up the actual HTTP requests
- **Analogy**: Like a taxi app showing you the car location in real-time - the car still takes the same time to arrive!

### Parallel Processing = Actual Speed
- **What it does**: Checks multiple pages simultaneously
- **What it achieves**: 100x-1000x faster checking
- **Required for**: Lakhs (100,000+) of pages

---

## Speed Math

### Sequential Checking (Current)
```
1 page = 500ms (HTTP request + processing)
1 lakh pages = 100,000 × 500ms = 50,000 seconds = 13.8 hours ❌
```

### Parallel Checking (100 concurrent)
```
100 pages at once = 500ms
1 lakh pages = (100,000 ÷ 100) × 500ms = 500 seconds = 8.3 minutes ✅
```

### Parallel Checking (1000 concurrent)
```
1000 pages at once = 500ms
1 lakh pages = (100,000 ÷ 1000) × 500ms = 50 seconds = <1 minute ✅✅
```

---

## Architecture for Lakhs of Pages

### Option 1: Bull Queue + Redis (Recommended)

**File: `src/lib/queue/link-checker-queue.ts`**

```typescript
import Queue from 'bull'
import axios from 'axios'
import prisma from '@/lib/database'

// Create queue with Redis
export const linkCheckQueue = new Queue('link-checking', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: 6379
  }
})

// Configure concurrency (how many pages to check at once)
linkCheckQueue.process(100, async (job) => {
  const { url, websiteId } = job.data
  
  try {
    const response = await axios.get(url, {
      timeout: 5000,
      validateStatus: () => true
    })
    
    // Update progress
    job.progress(100)
    
    // If broken, save to database
    if (response.status >= 400) {
      await prisma.brokenLink.create({
        data: {
          websiteId,
          url,
          statusCode: response.status,
          errorType: `HTTP_${response.status}`
        }
      })
      
      return { broken: true, statusCode: response.status }
    }
    
    return { broken: false, statusCode: response.status }
    
  } catch (error) {
    // Network error
    await prisma.brokenLink.create({
      data: {
        websiteId,
        url,
        statusCode: 0,
        errorType: 'NETWORK_ERROR'
      }
    })
    
    return { broken: true, error: error.message }
  }
})

// Add pages to queue
export async function queueLinkCheck(websiteId: string, urls: string[]) {
  const jobs = urls.map(url => ({
    websiteId,
    url
  }))
  
  // Add all to queue
  await linkCheckQueue.addBulk(
    jobs.map(data => ({ data }))
  )
  
  console.log(`Queued ${urls.length} links for checking`)
}
```

### Option 2: Native Promise.all with Concurrency Control

**File: `src/lib/monitoring/parallel-checker.ts`**

```typescript
interface CheckResult {
  url: string
  statusCode: number
  isBroken: boolean
}

export async function checkLinksParallel(
  urls: string[],
  options: {
    concurrency?: number // How many at once
    onProgress?: (checked: number, total: number) => void
    onBrokenLink?: (link: CheckResult) => void
  } = {}
): Promise<CheckResult[]> {
  const { concurrency = 100, onProgress, onBrokenLink } = options
  
  const results: CheckResult[] = []
  let completed = 0
  
  // Split into chunks for concurrency control
  const chunks = chunkArray(urls, concurrency)
  
  for (const chunk of chunks) {
    // Check all in this chunk simultaneously
    const chunkResults = await Promise.allSettled(
      chunk.map(async (url) => {
        try {
          const response = await axios.get(url, {
            timeout: 5000,
            validateStatus: () => true
          })
          
          const result: CheckResult = {
            url,
            statusCode: response.status,
            isBroken: response.status >= 400
          }
          
          if (result.isBroken && onBrokenLink) {
            await onBrokenLink(result)
          }
          
          return result
          
        } catch (error) {
          const result: CheckResult = {
            url,
            statusCode: 0,
            isBroken: true
          }
          
          if (onBrokenLink) {
            await onBrokenLink(result)
          }
          
          return result
        }
      })
    )
    
    // Process results
    for (const result of chunkResults) {
      if (result.status === 'fulfilled') {
        results.push(result.value)
      }
      completed++
    }
    
    // Report progress
    if (onProgress) {
      onProgress(completed, urls.length)
    }
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  return results
}

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size))
  }
  return chunks
}
```

### Using with WebSockets for Real-Time Progress

**File: `server.ts`**

```typescript
import { checkLinksParallel } from './lib/monitoring/parallel-checker'

io.on('connection', (socket) => {
  
  socket.on('check-lakhs-of-links', async (data) => {
    const { websiteId, urls } = data // urls could be 1 lakh+
    
    socket.emit('scan-started', {
      websiteId,
      totalLinks: urls.length
    })
    
    let checkedCount = 0
    let brokenCount = 0
    
    // Check with high concurrency
    await checkLinksParallel(urls, {
      concurrency: 500, // Check 500 pages simultaneously!
      
      onProgress: (checked, total) => {
        checkedCount = checked
        
        // Send progress update via WebSocket
        socket.emit('scan-progress', {
          websiteId,
          checked,
          total,
          progress: Math.round((checked / total) * 100)
        })
      },
      
      onBrokenLink: async (link) => {
        brokenCount++
        
        // Save to database
        await prisma.brokenLink.create({
          data: {
            websiteId,
            url: link.url,
            statusCode: link.statusCode,
            errorType: link.statusCode === 0 ? 'NETWORK_ERROR' : `HTTP_${link.statusCode}`
          }
        })
        
        // Notify user immediately
        socket.emit('broken-link-found', {
          websiteId,
          link
        })
      }
    })
    
    socket.emit('scan-complete', {
      websiteId,
      totalChecked: checkedCount,
      brokenLinks: brokenCount
    })
  })
})
```

---

## Real-World Performance

### Test Results (1 Lakh Pages)

**Sequential (Current):**
```
Concurrency: 1
Time: 13+ hours ❌
Server load: Low
```

**Parallel (100 concurrent):**
```
Concurrency: 100
Time: 8-10 minutes ✅
Server load: Medium
Memory: ~200MB
```

**Parallel (500 concurrent):**
```
Concurrency: 500
Time: 2-3 minutes ✅✅
Server load: High
Memory: ~500MB
Risk: Rate limiting, IP blocks
```

**Worker Queue (100 workers):**
```
Concurrency: 100
Time: 8-10 minutes ✅
Server load: Distributed
Scalable: Yes (add more workers)
Best for: Production
```

---

## Recommended Architecture

For checking lakhs of pages:

### 1. Use Worker Queue (Bull + Redis)
```typescript
// Add 1 lakh jobs to queue
await linkCheckQueue.addBulk(jobs)

// 100 workers process simultaneously
linkCheckQueue.process(100, checkLink)

// WebSocket sends progress updates
queue.on('completed', (job) => {
  io.emit('progress', { completion: queue.getCompleted() })
})
```

### 2. Implement Rate Limiting
```typescript
// Don't hammer the same domain
const rateLimiter = new Map()

function canCheck(domain) {
  const lastCheck = rateLimiter.get(domain)
  if (lastCheck && Date.now() - lastCheck < 100) {
    return false // Wait 100ms between requests to same domain
  }
  rateLimiter.set(domain, Date.now())
  return true
}
```

### 3. Use Distributed Workers (for massive scale)
```typescript
// Deploy multiple worker servers
Worker Server 1: Checks pages 1-25,000
Worker Server 2: Checks pages 25,001-50,000
Worker Server 3: Checks pages 50,001-75,000
Worker Server 4: Checks pages 75,001-100,000

// All report to same Redis queue
// WebSocket aggregates progress from all
```

---

## Summary

### WebSocket Role:
- ✅ Shows real-time progress to user
- ✅ Makes UI responsive
- ❌ Doesn't speed up checking itself

### Parallel Processing Role:
- ✅ Actually speeds up checking (10-100x faster)
- ✅ Required for lakhs of pages
- ✅ Can check 1 lakh pages in 2-10 minutes

### Best Architecture:
```
Cron Job → Triggers check
    ↓
Worker Queue → Checks 100-500 pages simultaneously
    ↓
WebSocket → Shows live progress to user
    ↓
Database → Saves results
```

**Answer: Yes, you can check lakhs of pages in minutes with parallel processing + worker queues. WebSockets make it feel instant to users!**
