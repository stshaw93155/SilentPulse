import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/database'
import { getSession } from '@/lib/auth'

// install: npm install @react-pdf/renderer (check package.json)
// For now we build a simple HTML-to-text PDF using a basic API

export const maxDuration = 60

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const { websiteId } = body as { websiteId?: string }

    if (!websiteId) {
      return NextResponse.json({ error: 'websiteId is required' }, { status: 400 })
    }

    // Verify ownership
    const website = await prisma.website.findFirst({
      where: { id: websiteId, userId: session.userId },
      include: {
        sslChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
        dnsChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
        uptimeChecks: { orderBy: { checkedAt: 'desc' }, take: 30 },
      },
    })

    if (!website) {
      return NextResponse.json({ error: 'Website not found' }, { status: 404 })
    }

    const ssl = website.sslChecks[0]
    const dns = website.dnsChecks[0]
    const checks = website.uptimeChecks

    const validChecks = checks.filter(c => c.isUp)
    const avgRt = validChecks.length
      ? Math.round(validChecks.reduce((s, c) => s + c.responseTime, 0) / validChecks.length)
      : null

    const uptime30d = checks.length
      ? Math.round((checks.filter(c => c.isUp).length / checks.length) * 10000) / 100
      : 100

    const T = 500
    let sat = 0, tol = 0
    for (const c of checks.filter(c => c.isUp)) {
      if (c.responseTime <= T) sat++
      else if (c.responseTime <= T * 4) tol++
    }
    const apdex = checks.length
      ? Math.round(((sat + tol / 2) / Math.max(1, checks.length)) * 100) / 100
      : null

    const now = new Date().toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })

    // Generate HTML report (graceful fallback PDF)
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${website.name} — SilentPulse Health Report</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, Arial, sans-serif; color: #111; background: #fff; padding: 40px; max-width: 900px; margin: 0 auto; }
  h1 { font-size: 28px; font-weight: 800; letter-spacing: -0.03em; color: #111; }
  h2 { font-size: 16px; font-weight: 700; color: #111; margin: 28px 0 12px; border-bottom: 2px solid #A3FF3F; padding-bottom: 6px; }
  .header { margin-bottom: 32px; }
  .url  { color: #8B8B8B; font-size: 13px; margin-top: 4px; }
  .status { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; margin-top: 8px; }
  .online { background: #dcfce7; color: #166534; }
  .offline { background: #fee2e2; color: #991b1b; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
  .card { background: #f8f8f8; border-radius: 12px; padding: 18px 20px; }
  .card-val { font-size: 28px; font-weight: 900; color: #111; letter-spacing: -0.04em; }
  .card-lbl { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #8B8B8B; margin-top: 4px; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
  .green  { background: #dcfce7; color: #166534; }
  .red    { background: #fee2e2; color: #991b1b; }
  .amber  { background: #fef3c7; color: #92400e; }
  .gray   { background: #f0f0f0; color: #6b7280; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; padding: 8px 12px; background: #f8f8f8; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #8B8B8B; }
  td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #ebebeb; color: #8B8B8B; font-size: 12px; display: flex; justify-content: space-between; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
<div class="header">
  <h1>${website.name}</h1>
  <div class="url">${website.url}</div>
  <span class="status ${website.isUp ? 'online' : 'offline'}">${website.isUp ? 'Online' : 'Offline'}</span>
</div>

<div class="grid">
  <div class="card">
    <div class="card-val">${uptime30d}%</div>
    <div class="card-lbl">30-Day Uptime</div>
  </div>
  <div class="card">
    <div class="card-val">${avgRt !== null ? avgRt + 'ms' : '—'}</div>
    <div class="card-lbl">Avg Response Time</div>
  </div>
  <div class="card">
    <div class="card-val">${apdex !== null ? apdex : '—'}</div>
    <div class="card-lbl">APDEX Score</div>
  </div>
</div>

<h2>SSL Certificate</h2>
<table>
  <tr><th>Status</th><th>Issuer</th><th>Expires</th><th>Days Remaining</th></tr>
  <tr>
    <td><span class="badge ${ssl?.isValid ? 'green' : 'red'}">${ssl?.isValid ? 'Valid' : ssl ? 'Invalid' : 'No data'}</span></td>
    <td>${ssl?.issuer ?? '—'}</td>
    <td>${ssl?.validTo ? new Date(ssl.validTo).toLocaleDateString('en-GB') : '—'}</td>
    <td>${ssl?.daysRemaining ?? '—'}</td>
  </tr>
</table>

<h2>DNS Health</h2>
<table>
  <tr><th>Status</th><th>Resolved IPs</th><th>Last Checked</th></tr>
  <tr>
    <td><span class="badge ${dns?.isMatch ? 'green' : dns ? 'red' : 'gray'}">${dns?.isMatch ? 'Healthy' : dns ? (dns.errorMessage ?? 'Mismatch') : 'No data'}</span></td>
    <td style="font-family:monospace;font-size:11px">${dns?.resolvedIps ? (() => { try { return JSON.parse(dns.resolvedIps).slice(0, 3).join(', ') } catch { return dns.resolvedIps } })() : '—'}</td>
    <td>${dns?.checkedAt ? new Date(dns.checkedAt).toLocaleDateString('en-GB') : '—'}</td>
  </tr>
</table>

<p style="color:#8B8B8B;font-size:13px;padding:12px 0">Incident history available in dashboard</p>

<div class="footer">
  <span>SilentPulse · Health Report</span>
  <span>Generated ${now}</span>
</div>
</body>
</html>`

    // Return HTML file that browsers can open/print-to-PDF
    const bytes = new TextEncoder().encode(html)
    const safeFilename = website.name.replace(/[^a-zA-Z0-9-_]/g, '-')
    return new NextResponse(bytes, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeFilename}-health-report.html"`,
      },
    })
  } catch (error) {
    console.error('[PDF GENERATE]', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate report' },
      { status: 500 }
    )
  }
}
