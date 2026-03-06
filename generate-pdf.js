const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>SilentPulse — Complete Feature Documentation</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Inter',sans-serif;background:#0a0a0f;color:#e2e8f0;line-height:1.7;font-size:14px}
  .page{max-width:900px;margin:0 auto;padding:40px}

  /* Cover */
  .cover{min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;background:linear-gradient(135deg,#0a0a0f 0%,#0f0f1a 50%,#0a0a0f 100%);page-break-after:always;padding:60px 40px}
  .cover-badge{background:rgba(99,102,241,0.15);border:1px solid rgba(99,102,241,0.3);color:#a5b4fc;padding:8px 20px;border-radius:50px;font-size:13px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:32px;display:inline-block}
  .cover-title{font-size:64px;font-weight:900;background:linear-gradient(135deg,#fff 0%,#a5b4fc 50%,#818cf8 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;line-height:1.1;margin-bottom:16px}
  .cover-sub{font-size:22px;color:#94a3b8;margin-bottom:48px;font-weight:400}
  .cover-meta{display:flex;gap:48px;justify-content:center;flex-wrap:wrap}
  .cover-meta-item{text-align:center}
  .cover-meta-num{font-size:36px;font-weight:800;color:#a5b4fc}
  .cover-meta-label{font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin-top:4px}
  .cover-date{margin-top:60px;color:#475569;font-size:13px}
  .cover-divider{width:80px;height:3px;background:linear-gradient(90deg,#6366f1,#818cf8);border-radius:2px;margin:32px auto}

  /* TOC */
  .toc{page-break-after:always;padding:60px 40px}
  .toc h2{font-size:28px;font-weight:700;color:#fff;margin-bottom:32px;padding-bottom:16px;border-bottom:1px solid #1e2940}
  .toc-item{display:flex;align-items:center;padding:10px 0;border-bottom:1px solid #0f172a;color:#94a3b8;font-size:14px}
  .toc-num{width:32px;height:32px;background:rgba(99,102,241,0.15);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#818cf8;margin-right:16px;flex-shrink:0}
  .toc-title{flex:1;color:#cbd5e1;font-weight:500}
  .toc-dots{flex:1;border-bottom:1px dotted #1e293b;margin:0 12px;height:1px;align-self:center}
  .toc-page{font-size:12px;color:#475569}

  /* Sections */
  .section{page-break-before:always;padding:60px 40px}
  .section-header{margin-bottom:40px}
  .section-tag{display:inline-block;background:rgba(99,102,241,0.12);border:1px solid rgba(99,102,241,0.25);color:#818cf8;padding:5px 14px;border-radius:6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:16px}
  .section-title{font-size:36px;font-weight:800;color:#fff;line-height:1.2;margin-bottom:12px}
  .section-desc{font-size:15px;color:#94a3b8;line-height:1.8;max-width:720px}

  /* Feature cards */
  .feature-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:32px}
  .feature-card{background:#0f172a;border:1px solid #1e293b;border-radius:16px;padding:24px;transition:border-color .2s}
  .feature-card:hover{border-color:#334155}
  .feature-icon{width:40px;height:40px;background:rgba(99,102,241,0.12);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:16px}
  .feature-name{font-size:15px;font-weight:700;color:#e2e8f0;margin-bottom:8px}
  .feature-desc{font-size:13px;color:#64748b;line-height:1.7}
  .feature-list{list-style:none;margin-top:12px}
  .feature-list li{font-size:12px;color:#94a3b8;padding:3px 0;display:flex;align-items:flex-start;gap:8px}
  .feature-list li::before{content:"→";color:#6366f1;flex-shrink:0;margin-top:1px}

  /* Full-width feature */
  .feature-full{background:#0f172a;border:1px solid #1e293b;border-radius:16px;padding:28px;margin-top:20px}
  .feature-full .feature-name{font-size:17px;margin-bottom:12px}
  .feature-full .feature-desc{font-size:14px;margin-bottom:16px}
  .feature-row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:16px}
  .feature-sub{background:#0a0f1e;border:1px solid #1e2940;border-radius:10px;padding:16px}
  .feature-sub-name{font-size:12px;font-weight:700;color:#a5b4fc;margin-bottom:6px;text-transform:uppercase;letter-spacing:.5px}
  .feature-sub-desc{font-size:12px;color:#64748b;line-height:1.6}

  /* Pricing table */
  .plan-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:32px}
  .plan-card{background:#0f172a;border:1px solid #1e293b;border-radius:16px;padding:24px;position:relative}
  .plan-card.popular{border-color:#6366f1;background:linear-gradient(135deg,#0f172a,#0f0f2a)}
  .plan-badge{position:absolute;top:-10px;left:50%;transform:translateX(-50%);background:#6366f1;color:#fff;font-size:10px;font-weight:700;padding:4px 12px;border-radius:50px;text-transform:uppercase;letter-spacing:1px;white-space:nowrap}
  .plan-name{font-size:16px;font-weight:800;color:#e2e8f0;margin-bottom:4px}
  .plan-price{font-size:28px;font-weight:900;color:#fff;margin:12px 0 4px}
  .plan-price span{font-size:14px;color:#64748b;font-weight:400}
  .plan-desc{font-size:12px;color:#64748b;margin-bottom:16px;padding-bottom:16px;border-bottom:1px solid #1e293b}
  .plan-features{list-style:none}
  .plan-features li{font-size:12px;color:#94a3b8;padding:5px 0;display:flex;gap:8px;align-items:flex-start}
  .plan-features li::before{content:"✓";color:#22c55e;font-weight:700;flex-shrink:0}
  .plan-notincluded li::before{content:"✗";color:#475569}

  /* Alert channels */
  .channel-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-top:24px}
  .channel-card{background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;text-align:center}
  .channel-icon{font-size:24px;margin-bottom:8px}
  .channel-name{font-size:12px;font-weight:600;color:#cbd5e1}
  .channel-desc{font-size:11px;color:#475569;margin-top:4px}

  /* Stats row */
  .stats-row{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin:32px 0}
  .stat-card{background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:20px;text-align:center}
  .stat-num{font-size:32px;font-weight:900;color:#a5b4fc;line-height:1}
  .stat-label{font-size:12px;color:#64748b;margin-top:6px;text-transform:uppercase;letter-spacing:.5px}

  /* Security table */
  table{width:100%;border-collapse:collapse;margin-top:24px}
  th{background:#0f172a;color:#94a3b8;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:1px;padding:12px 16px;text-align:left;border-bottom:1px solid #1e293b}
  td{padding:12px 16px;font-size:13px;color:#cbd5e1;border-bottom:1px solid #0f172a}
  tr:nth-child(even) td{background:#080d1a}
  .badge-green{background:rgba(34,197,94,0.12);color:#22c55e;padding:3px 10px;border-radius:50px;font-size:11px;font-weight:600}
  .badge-blue{background:rgba(99,102,241,0.12);color:#818cf8;padding:3px 10px;border-radius:50px;font-size:11px;font-weight:600}
  .badge-orange{background:rgba(249,115,22,0.12);color:#fb923c;padding:3px 10px;border-radius:50px;font-size:11px;font-weight:600}

  /* Section divider */
  .divider{height:1px;background:linear-gradient(90deg,transparent,#1e293b,transparent);margin:32px 0}

  /* Info box */
  .info-box{background:rgba(99,102,241,0.06);border:1px solid rgba(99,102,241,0.2);border-radius:12px;padding:20px 24px;margin:24px 0}
  .info-box h4{color:#a5b4fc;font-size:14px;font-weight:700;margin-bottom:8px}
  .info-box p{color:#94a3b8;font-size:13px;line-height:1.8}

  /* Footer */
  .footer{text-align:center;padding:40px;color:#334155;font-size:12px;border-top:1px solid #1e293b;margin-top:60px}
</style>
</head>
<body>

<!-- COVER PAGE -->
<div class="cover">
  <div class="cover-badge">Product Documentation</div>
  <h1 class="cover-title">SilentPulse</h1>
  <p class="cover-sub">Complete Feature Documentation &amp; Product Guide</p>
  <div class="cover-divider"></div>
  <div class="cover-meta">
    <div class="cover-meta-item"><div class="cover-meta-num">20+</div><div class="cover-meta-label">Core Features</div></div>
    <div class="cover-meta-item"><div class="cover-meta-num">10</div><div class="cover-meta-label">Alert Channels</div></div>
    <div class="cover-meta-item"><div class="cover-meta-num">6</div><div class="cover-meta-label">Pricing Plans</div></div>
    <div class="cover-meta-item"><div class="cover-meta-num">4</div><div class="cover-meta-label">Currencies</div></div>
  </div>
  <div class="cover-date">Version 1.0 &nbsp;|&nbsp; March 2026 &nbsp;|&nbsp; Confidential</div>
</div>

<!-- TABLE OF CONTENTS -->
<div class="toc page">
  <h2>Table of Contents</h2>
  ${[
        "Platform Overview", "Website Uptime Monitoring", "Broken Link Detection", "SSL Certificate Monitoring",
        "DNS Health Monitoring", "CDN & Regional Health", "Security Headers Audit", "Performance & APDEX Monitoring",
        "Alert & Notification System", "PDF Reports", "Revenue Loss Dashboard", "Analytics & Data Retention",
        "Authentication & Security", "Pricing Plans & Tiers", "Admin & Founder Portal", "Automation & Cron Jobs"
    ].map((t, i) => `
  <div class="toc-item">
    <div class="toc-num">${String(i + 1).padStart(2, '0')}</div>
    <span class="toc-title">${t}</span>
    <div class="toc-dots"></div>
    <span class="toc-page">${i + 3}</span>
  </div>`).join('')}
</div>

<!-- SECTION 1: OVERVIEW -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 01</div>
    <h1 class="section-title">Platform Overview</h1>
    <p class="section-desc">SilentPulse is an all-in-one website health monitoring platform built for developers, freelancers, and agencies. It continuously monitors uptime, broken links, SSL certificates, DNS health, CDN performance, and security headers — sending instant alerts through your preferred channels.</p>
  </div>
  <div class="stats-row">
    <div class="stat-card"><div class="stat-num">30s</div><div class="stat-label">Min Check Interval</div></div>
    <div class="stat-card"><div class="stat-num">250</div><div class="stat-label">Pages Per Crawl</div></div>
    <div class="stat-card"><div class="stat-num">150</div><div class="stat-label">Max Websites</div></div>
    <div class="stat-card"><div class="stat-num">365d</div><div class="stat-label">Max Data Retention</div></div>
  </div>
  <div class="info-box">
    <h4>🏗️ Technology Stack</h4>
    <p><strong>Frontend:</strong> Next.js 14, React, TypeScript, Framer Motion<br>
    <strong>Backend:</strong> Next.js API Routes (Edge-compatible), TypeScript<br>
    <strong>Database:</strong> PostgreSQL via Prisma ORM (hosted on Neon)<br>
    <strong>Email:</strong> Resend API with HTML templates<br>
    <strong>Payments:</strong> Stripe (Checkout + Webhooks)<br>
    <strong>Monitoring:</strong> Axios-based HTTP crawler with 2-pass link verification</p>
  </div>
  <div class="feature-grid" style="margin-top:32px">
    <div class="feature-card"><div class="feature-icon">📡</div><div class="feature-name">Real-Time Uptime Monitoring</div><div class="feature-desc">Continuous HTTP checks to detect downtime in seconds, with incident tracking and recovery detection.</div></div>
    <div class="feature-card"><div class="feature-icon">🔗</div><div class="feature-name">Broken Link Detection</div><div class="feature-desc">Deep crawl of every page on your site with 2-pass verification to eliminate false positives.</div></div>
    <div class="feature-card"><div class="feature-icon">🔒</div><div class="feature-name">SSL Certificate Monitoring</div><div class="feature-desc">Tracks certificate validity, expiry date, issuer, and sends advance renewal warnings.</div></div>
    <div class="feature-card"><div class="feature-icon">🌐</div><div class="feature-name">DNS Health Checks</div><div class="feature-desc">Monitors DNS records for mismatches, propagation issues, and configuration errors.</div></div>
    <div class="feature-card"><div class="feature-icon">📊</div><div class="feature-name">Revenue Loss Calculator</div><div class="feature-desc">Estimates revenue impact of broken links based on your site profile (ecommerce, SaaS, blog).</div></div>
    <div class="feature-card"><div class="feature-icon">📄</div><div class="feature-name">PDF Reports</div><div class="feature-desc">Professional client-ready PDF reports summarizing all health metrics for any website.</div></div>
  </div>
</div>

<!-- SECTION 2: UPTIME MONITORING -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 02</div>
    <h1 class="section-title">Website Uptime Monitoring</h1>
    <p class="section-desc">SilentPulse continuously checks your website at configurable intervals — as frequently as every 30 seconds on higher plans. Every check records the HTTP status code, response time, and whether the site is up or down.</p>
  </div>
  <div class="feature-full">
    <div class="feature-name">⚡ How Uptime Monitoring Works</div>
    <div class="feature-desc">Each uptime check sends an HTTP GET request to your website's URL and records the result. A site is considered "up" if it responds with HTTP 2xx or 3xx within the timeout window. Any other outcome triggers a downtime incident.</div>
    <div class="feature-row">
      <div class="feature-sub"><div class="feature-sub-name">Incident Detection</div><div class="feature-sub-desc">New incidents are created when a previously UP site goes DOWN. The incident records start time and type (DOWNTIME).</div></div>
      <div class="feature-sub"><div class="feature-sub-name">Recovery Detection</div><div class="feature-sub-desc">When a site comes back online, the active incident is automatically resolved and duration is calculated.</div></div>
      <div class="feature-sub"><div class="feature-sub-name">Response Time Tracking</div><div class="feature-sub-desc">Every check records response time in milliseconds. 24-hour averages are displayed in the dashboard.</div></div>
    </div>
  </div>
  <div class="feature-grid">
    <div class="feature-card"><div class="feature-icon">📈</div><div class="feature-name">Uptime Percentage</div><div class="feature-desc">Calculates rolling uptime percentage over 24 hours and historical periods. Displayed as a percentage with colour-coded health indicators.</div><ul class="feature-list"><li>24-hour uptime percentage</li><li>Colour-coded status (green/amber/red)</li><li>Visual uptime history bar chart</li></ul></div>
    <div class="feature-card"><div class="feature-icon">⏱️</div><div class="feature-name">Response Time Grades</div><div class="feature-desc">Every response time is graded for quick visual assessment of site performance.</div><ul class="feature-list"><li>Excellent: under 300ms</li><li>Good: 300ms – 800ms</li><li>Acceptable: 800ms – 2000ms</li><li>Slow: over 2000ms</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🔔</div><div class="feature-name">Downtime Alerts</div><div class="feature-desc">When a site goes down, alerts are dispatched instantly across all configured notification channels.</div><ul class="feature-list"><li>Instant downtime notification</li><li>Recovery notification when back online</li><li>Alert includes error message and status code</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🕐</div><div class="feature-name">Check Intervals</div><div class="feature-desc">Configurable check frequencies based on your subscription plan.</div><ul class="feature-list"><li>Free/Starter: every 5 minutes</li><li>Freelancer/Agency: every 1 minute</li><li>Pro Agency/Enterprise: every 30 seconds</li></ul></div>
  </div>
</div>

<!-- SECTION 3: BROKEN LINKS -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 03</div>
    <h1 class="section-title">Broken Link Detection</h1>
    <p class="section-desc">The browser-grade link crawler visits every page on your website, extracts all links (internal and external), and checks each one using a 2-pass verification system to eliminate false positives from bot-blocking sites.</p>
  </div>
  <div class="feature-full">
    <div class="feature-name">🔍 2-Pass Link Verification System</div>
    <div class="feature-desc">Standard crawlers have high false positive rates. SilentPulse uses a unique 2-pass system that confirms breakage before reporting it.</div>
    <div class="feature-row">
      <div class="feature-sub"><div class="feature-sub-name">Pass 1 — Standard Check</div><div class="feature-sub-desc">Standard GET with browser User-Agent. 2xx/3xx = working. 404/410 = definitively broken. 401/403/5xx = ambiguous, triggers Pass 2.</div></div>
      <div class="feature-sub"><div class="feature-sub-name">Pass 2 — Full Browser Headers</div><div class="feature-sub-desc">Rotates User-Agent, adds full browser headers, waits 2 seconds. If still failing, confirms broken. 401/403 both passes = REQUIRES_AUTH (not broken).</div></div>
      <div class="feature-sub"><div class="feature-sub-name">Soft-404 Detection</div><div class="feature-sub-desc">Pages that return 200 but show "page not found" text in body are detected using 9 regex patterns and marked as broken.</div></div>
    </div>
  </div>
  <div class="feature-grid">
    <div class="feature-card"><div class="feature-icon">🗺️</div><div class="feature-name">Full Site Crawl</div><div class="feature-desc">Crawls from the base URL outward, following same-domain links up to the plan's page limit.</div><ul class="feature-list"><li>Starter: 25 pages per crawl</li><li>Freelancer: 50 pages per crawl</li><li>Agency: 100 pages per crawl</li><li>Enterprise: 250 pages per crawl</li></ul></div>
    <div class="feature-card"><div class="feature-icon">📋</div><div class="feature-name">Error Classification</div><div class="feature-desc">Every broken link is classified by error type for easy triage.</div><ul class="feature-list"><li>NOT_FOUND (404), GONE (410)</li><li>DNS_ERROR, TIMEOUT, SSL_ERROR</li><li>CONN_REFUSED, CONN_RESET</li><li>SOFT_404, RATE_LIMITED</li><li>REQUIRES_AUTH, SERVER_ERROR</li></ul></div>
    <div class="feature-card"><div class="feature-icon">💰</div><div class="feature-name">Revenue Loss Estimate</div><div class="feature-desc">Broken links are mapped to estimated revenue impact based on your site's profile (ecommerce, SaaS, blog, portfolio).</div><ul class="feature-list"><li>Per-minute loss calculation</li><li>Total estimated loss display</li><li>Priority scoring by business impact</li></ul></div>
    <div class="feature-card"><div class="feature-icon">📅</div><div class="feature-name">Crawl Schedules</div><div class="feature-desc">Automatic re-crawls run on a schedule based on your plan. Manual scans can be triggered on demand.</div><ul class="feature-list"><li>Starter/Freelancer: Weekly auto-crawl</li><li>Agency: Weekly auto-crawl</li><li>Pro Agency: Bi-weekly auto-crawl</li><li>Enterprise: Monthly deep scan</li></ul></div>
  </div>
</div>

<!-- SECTION 4: SSL -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 04</div>
    <h1 class="section-title">SSL Certificate Monitoring</h1>
    <p class="section-desc">SSL monitoring checks your certificate's validity, expiry date, issuer, and configuration. Advance warnings are sent before certificates expire, preventing costly downtime from an expired cert.</p>
  </div>
  <div class="feature-grid">
    <div class="feature-card"><div class="feature-icon">🛡️</div><div class="feature-name">Certificate Validity</div><div class="feature-desc">Checks if the SSL certificate is valid, properly chained, and covers the correct domain name.</div><ul class="feature-list"><li>Valid/invalid status</li><li>Wildcard certificate support</li><li>Chain validation</li></ul></div>
    <div class="feature-card"><div class="feature-icon">📅</div><div class="feature-name">Expiry Countdown</div><div class="feature-desc">Tracks days remaining until certificate expiry and sends staged warnings.</div><ul class="feature-list"><li>30-day advance warning</li><li>14-day urgent warning</li><li>Expired certificate alert</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🏢</div><div class="feature-name">Issuer Information</div><div class="feature-desc">Records the Certificate Authority (CA) that issued the certificate for audit purposes.</div><ul class="feature-list"><li>CA name display</li><li>Certificate grade (A/B/C)</li></ul></div>
    <div class="feature-card"><div class="feature-icon">📊</div><div class="feature-name">SSL Dashboard Widget</div><div class="feature-desc">Dedicated SSL status panel in the Website Details page showing full certificate metadata.</div><ul class="feature-list"><li>Visual expiry countdown</li><li>Color-coded status badges</li><li>Historical SSL check logs</li></ul></div>
  </div>
</div>

<!-- SECTION 5: DNS + CDN -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 05 &amp; 06</div>
    <h1 class="section-title">DNS Health &amp; CDN / Regional Monitoring</h1>
    <p class="section-desc">SilentPulse checks your DNS configuration for mismatches and propagation issues, while simultaneously verifying your site's availability from multiple geographic regions to detect CDN or routing failures.</p>
  </div>
  <div class="feature-grid">
    <div class="feature-card"><div class="feature-icon">🌐</div><div class="feature-name">DNS Record Checking</div><div class="feature-desc">Verifies A, AAAA, CNAME, MX, and NS records resolve correctly and consistently.</div><ul class="feature-list"><li>Mismatch detection</li><li>Propagation issue alerts</li><li>Historical DNS change log</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🗺️</div><div class="feature-name">Regional Health Checks</div><div class="feature-desc">Tests your site's availability from multiple global regions simultaneously.</div><ul class="feature-list"><li>US East, US West</li><li>Europe (Frankfurt, London)</li><li>Asia Pacific (Singapore, Tokyo)</li><li>India (Mumbai)</li></ul></div>
    <div class="feature-card"><div class="feature-icon">⚡</div><div class="feature-name">CDN Performance</div><div class="feature-desc">Measures response times per region to detect CDN misconfigurations or edge node failures.</div><ul class="feature-list"><li>Per-region response time</li><li>Up/down status per region</li><li>CDN provider detection</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🔄</div><div class="feature-name">Redirect Chain Analysis</div><div class="feature-desc">Tracks the full redirect chain for any URL, flagging redirect loops or excessive hops.</div><ul class="feature-list"><li>Full chain visualization</li><li>Loop detection</li><li>Hop count warnings (5+ hops)</li></ul></div>
  </div>
</div>

<!-- SECTION 7: SECURITY HEADERS -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 07</div>
    <h1 class="section-title">Security Headers Audit</h1>
    <p class="section-desc">Automatically audits your website's HTTP security headers and generates a security score out of 100. Identifies missing headers that leave your site vulnerable to XSS, clickjacking, and MIME sniffing attacks.</p>
  </div>
  <table>
    <thead><tr><th>Security Header</th><th>What It Protects Against</th><th>Score Weight</th></tr></thead>
    <tbody>
      <tr><td>Strict-Transport-Security (HSTS)</td><td>Forces HTTPS, prevents SSL stripping attacks</td><td><span class="badge-green">High</span></td></tr>
      <tr><td>X-Frame-Options</td><td>Prevents clickjacking (embedding in iframes)</td><td><span class="badge-green">High</span></td></tr>
      <tr><td>Content-Security-Policy (CSP)</td><td>Restricts resource loading, prevents XSS</td><td><span class="badge-green">High</span></td></tr>
      <tr><td>X-Content-Type-Options</td><td>Prevents MIME type sniffing attacks</td><td><span class="badge-blue">Medium</span></td></tr>
      <tr><td>Referrer-Policy</td><td>Controls referrer data sent to third parties</td><td><span class="badge-blue">Medium</span></td></tr>
      <tr><td>Permissions-Policy</td><td>Disables camera, mic, geolocation access</td><td><span class="badge-blue">Medium</span></td></tr>
      <tr><td>X-XSS-Protection</td><td>Legacy browser XSS filter (belt-and-suspenders)</td><td><span class="badge-orange">Low</span></td></tr>
    </tbody>
  </table>
  <div class="info-box" style="margin-top:32px">
    <h4>📊 Security Score Calculation</h4>
    <p>Score = (headers present ÷ total headers) × 100. A score of 60+ is considered "passing." The dashboard widget shows which headers are missing with actionable fix suggestions for each.</p>
  </div>
</div>

<!-- SECTION 8: APDEX -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 08</div>
    <h1 class="section-title">Performance &amp; APDEX Monitoring</h1>
    <p class="section-desc">The Application Performance Index (APDEX) is an industry-standard metric (0.0 – 1.0) that measures user satisfaction with response times. SilentPulse calculates APDEX from your uptime check history and recommends optimization actions.</p>
  </div>
  <div class="feature-grid">
    <div class="feature-card"><div class="feature-icon">📊</div><div class="feature-name">APDEX Score</div><div class="feature-desc">Calculates APDEX from recent response time data using the standard T=500ms threshold.</div><ul class="feature-list"><li>Excellent: 0.94 – 1.0</li><li>Good: 0.85 – 0.93</li><li>Fair: 0.70 – 0.84</li><li>Poor: 0.50 – 0.69</li><li>Unacceptable: below 0.50</li></ul></div>
    <div class="feature-card"><div class="feature-icon">⚡</div><div class="feature-name">Advanced Web Checks</div><div class="feature-desc">Deep technical checks beyond simple HTTP status validation.</div><ul class="feature-list"><li>TTFB (Time to First Byte)</li><li>Compression detection (gzip/brotli)</li><li>HTTP/2 vs HTTP/1.1 detection</li><li>Cache header analysis</li><li>Page size and asset count</li></ul></div>
    <div class="feature-card"><div class="feature-icon">📈</div><div class="feature-name">Historical Trends</div><div class="feature-desc">Track performance changes over time with historical data retention.</div><ul class="feature-list"><li>Response time trends over 24h, 7d, 30d</li><li>Uptime percentage over time</li><li>Incident frequency analysis</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🔧</div><div class="feature-name">Recommendations Engine</div><div class="feature-desc">Actionable recommendations generated based on check results.</div><ul class="feature-list"><li>Enable HTTP/2 if on HTTP/1.1</li><li>Add gzip/brotli compression</li><li>Reduce page size warnings</li><li>Cache header optimization tips</li></ul></div>
  </div>
</div>

<!-- SECTION 9: ALERTS -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 09</div>
    <h1 class="section-title">Alert &amp; Notification System</h1>
    <p class="section-desc">SilentPulse's multi-channel alert system dispatches notifications through 10 different channels when monitoring events occur. Alerts support quiet hours, per-website targeting, and alert type filtering.</p>
  </div>
  <div class="channel-grid">
    <div class="channel-card"><div class="channel-icon">📧</div><div class="channel-name">Email</div><div class="channel-desc">HTML formatted via Resend</div></div>
    <div class="channel-card"><div class="channel-icon">💬</div><div class="channel-name">Slack</div><div class="channel-desc">Webhook integration</div></div>
    <div class="channel-card"><div class="channel-icon">🎮</div><div class="channel-name">Discord</div><div class="channel-desc">Server + DM alerts</div></div>
    <div class="channel-card"><div class="channel-icon">✈️</div><div class="channel-name">Telegram</div><div class="channel-desc">Bot + Group support</div></div>
    <div class="channel-card"><div class="channel-icon">🔗</div><div class="channel-name">Webhook</div><div class="channel-desc">Custom HTTP endpoint</div></div>
    <div class="channel-card"><div class="channel-icon">📱</div><div class="channel-name">SMS</div><div class="channel-desc">Text message alerts</div></div>
    <div class="channel-card"><div class="channel-icon">💚</div><div class="channel-name">WhatsApp</div><div class="channel-desc">Via SMS gateway</div></div>
    <div class="channel-card"><div class="channel-icon">🚨</div><div class="channel-name">PagerDuty</div><div class="channel-desc">On-call escalation</div></div>
    <div class="channel-card"><div class="channel-icon">🏥</div><div class="channel-name">OpsGenie</div><div class="channel-desc">Incident management</div></div>
    <div class="channel-card"><div class="channel-icon">🔔</div><div class="channel-name">Push</div><div class="channel-desc">Browser push notifications</div></div>
  </div>
  <div class="feature-grid" style="margin-top:24px">
    <div class="feature-card"><div class="feature-icon">🌙</div><div class="feature-name">Quiet Hours</div><div class="feature-desc">Configure time windows (e.g. 10 PM – 8 AM) during which non-critical alerts are suppressed. Supports overnight ranges spanning midnight.</div></div>
    <div class="feature-card"><div class="feature-icon">🎯</div><div class="feature-name">Alert Types</div><div class="feature-desc">Each alert config subscribes to specific event types only.</div><ul class="feature-list"><li>Downtime alerts</li><li>Recovery alerts</li><li>Slow response warnings</li><li>Broken link reports</li><li>Weekly digest summary</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🌐</div><div class="feature-name">Website Targeting</div><div class="feature-desc">Configure alerts globally (all websites) or per specific website. Mix and match for maximum control over notification noise.</div></div>
    <div class="feature-card"><div class="feature-icon">📊</div><div class="feature-name">Rich Telegram Reports</div><div class="feature-desc">Full analytics reports via Telegram including uptime %, response time, broken links, SSL status, CDN regional health, and action items — all in one message.</div></div>
  </div>
</div>

<!-- SECTION 10: REPORTS -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 10</div>
    <h1 class="section-title">PDF Reports</h1>
    <p class="section-desc">Generate professional client-ready PDF reports for any monitored website. Reports summarise all monitoring data into a clean, branded document suitable for sharing with clients or stakeholders.</p>
  </div>
  <div class="feature-grid">
    <div class="feature-card"><div class="feature-icon">📄</div><div class="feature-name">What's Included</div><div class="feature-desc">Each PDF report contains a full health summary with actionable recommendations.</div><ul class="feature-list"><li>Executive summary</li><li>Uptime percentage &amp; response times</li><li>SSL certificate status &amp; expiry</li><li>Total &amp; broken link counts</li><li>DNS health status</li><li>Security header audit results</li><li>Recommendations &amp; next steps</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🏷️</div><div class="feature-name">White-Label Reports</div><div class="feature-desc">Agency and higher plans can generate white-label reports with custom branding to share with their own clients.</div><ul class="feature-list"><li>Remove SilentPulse branding</li><li>Available on Agency+ plans</li><li>Professional presentation format</li></ul></div>
    <div class="feature-card"><div class="feature-icon">⚙️</div><div class="feature-name">On-Demand Generation</div><div class="feature-desc">Reports are generated on demand from the Website Details page. No scheduling required — generate whenever you need a snapshot.</div></div>
    <div class="feature-card"><div class="feature-icon">📅</div><div class="feature-name">Plan Availability</div><div class="feature-desc">PDF reports are a paid feature available from the Freelancer plan upwards.</div><ul class="feature-list"><li>Free / Starter: Not available</li><li>Freelancer+: Full PDF reports</li><li>Agency+: White-label PDFs</li></ul></div>
  </div>
</div>

<!-- SECTION 11: REVENUE LOSS -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 11</div>
    <h1 class="section-title">Revenue Loss Dashboard</h1>
    <p class="section-desc">The Revenue Loss Calculator is a unique SilentPulse feature that estimates the business impact of broken links based on your website's profile. It shows estimated revenue loss per minute and cumulative totals, helping prioritise fix efforts.</p>
  </div>
  <div class="feature-grid">
    <div class="feature-card"><div class="feature-icon">🛒</div><div class="feature-name">E-Commerce Profile</div><div class="feature-desc">Calculates loss based on e-commerce conversion rates and average order values for broken product/cart/checkout links.</div><ul class="feature-list"><li>High weight on cart/checkout links</li><li>Product page break impact</li><li>Category page penalties</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🏢</div><div class="feature-name">SaaS / Business Profile</div><div class="feature-desc">Estimates pipeline loss from broken CTAs, landing pages, and sign-up flows.</div><ul class="feature-list"><li>CTA link priority</li><li>Demo/trial page impacts</li><li>Pricing page breaks</li></ul></div>
    <div class="feature-card"><div class="feature-icon">📝</div><div class="feature-name">Blog / Content Profile</div><div class="feature-desc">Estimates ad revenue and affiliate loss from broken article links and outbound affiliate URLs.</div><ul class="feature-list"><li>Affiliate link tracking</li><li>Internal link penalties</li><li>SEO impact estimates</li></ul></div>
    <div class="feature-card"><div class="feature-icon">📊</div><div class="feature-name">Revenue Dashboard Panel</div><div class="feature-desc">A dedicated card on the broken links dashboard showing estimated impact in real time.</div><ul class="feature-list"><li>Loss per minute display</li><li>Total cumulative loss</li><li>Highest-impact links flagged</li></ul></div>
  </div>
</div>

<!-- SECTION 12: AUTH -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 12</div>
    <h1 class="section-title">Authentication &amp; Account Security</h1>
    <p class="section-desc">SilentPulse uses industry-best security practices for authentication. All passwords are hashed with bcrypt, sessions use short-lived JWTs, and brute-force attacks are rate-limited at both the IP and account level.</p>
  </div>
  <table>
    <thead><tr><th>Security Feature</th><th>Implementation</th><th>Standard</th></tr></thead>
    <tbody>
      <tr><td>Password Hashing</td><td>bcrypt with cost factor 12</td><td><span class="badge-green">Industry Best</span></td></tr>
      <tr><td>Session Tokens</td><td>HS256 JWT, 15-minute expiry, rolling sessions</td><td><span class="badge-green">Industry Best</span></td></tr>
      <tr><td>Cookie Security</td><td>httpOnly, Secure, SameSite=Strict</td><td><span class="badge-green">Industry Best</span></td></tr>
      <tr><td>Brute-Force Protection</td><td>5 attempts/IP/15min, 10 attempts → account lock</td><td><span class="badge-green">Industry Best</span></td></tr>
      <tr><td>Timing Attack Prevention</td><td>Always runs bcrypt, minimum 200ms response</td><td><span class="badge-green">Industry Best</span></td></tr>
      <tr><td>Two-Factor Authentication (2FA)</td><td>Email OTP on login when 2FA is enabled</td><td><span class="badge-blue">Supported</span></td></tr>
      <tr><td>Email Verification</td><td>Verification link sent on signup (24-hour expiry)</td><td><span class="badge-blue">Supported</span></td></tr>
      <tr><td>Security Headers</td><td>HSTS, CSP, X-Frame-Options, X-Content-Type-Options</td><td><span class="badge-green">Industry Best</span></td></tr>
      <tr><td>SSRF Protection</td><td>All user-submitted URLs checked against private IP ranges</td><td><span class="badge-green">Industry Best</span></td></tr>
      <tr><td>Rate Limiting</td><td>Per-user and per-IP rate limits on all API endpoints</td><td><span class="badge-green">Industry Best</span></td></tr>
    </tbody>
  </table>
</div>

<!-- SECTION 13: PRICING -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 13</div>
    <h1 class="section-title">Pricing Plans &amp; Tiers</h1>
    <p class="section-desc">SilentPulse offers 6 transparent pricing tiers — from a free forever plan to enterprise-grade monitoring. Prices are shown in INR, USD, EUR, and GBP, auto-detected from your timezone. Monthly and yearly billing available (save 17% yearly).</p>
  </div>
  <div class="plan-grid">
    <div class="plan-card">
      <div class="plan-name">Free</div>
      <div class="plan-price">₹0 <span>/month</span></div>
      <div class="plan-desc">Get started for free</div>
      <ul class="plan-features">
        <li>1 website</li>
        <li>Uptime checks every 5 min</li>
        <li>Dashboard monitoring</li>
      </ul>
    </div>
    <div class="plan-card">
      <div class="plan-name">Starter</div>
      <div class="plan-price">₹399 <span>/month</span></div>
      <div class="plan-desc">For personal projects</div>
      <ul class="plan-features">
        <li>3 websites</li>
        <li>Checks every 5 min</li>
        <li>25 pages per crawl</li>
        <li>1 manual scan/month</li>
        <li>Email alerts</li>
        <li>14 days data retention</li>
      </ul>
    </div>
    <div class="plan-card popular">
      <div class="plan-badge">Most Popular</div>
      <div class="plan-name">Freelancer</div>
      <div class="plan-price">₹799 <span>/month</span></div>
      <div class="plan-desc">For freelancers &amp; devs</div>
      <ul class="plan-features">
        <li>10 websites</li>
        <li>Checks every 1 min</li>
        <li>50 pages per crawl</li>
        <li>2 manual scans/day</li>
        <li>Real-time email alerts</li>
        <li>PDF reports</li>
        <li>30 days data retention</li>
      </ul>
    </div>
    <div class="plan-card">
      <div class="plan-name">Agency</div>
      <div class="plan-price">₹1,999 <span>/month</span></div>
      <div class="plan-desc">For small agencies</div>
      <ul class="plan-features">
        <li>30 websites</li>
        <li>Checks every 1 min</li>
        <li>100 pages per crawl</li>
        <li>2 manual scans/hour</li>
        <li>Advanced alerts</li>
        <li>White-label reports</li>
        <li>90 days data retention</li>
      </ul>
    </div>
    <div class="plan-card">
      <div class="plan-name">Pro Agency</div>
      <div class="plan-price">₹3,999 <span>/month</span></div>
      <div class="plan-desc">For growing agencies</div>
      <ul class="plan-features">
        <li>75 websites</li>
        <li>Checks every 30 sec</li>
        <li>150 pages per crawl</li>
        <li>Unlimited manual scans</li>
        <li>Priority support</li>
        <li>White-label reports</li>
        <li>180 days data retention</li>
      </ul>
    </div>
    <div class="plan-card">
      <div class="plan-name">Enterprise</div>
      <div class="plan-price">₹6,999 <span>/month</span></div>
      <div class="plan-desc">For large organizations</div>
      <ul class="plan-features">
        <li>150 websites</li>
        <li>Checks every 30 sec</li>
        <li>250 pages per crawl</li>
        <li>Unlimited manual scans</li>
        <li>SLA Guarantee</li>
        <li>Dedicated support</li>
        <li>1 year data retention</li>
      </ul>
    </div>
  </div>
  <div class="info-box" style="margin-top:32px">
    <h4>💳 Payment &amp; Billing</h4>
    <p>Payments are processed securely via Stripe. Stripe webhook idempotency ensures no double charges on retry. Coupons and promotional codes are supported. 14-day money-back guarantee on all paid plans.</p>
  </div>
</div>

<!-- SECTION 14: ADMIN -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 14</div>
    <h1 class="section-title">Admin &amp; Founder Portal</h1>
    <p class="section-desc">SilentPulse includes a private founder/admin portal for managing the platform, verifying payments, reviewing user accounts, and controlling the beta launch.</p>
  </div>
  <div class="feature-grid">
    <div class="feature-card"><div class="feature-icon">👥</div><div class="feature-name">User Management</div><div class="feature-desc">View all registered users, their plan tiers, and account status.</div><ul class="feature-list"><li>User list with plan info</li><li>Beta user tracking</li><li>Account suspend/activate</li></ul></div>
    <div class="feature-card"><div class="feature-icon">💳</div><div class="feature-name">Payment Verification</div><div class="feature-desc">Review and manually verify payment requests from each user.</div><ul class="feature-list"><li>Payment request dashboard</li><li>Manual approval/rejection</li><li>Transaction history</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🚀</div><div class="feature-name">Beta Management</div><div class="feature-desc">Controls the beta launch limit (max 25 users) and manages the waitlist.</div><ul class="feature-list"><li>Beta user cap enforcement</li><li>Current beta count display</li><li>Signup enable/disable</li></ul></div>
    <div class="feature-card"><div class="feature-icon">🎟️</div><div class="feature-name">Coupon System</div><div class="feature-desc">Create and manage discount coupons for promotional campaigns.</div><ul class="feature-list"><li>Percentage or fixed discounts</li><li>Usage limit per coupon</li><li>Expiry date support</li></ul></div>
  </div>
  <div class="divider"></div>
  <div class="feature-full">
    <div class="feature-name">⚙️ Kill Switches &amp; Automation Controls</div>
    <div class="feature-desc">Emergency controls to immediately stop all automated processes without deploying code.</div>
    <div class="feature-row">
      <div class="feature-sub"><div class="feature-sub-name">Master Kill Switch</div><div class="feature-sub-desc">ENABLE_CRON_JOBS=false stops all automated monitoring, scanning, and reporting instantly.</div></div>
      <div class="feature-sub"><div class="feature-sub-name">Email Kill Switch</div><div class="feature-sub-desc">ENABLE_EMAIL_SENDING=false stops all outbound emails — alerts, digests, marketing — without code changes.</div></div>
      <div class="feature-sub"><div class="feature-sub-name">Granular Controls</div><div class="feature-sub-desc">Separate flags for uptime checks, broken link scans, and email campaigns for surgical control.</div></div>
    </div>
  </div>
</div>

<!-- SECTION 15: AUTOMATION -->
<div class="section page">
  <div class="section-header">
    <div class="section-tag">Section 15</div>
    <h1 class="section-title">Automation &amp; Cron Jobs</h1>
    <p class="section-desc">SilentPulse runs 11 automated cron jobs covering uptime polling, broken link crawling, SSL checks, DNS checks, alert delivery, digest emails, and data cleanup. All are paused by kill switches.</p>
  </div>
  <table>
    <thead><tr><th>Cron Job</th><th>Frequency</th><th>Purpose</th></tr></thead>
    <tbody>
      <tr><td>Uptime Check (all sites)</td><td>Every minute</td><td>Polls all active websites for uptime status</td></tr>
      <tr><td>Broken Link Scan</td><td>Based on plan (weekly/biweekly/monthly)</td><td>Re-crawls all links on each website</td></tr>
      <tr><td>SSL Certificate Check</td><td>Daily</td><td>Checks SSL expiry and validity for all sites</td></tr>
      <tr><td>DNS Health Check</td><td>Daily</td><td>Verifies DNS record consistency</td></tr>
      <tr><td>Alert Dispatcher</td><td>Event-driven</td><td>Sends alerts when downtime/recovery/slow response detected</td></tr>
      <tr><td>Weekly Digest Email</td><td>Weekly (Monday)</td><td>Summary email to all users with their sites' week in review</td></tr>
      <tr><td>Beta Expiry Check</td><td>Daily</td><td>Downgrades users whose beta period has expired</td></tr>
      <tr><td>Data Retention Cleanup</td><td>Daily</td><td>Deletes uptime check records older than the plan's retention limit</td></tr>
      <tr><td>Marketing Email Campaigns</td><td>Event-driven</td><td>Sends onboarding, first-website, and re-engagement emails</td></tr>
      <tr><td>Incident Auto-Resolve</td><td>On recovery detection</td><td>Automatically closes open incidents when site comes back online</td></tr>
      <tr><td>Plan Limit Enforcement</td><td>On plan change</td><td>Deactivates excess websites / adjusts intervals on downgrade</td></tr>
    </tbody>
  </table>
</div>

<div class="footer page">
  <p><strong>SilentPulse</strong> — Website Health Monitoring Platform</p>
  <p style="margin-top:8px">This document is confidential and intended for internal use only. © 2026 SilentPulse. All rights reserved.</p>
</div>
</body>
</html>`;

async function generate() {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const outPath = path.join(__dirname, 'SilentPulse_Feature_Documentation.pdf');
    await page.pdf({
        path: outPath,
        format: 'A4',
        printBackground: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' }
    });
    await browser.close();
    console.log('PDF generated:', outPath);
    const stats = fs.statSync(outPath);
    console.log('File size:', Math.round(stats.size / 1024) + ' KB');
}

generate().catch(console.error);
