# ⚡ SilentPulse

**Real-time website uptime monitoring and broken link detection for modern websites.**

SilentPulse is a SaaS application that helps website owners monitor uptime, detect broken links, and receive instant alerts when something breaks.

---

## 🚀 Features

- **24/7 Uptime Monitoring** — Continuous checks with instant downtime/recovery alerts
- **Broken Link Detection** — Crawls websites and identifies dead links
- **Email Alerts** — Real-time notifications via email (powered by Resend)
- **Performance Analytics** — Response time tracking with charts (Recharts)
- **Daily Digest Emails** — Summarized daily reports of all monitored sites
- **Multi-Plan Billing** — Stripe-powered subscriptions (Free, Starter, Beta, Solo, Freelancer, Agency, Pro Agency, Enterprise)
- **2FA / OTP Authentication** — Secure login with email OTP and TOTP support
- **Dashboard** — Rich analytics dashboard with website management
- **Public Status Pages** — Share uptime status with your users
- **Blog & Docs** — Built-in content pages

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router, Turbopack) |
| **Language** | TypeScript |
| **Frontend** | React 19, CSS Modules, Tailwind CSS 4 |
| **Database** | PostgreSQL (via Prisma ORM) |
| **Auth** | JWT (jose), bcryptjs, OTP (otpauth, speakeasy) |
| **Payments** | Stripe |
| **Email** | Resend |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **Crawling** | Cheerio, Axios |
| **Queue** | Bull (Redis-backed) |
| **Scheduling** | node-cron |

---

## 📦 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Redis (for job queues)
- Stripe account
- Resend account (for emails)

### Installation

```bash
# Clone the repo
git clone https://github.com/stshaw93155/brokefinder.git
cd brokefinder

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database URL, API keys, etc.

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma db push

# Start development server
npm run dev
```

### Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `RESEND_API_KEY` | Resend API key for emails |
| `NEXT_PUBLIC_APP_URL` | Public app URL |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `JWT_SECRET` | Secret for JWT token signing |

---

## 📜 Scripts

```bash
npm run dev      # Start development server
npm run build    # Generate Prisma client & build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

---

## 📁 Project Structure

```
SilentPulse/
├── prisma/              # Database schema & migrations
├── migrations/          # SQL migration scripts
├── src/
│   ├── app/             # Next.js App Router pages & API routes
│   │   ├── api/         # REST API endpoints
│   │   ├── dashboard/   # Dashboard pages
│   │   ├── login/       # Auth pages
│   │   ├── signup/
│   │   └── ...
│   ├── components/      # React components
│   ├── lib/             # Utilities, services, configs
│   │   ├── prisma.ts    # Database client
│   │   ├── email.ts     # Email sending
│   │   ├── pricing.ts   # Plan features & pricing
│   │   └── ...
│   └── middleware.ts     # Auth middleware
└── public/              # Static assets
```

---

## 💳 Plans

| Plan | Websites | Features |
|---|---|---|
| **Free** | 1 | Basic uptime monitoring |
| **Starter** | 3 | + Broken link detection |
| **Beta** | 5 | Full access (beta period) |
| **Solo** | 10 | Email alerts, analytics |
| **Freelancer** | 25 | Priority support |
| **Agency** | 50 | Team features |
| **Pro Agency** | 100 | White-label options |
| **Enterprise** | Unlimited | Custom SLA, dedicated support |

---

## 🚢 Deployment

Deployed on **Netlify** with automatic builds from the `master` branch.

Build command: `prisma generate && next build`

---

## 📄 License

Private — All rights reserved.

---

Built with ❤️ by [stshaw93155](https://github.com/stshaw93155)
