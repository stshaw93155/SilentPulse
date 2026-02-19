# SilentPulse SaaS Documentation

## 1. Overview & Purpose
**SilentPulse** is a SaaS (Software as a Service) platform designed to help website owners, freelancers, and agencies monitor the health and performance of their websites. 

**Core Purpose:**
- To automatically detect **broken links** which harm SEO and user experience.
- To monitor website **uptime** and alert users immediately if their site goes down.
- To track **SSL certificate** validity and **response times**.
- To generate professional **reports** for clients (useful for agencies).

## 2. Key Features
SilentPulse provides a comprehensive suite of monitoring tools:

### 🛡️ Monitoring & Health
- **Uptime Monitoring**: Checks website availability every 30 seconds to 5 minutes (depending on plan) from multiple global locations.
- **Broken Link Detection**: Crawls websites recursively to find dead links (404 errors) that need fixing.
- **SSL Monitoring**: Tracks SSL certificate expiration dates and sends renewal warnings.
- **Response Time Tracking**: Monitors page load speeds to identify performance bottlenecks.

### 🔔 Alerts & Notifications
- **Instant Alerts**: Notifications via Email, Slack, or SMS when downtime is detected.
- **Daily Digest**: A summary email of your website's health over the past 24 hours.

### 📊 Reporting & Analytics
- **Dashboard**: A central hub to view live status, uptime graphs, and recent incidents.
- **Beautiful Reports**: Generate PDF reports (Weekly/Monthly) containing uptime stats and incident history.
- **Public Status Pages**: Create shareable status pages to display system health to customers transparently.
- **White-label Reports**: Agencies can generate reports with their own branding.

### 🛠️ Developer Tools
- **API Access**: REST API for integrating monitoring data into custom workflows.

## 3. Navigation & Menus

### Public Website
- **Home**: Landing page with overview, features, and testimonials.
- **Features**: Detailed breakdown of monitoring capabilities.
- **Pricing**: Plan comparison and subscription options.
- **Docs**: Documentation and guides.
- **Blog**: Articles and updates.
- **Login / Signup**: User authentication.

### User Dashboard (Post-Login)
- **Overview**: High-level summary of all monitored assets.
- **Websites**: Main management screen to add, edit, or remove websites for monitoring.
- **Broken Links**: Detailed list of detected broken links with filters.
- **Alerts**: Configure notification channels (Email, Slack, SMS) and alert rules.
- **Settings**: Account management, billing, and API keys.

## 4. Technology Stack
SilentPulse is built using a modern, scalable web stack:

| Category | Technology | Purpose |
|----------|------------|---------|
| **Frontend Framework** | **Next.js 16** (React 19) | Core application framework for SSR and UI. |
| **Language** | **TypeScript** | Type-safe development. |
| **Styling** | **Tailwind CSS v4** | Utility-first CSS framework for styling. |
| **Database** | **PostgreSQL** + **Prisma ORM** | Relational database and data access layer. |
| **Authentication** | **Custom / JWT** | Secure user authentication using `jsonwebtoken` & `bcryptjs`. |
| **Payments** | **Stripe** | Subscription billing and payment processing. |
| **Queues / Jobs** | **Bull** + **Redis** | Background job processing (handling scheduled scans). |
| **Email** | **Resend** | Transactional emails (alerts, reports). |
| **Scraping** | **Cheerio** | Parsing HTML for broken link detection. |
| **Charting** | **Recharts** | Visualizing uptime and response time data. |
| **Icons** | **Lucide React** | Consistent and beautiful icon set. |

## 5. Pricing Plans
SilentPulse offers tiered pricing to suit different needs:

| Plan | Target Audience | Key Limits |
|------|-----------------|------------|
| **Free** | Hobbyists | 1 Site, 5-min checks, No PDF reports. |
| **Beta** | Early Adopters | 5 Sites, 3-min checks, Daily digests. |
| **Solo** | Personal Portfolios | 3 Sites, 3-min checks, 7-day retention. |
| **Freelancer** | Developers | 10 Sites, 1-min checks, PDF Reports. |
| **Agency** | Small Agencies | 30 Sites, 1-min checks, White-label reports. |
| **Pro Agency** | Growing Agencies | 75 Sites, 30-sec checks, Priority support. |
| **Enterprise** | Large Orgs | 150+ Sites, 30-sec checks, SLA Guarantee. |

## 6. Integrations & 3rd Party Libraries
- **Stripe**: For handling recurring subscriptions and invoicing.
- **Resend**: For robust email delivery.
- **Redis (ioredis)**: For caching and managing the job queue.
- **Cheerio**: High-performance HTML parsing for the crawler.
- **Node-cron**: For scheduling periodic tasks (like daily digests).
