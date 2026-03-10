import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'
import { PLAN_LIMITS } from '@/lib/payment/plans'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const { websiteId } = body as { websiteId?: string }
    if (!websiteId) return NextResponse.json({ error: 'websiteId is required' }, { status: 400 })

    // ── Get user plan ──────────────────────────────────────────────
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { planTier: true },
    })
    const planTier = user?.planTier ?? 'FREE'
    const planFeatures = PLAN_LIMITS[planTier]?.features ?? []
    const hasBrokenLinksAccess = planFeatures.includes('broken_links') || planFeatures.includes('pdf_reports')
    const hasSecurityAccess = planFeatures.includes('security_headers')
    const hasPerformanceAccess = planFeatures.includes('performance_monitoring')

    // ── Fetch website with all available data ──────────────────────
    const website = await prisma.website.findFirst({
      where: { id: websiteId, userId: session.userId },
      include: {
        sslChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
        dnsChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
        uptimeChecks: { orderBy: { checkedAt: 'desc' }, take: 90 },
        brokenLinks: {
          where: { isResolved: false },
          orderBy: { url: 'asc' },
          take: hasBrokenLinksAccess ? 100 : 0,
        },
        incidents: {
          orderBy: { startedAt: 'desc' },
          take: 20,
        },
      },
    })

    if (!website) return NextResponse.json({ error: 'Website not found' }, { status: 404 })

    // ── Compute metrics ────────────────────────────────────────────
    const checks = website.uptimeChecks
    const validChecks = checks.filter(c => c.isUp)
    const avgRt = validChecks.length
      ? Math.round(validChecks.reduce((s, c) => s + c.responseTime, 0) / validChecks.length)
      : null

    const uptime30d = checks.length
      ? Math.round((validChecks.length / checks.length) * 10000) / 100
      : 100

    const T = 500
    let sat = 0, tol = 0
    for (const c of validChecks) {
      if (c.responseTime <= T) sat++
      else if (c.responseTime <= T * 4) tol++
    }
    const apdex = checks.length
      ? Math.round(((sat + tol / 2) / Math.max(1, checks.length)) * 100) / 100
      : null

    const ssl = website.sslChecks[0]
    const dns = website.dnsChecks[0]
    const dnsIps = dns?.resolvedIps
      ? (() => { try { return JSON.parse(dns.resolvedIps).slice(0, 3).join(', ') } catch { return dns.resolvedIps } })()
      : '—'

    const now = new Date().toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })
    const generatedAt = new Date().toISOString()

    // ── Uptime history bars (last 30 days, 1 bar per day) ─────────
    const today = new Date(); today.setHours(23, 59, 59, 999)
    type DayBar = { day: string; pct: number; color: string }
    const dayBars: DayBar[] = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      const start = new Date(d); start.setHours(0, 0, 0, 0)
      const end = new Date(d); end.setHours(23, 59, 59, 999)
      const dayChecks = checks.filter(c => {
        const t = new Date(c.checkedAt).getTime()
        return t >= start.getTime() && t <= end.getTime()
      })
      const pct = dayChecks.length
        ? Math.round((dayChecks.filter(c => c.isUp).length / dayChecks.length) * 100)
        : (i === 0 ? (website.isUp ? 100 : 0) : 100)
      dayBars.push({
        day: start.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        pct,
        color: pct >= 99 ? '#4ade80' : pct >= 95 ? '#fb923c' : '#f87171',
      })
    }

    const planLabel: Record<string, string> = {
      FREE: 'Free', STARTER: 'Starter', FREELANCER: 'Freelancer',
      AGENCY: 'Agency', PRO_AGENCY: 'Pro Agency', ENTERPRISE: 'Enterprise', BETA: 'Beta',
    }

    // ── Build rich HTML for PDF rendering ─────────────────────────
    const uptimeBars = dayBars.map(b => `
      <div class="bar-wrap" title="${b.day}: ${b.pct}%">
        <div class="bar" style="height:${Math.max(4, b.pct * 0.36)}px;background:${b.color}"></div>
      </div>
    `).join('')

    const brokenLinksRows = website.brokenLinks.slice(0, 50).map(bl => `
      <tr>
        <td style="word-break:break-all;font-size:11px;max-width:320px">${bl.url}</td>
        <td><span class="badge ${bl.statusCode && bl.statusCode >= 500 ? 'red' : 'amber'}">${bl.statusCode ?? bl.errorType ?? 'Error'}</span></td>
        <td style="font-size:11px;max-width:200px;word-break:break-all">${bl.sourceUrl ?? '—'}</td>
        <td style="font-size:11px">${bl.lastCheckedAt ? new Date(bl.lastCheckedAt).toLocaleDateString('en-GB') : '—'}</td>
      </tr>
    `).join('')

    const incidentRows = website.incidents.slice(0, 10).map(inc => {
      const dur = inc.resolvedAt
        ? Math.round((new Date(inc.resolvedAt).getTime() - new Date(inc.startedAt).getTime()) / 60000) + ' min'
        : 'Ongoing'
      return `
        <tr>
          <td><span class="badge ${inc.resolvedAt ? 'green' : 'red'}">${inc.resolvedAt ? 'Resolved' : 'Ongoing'}</span></td>
          <td style="font-size:12px">${new Date(inc.startedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td>
          <td style="font-size:12px">${dur}</td>
          <td style="font-size:11px;color:#9ca3af">${inc.incidentType ?? '—'}</td>
        </tr>
      `
    }).join('')

    const apdexColor = (apdex ?? 0) >= 0.9 ? '#4ade80' : (apdex ?? 0) >= 0.7 ? '#fb923c' : '#f87171'
    const uptimeColor = uptime30d >= 99 ? '#4ade80' : uptime30d >= 95 ? '#fb923c' : '#f87171'

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${website.name} — Veltra RPS Health Report</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Inter',Arial,sans-serif;color:#111;background:#fff;font-size:13px}
  /* ── COVER PAGE ── */
  .cover{background:linear-gradient(135deg,#0f0f14 0%,#1a1040 60%,#0f172a 100%);color:#fff;padding:64px 56px;min-height:297mm;display:flex;flex-direction:column;justify-content:space-between;page-break-after:always}
  .cover-logo{display:flex;align-items:center;gap:10px;margin-bottom:80px}
  .cover-logo-icon{width:36px;height:36px;background:#A3FF3F;border-radius:10px;display:flex;align-items:center;justify-content:center}
  .cover-logo-icon svg{width:20px;height:20px}
  .cover-brand{font-size:18px;font-weight:800;color:#fff;letter-spacing:-0.02em}
  .cover-plan{font-size:11px;font-weight:600;letter-spacing:0.08em;color:#A3FF3F;text-transform:uppercase;background:rgba(163,255,63,0.1);padding:4px 12px;border-radius:99px;border:1px solid rgba(163,255,63,0.2)}
  .cover-main{flex:1;display:flex;flex-direction:column;justify-content:center}
  .cover-label{font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#6b7280;margin-bottom:16px}
  .cover-title{font-size:52px;font-weight:900;letter-spacing:-0.04em;line-height:1.05;margin-bottom:8px;color:#fff}
  .cover-url{font-size:16px;color:#9ca3af;margin-bottom:32px}
  .cover-status{display:inline-flex;align-items:center;gap:8px;padding:8px 20px;border-radius:99px;font-size:14px;font-weight:700}
  .cover-status-up{background:rgba(74,222,128,0.15);color:#4ade80;border:1px solid rgba(74,222,128,0.3)}
  .cover-status-down{background:rgba(248,113,113,0.15);color:#f87171;border:1px solid rgba(248,113,113,0.3)}
  .cover-dot{width:8px;height:8px;border-radius:50%;background:currentColor}
  .cover-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:48px}
  .cover-stat{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:20px}
  .cover-stat-val{font-size:32px;font-weight:900;letter-spacing:-0.04em;margin-bottom:4px}
  .cover-stat-lbl{font-size:11px;font-weight:500;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em}
  .cover-footer{display:flex;justify-content:space-between;align-items:center;padding-top:32px;border-top:1px solid rgba(255,255,255,0.08)}
  .cover-footer-text{font-size:12px;color:#6b7280}
  /* ── CONTENT PAGES ── */
  .page{padding:48px 56px;max-width:210mm}
  .section{margin-bottom:36px;page-break-inside:avoid}
  h2{font-size:14px;font-weight:700;color:#111;letter-spacing:-0.01em;margin-bottom:14px;padding-bottom:8px;border-bottom:2px solid #A3FF3F;display:flex;align-items:center;gap:8px}
  h2 .h2-icon{width:20px;height:20px;background:#A3FF3F;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
  h2 .h2-icon svg{width:12px;height:12px}
  /* metric cards */
  .metric-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:28px}
  .metric-card{background:#f8f8f8;border-radius:14px;padding:18px 16px;border:1px solid #f0f0f0}
  .metric-val{font-size:26px;font-weight:900;letter-spacing:-0.04em;margin-bottom:4px}
  .metric-lbl{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#9ca3af}
  /* uptime chart */
  .chart-wrap{background:#f8f8f8;border-radius:14px;padding:18px;border:1px solid #f0f0f0}
  .chart-title{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#6b7280;margin-bottom:14px}
  .bars{display:flex;align-items:flex-end;gap:3px;height:40px}
  .bar-wrap{flex:1;display:flex;flex-direction:column;justify-content:flex-end}
  .bar{border-radius:3px 3px 0 0;min-height:4px;transition:all 0.2s}
  .chart-labels{display:flex;justify-content:space-between;margin-top:6px}
  .chart-lbl{font-size:9px;color:#9ca3af}
  /* tables */
  table{width:100%;border-collapse:collapse;font-size:12px}
  th{text-align:left;padding:8px 12px;background:#f8f8f8;font-size:10px;letter-spacing:0.08em;text-transform:uppercase;color:#9ca3af;font-weight:600}
  td{padding:10px 12px;border-bottom:1px solid #f4f4f4;color:#374151}
  tr:last-child td{border-bottom:none}
  /* badges */
  .badge{display:inline-block;padding:3px 10px;border-radius:99px;font-size:11px;font-weight:700}
  .green{background:#dcfce7;color:#166534}
  .red{background:#fee2e2;color:#991b1b}
  .amber{background:#fef3c7;color:#92400e}
  .gray{background:#f0f0f0;color:#6b7280}
  /* footer */
  .footer{margin-top:40px;padding-top:14px;border-top:1px solid #ebebeb;display:flex;justify-content:space-between;color:#9ca3af;font-size:11px}
  .no-break{page-break-inside:avoid}
  @media print{.cover{min-height:100vh}}
</style>
</head>
<body>

<!-- ══════════════════════════════════════════════════════════════
     COVER PAGE
══════════════════════════════════════════════════════════════ -->
<div class="cover">
  <div style="display:flex;justify-content:space-between;align-items:flex-start">
    <div class="cover-logo">
      <div class="cover-logo-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      </div>
      <span class="cover-brand">Veltra RPS</span>
    </div>
    <span class="cover-plan">${planLabel[planTier] ?? planTier} Plan</span>
  </div>

  <div class="cover-main">
    <div class="cover-label">Website Health Report</div>
    <div class="cover-title">${website.name}</div>
    <div class="cover-url">${website.url}</div>
    <div>
      <span class="cover-status ${website.isUp ? 'cover-status-up' : 'cover-status-down'}">
        <span class="cover-dot"></span>
        ${website.isUp ? 'Currently Online' : 'Currently Offline'}
      </span>
    </div>
    <div class="cover-stats">
      <div class="cover-stat">
        <div class="cover-stat-val" style="color:${uptimeColor}">${uptime30d}%</div>
        <div class="cover-stat-lbl">30-Day Uptime</div>
      </div>
      <div class="cover-stat">
        <div class="cover-stat-val" style="color:#60a5fa">${avgRt !== null ? avgRt + 'ms' : '—'}</div>
        <div class="cover-stat-lbl">Avg Response</div>
      </div>
      <div class="cover-stat">
        <div class="cover-stat-val" style="color:${apdexColor}">${apdex !== null ? apdex : '—'}</div>
        <div class="cover-stat-lbl">APDEX Score</div>
      </div>
    </div>
  </div>

  <div class="cover-footer">
    <span class="cover-footer-text">Generated ${now}</span>
    <span class="cover-footer-text">Veltra RPS — Revenue Protection System</span>
  </div>
</div>

<!-- ══════════════════════════════════════════════════════════════
     CONTENT PAGES
══════════════════════════════════════════════════════════════ -->
<div class="page">

  <!-- Metric Summary -->
  <div class="section">
    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-val" style="color:${uptimeColor}">${uptime30d}%</div>
        <div class="metric-lbl">30-Day Uptime</div>
      </div>
      <div class="metric-card">
        <div class="metric-val" style="color:#60a5fa">${avgRt !== null ? avgRt + 'ms' : '—'}</div>
        <div class="metric-lbl">Avg Response</div>
      </div>
      <div class="metric-card">
        <div class="metric-val" style="color:${apdexColor}">${apdex !== null ? apdex : '—'}</div>
        <div class="metric-lbl">APDEX Score</div>
      </div>
      <div class="metric-card">
        <div class="metric-val" style="color:${website.incidents.length > 0 ? '#fb923c' : '#4ade80'}">${website.incidents.length}</div>
        <div class="metric-lbl">Incidents</div>
      </div>
    </div>

    <!-- Uptime History Chart -->
    <div class="chart-wrap">
      <div class="chart-title">30-Day Uptime History (by day)</div>
      <div class="bars">${uptimeBars}</div>
      <div class="chart-labels">
        <span class="chart-lbl">${dayBars[0]?.day ?? ''}</span>
        <span class="chart-lbl">${dayBars[14]?.day ?? ''}</span>
        <span class="chart-lbl">Today</span>
      </div>
    </div>
  </div>

  <!-- SSL Certificate -->
  <div class="section">
    <h2>
      <span class="h2-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
      </span>
      SSL Certificate
    </h2>
    <table>
      <tr><th>Status</th><th>Issuer</th><th>Valid From</th><th>Expires</th><th>Days Left</th></tr>
      <tr>
        <td><span class="badge ${ssl?.isValid ? 'green' : 'red'}">${ssl?.isValid ? 'Valid' : ssl ? 'Invalid' : 'No data'}</span></td>
        <td>${ssl?.issuer ?? '—'}</td>
        <td>${ssl?.validFrom ? new Date(ssl.validFrom).toLocaleDateString('en-GB') : '—'}</td>
        <td>${ssl?.validTo ? new Date(ssl.validTo).toLocaleDateString('en-GB') : '—'}</td>
        <td>
          <span class="badge ${ssl?.daysRemaining && ssl.daysRemaining <= 30 ? 'amber' : 'green'}">
            ${ssl?.daysRemaining ?? '—'}
          </span>
        </td>
      </tr>
    </table>
  </div>

  <!-- DNS Health -->
  <div class="section">
    <h2>
      <span class="h2-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
      </span>
      DNS Health
    </h2>
    <table>
      <tr><th>Status</th><th>Resolved IPs</th><th>Last Checked</th></tr>
      <tr>
        <td><span class="badge ${dns?.isMatch ? 'green' : dns ? 'red' : 'gray'}">${dns?.isMatch ? 'Healthy' : dns ? (dns.errorMessage ?? 'Mismatch') : 'No data'}</span></td>
        <td style="font-family:monospace;font-size:11px">${dnsIps}</td>
        <td>${dns?.checkedAt ? new Date(dns.checkedAt).toLocaleDateString('en-GB') : '—'}</td>
      </tr>
    </table>
  </div>

  ${hasBrokenLinksAccess && website.brokenLinks.length > 0 ? `
  <!-- Broken Links -->
  <div class="section">
    <h2>
      <span class="h2-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
      </span>
      Broken Links (${website.brokenLinks.length}${website.brokenLinks.length >= 100 ? '+' : ''})
    </h2>
    <table>
      <tr><th>URL</th><th>Error</th><th>Found On</th><th>Last Checked</th></tr>
      ${brokenLinksRows}
    </table>
    ${website.brokenLinks.length > 50 ? `<p style="color:#9ca3af;font-size:11px;margin-top:8px">Showing 50 of ${website.brokenLinks.length} broken links. View all in the dashboard.</p>` : ''}
  </div>
  ` : hasBrokenLinksAccess ? `
  <div class="section">
    <h2><span class="h2-icon"><svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></span>Broken Links</h2>
    <p style="color:#4ade80;font-size:13px;font-weight:600">✓ No broken links detected</p>
  </div>
  ` : ''}

  ${website.incidents.length > 0 ? `
  <!-- Incident History -->
  <div class="section no-break">
    <h2>
      <span class="h2-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      </span>
      Incident History (last ${Math.min(10, website.incidents.length)})
    </h2>
    <table>
      <tr><th>Status</th><th>Started</th><th>Duration</th><th>Cause</th></tr>
      ${incidentRows}
    </table>
  </div>
  ` : ''}

  <!-- Footer -->
  <div class="footer">
    <span>Veltra RPS · Website Health Report · ${planLabel[planTier] ?? planTier} Plan</span>
    <span>Generated ${now} · ${website.url}</span>
  </div>
</div>

</body>
</html>`

    // ── Render to PDF using puppeteer ─────────────────────────────
    const puppeteer = await import('puppeteer')
    const browser = await puppeteer.default.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--font-render-hinting=none',
      ],
    })

    try {
      const page = await browser.newPage()
      await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 })
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' },
      })
      await browser.close()

      const safeFilename = website.name.replace(/[^a-zA-Z0-9-_]/g, '-')
      return new NextResponse(Buffer.from(pdfBuffer), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${safeFilename}-health-report.pdf"`,
        },
      })
    } catch (pdfErr) {
      await browser.close()
      throw pdfErr
    }
  } catch (error) {
    console.error('[PDF GENERATE]', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate report' },
      { status: 500 }
    )
  }
}
