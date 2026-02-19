# SilentPulse Technical Blueprint

## 1. System Architecture

SilentPulse follows a **Serverless Architecture** built on Next.js. It leverages scheduled API routes (Cron Jobs) to trigger background tasks, using the database as a persistent state manager for job queues.

```mermaid
graph TD
    User[User] -->|HTTPS| CDN[Next.js Edge / CDN]
    CDN -->|Pages/API| App[Next.js Server]
    
    subgraph Data Layer
        App -->|Queries| DB[(PostgreSQL)]
        App -->|Cache/Rate Limit| Redis[(Redis)]
    end
    
    subgraph Background Tasks
        Cron[Cron Scheduler] -->|Trigger| API_Cron[API Routes /cron/*]
        API_Cron -->|Poll Pending| DB
        API_Cron -->|Execute| Logic[Monitoring Logic]
    end
    
    subgraph External Services
        Logic -->|HTTP Request| TargetSites[Target Websites]
        Logic -->|SMTP| Resend[Resend Email API]
        App -->|Payments| Stripe[Stripe API]
    end
```

## 2. Core Components

### 2.1. Frontend (Next.js App Router)
- **Framework:** Next.js 16 (React 19)
- **Styling:** Tailwind CSS v4
- **State Management:** React Server Components (RSC) & Server Actions
- **Dashboard:** `/src/app/dashboard` - Client-side interactive components for data visualization.

### 2.2. Backend (Serverless API)
- **Authentication:** Custom JWT solution (`src/lib/auth.ts`) using HttpOnly cookies.
- **Database ORM:** Prisma (`src/lib/prisma.ts`) connecting to PostgreSQL.
- **API Routes:** Located in `src/app/api/`.

### 2.3. Monitoring Engine (`src/lib/monitoring.ts`)
- **Uptime Checker:** `checkUptime(url)` - Uses `axios` to send HEAD/GET requests with custom timeouts and User-Agent.
- **Crawler:** `crawlForBrokenLinks(url)` - High-performance recursive crawler using `cheerio` for HTML parsing.
    - **Parallelization:** Processes multiple pages and links concurrently.
    - **Caching:** In-memory URL cache during crawl to avoid duplicate checks.

## 3. Data Model (PostgreSQL)

Key entities from `prisma/schema.prisma`:

- **User**: Accounts with `PlanTier` (FREE, BETA, SOLO, etc.).
- **Website**: The core entity being monitored. Relates to `User`.
- **UptimeCheck**: Log of individual availability checks.
- **Incident**: Periods of downtime (created when `isUp` flips to false).
- **BrokenLink**: Records of 404/500 errors found during crawls.
- **CrawlJob**: Represents a background crawling task. Used for the Database-Queue pattern.
- **AlertCooldown**: Prevents spamming users with repeat notifications.

## 4. Workflows

### 4.1. Uptime Monitoring Flow
1. **Trigger:** `GET /api/cron/uptime` called every minute (by external cron).
2. **Select:** Fetches `Websites` where `isActive=true` and `lastCheck >= checkInterval`.
3. **Execute:** Runs `checkUptime` for each target.
4. **Record:** Saves `UptimeCheck` to DB.
5. **Alert:**
    - If status changes (Up -> Down), create `Incident` and send email (if quota allows).
    - If status changes (Down -> Up), close `Incident` and send recovery email.

### 4.2. Broken Link Crawling Flow (Queue Pattern)
1. **Schedule:** `GET /api/cron/crawl` called every minute.
2. **Poll:** Finds `CrawlJob` records with `status: 'PENDING'`.
3. **Lock:** Updates status to `'RUNNING'`.
4. **Crawl:** Executes `crawlForBrokenLinks`.
5. **Save:** Stores results in `BrokenLink` table.
6. **Notification:** Sends summary email if new broken links are found.
7. **Complete:** Updates job status to `'COMPLETED'`.
8. **Reschedule:** Finds websites due for a scan and creates new `CrawlJob` records.

## 5. Directory Structure
```
src/
├── app/
│   ├── api/            # API Endpoints & Cron handlers
│   ├── dashboard/      # Protected user dashboard routes
│   └── (marketing)/    # Public landing pages
├── components/         # React components (UI)
├── lib/
│   ├── auth.ts         # JWT & Session logic
│   ├── monitoring.ts   # Core uptime & checking logic
│   ├── email.ts        # Email sending (Resend wrapper)
│   ├── prisma.ts       # Database client instance
│   └── pricing.ts      # Plan limits and currency logic
└── middleware.ts       # Route protection logic
```

## 6. Integrations

- **Stripe:** Used for subscription management. Webhooks handled in `src/app/api/webhooks/stripe`.
- **Resend:** Email delivery service for alerts and magic links.
- **Redis:** (Optional/Planned) Referenced in `package.json` for caching/queues but currently implementing DB-based queues.

## 7. Configuration
Required Environment Variables:
- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_SECRET`: For signing session tokens.
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`: Payment processing.
- `RESEND_API_KEY`: Email delivery.
- `NEXT_PUBLIC_APP_URL`: Base URL for links in emails.
