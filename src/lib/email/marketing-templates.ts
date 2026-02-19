
export type MarketingEmailState =
    | 'marketing_beta_welcome'
    | 'marketing_no_site'
    | 'marketing_first_site'
    | 'marketing_first_alert'
    | 'marketing_long_silence'
    | 'marketing_beta_gratitude'

interface TemplateData {
    fullName: string
    websiteName?: string
    dashboardUrl: string
}

const BASE_STYLE = `
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol';
    line-height: 1.6;
    color: #333;
    max-width: 600px;
    margin: 0 auto;
    padding: 20px;
`

const HEADER_STYLE = `
    color: #000;
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 24px;
`

const FOOTER_STYLE = `
    color: #888;
    font-size: 14px;
    margin-top: 40px;
    border-top: 1px solid #eee;
    padding-top: 20px;
`

function wrapHtml(content: string): string {
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="${BASE_STYLE}">
            ${content}
        </body>
        </html>
    `
}

export const MARKETING_TEMPLATES: Record<MarketingEmailState, (data: TemplateData) => { subject: string, html: string }> = {
    // STATE 1: BETA WELCOME
    marketing_beta_welcome: (data) => ({
        subject: 'Welcome to SilentPulse (Beta)',
        html: wrapHtml(`
            <div style="${HEADER_STYLE}">Sumit Shaw (SilentPulse)</div>
            <p>Hi ${data.fullName || 'there'},</p>
            <p>Thanks for joining the SilentPulse beta.</p>
            <p>We're still building this, so things might be imperfect. That's why we appreciate you being here genuinely.</p>
            <p>Our goal is simple: quiet monitoring for your websites. No noise, just alerts when you need them.</p>
            <p>To start, I recommend adding just one website to see how it works.</p>
            <p><a href="${data.dashboardUrl}" style="color: #000; text-decoration: underline;">Add your first website</a></p>
            <p>If you have any feedback, just reply to this email. I read every one.</p>
            <p>Best,<br>Sumit Shaw</p>
            <div style="${FOOTER_STYLE}">
                Sent with quiet confidence from the SilentPulse Team.
            </div>
        `)
    }),

    // STATE 2: NO SITE ADDED (24h)
    marketing_no_site: (data) => ({
        subject: 'Quick check-in',
        html: wrapHtml(`
            <div style="${HEADER_STYLE}">Sumit Shaw (SilentPulse)</div>
            <p>Hi ${data.fullName || 'there'},</p>
            <p>I noticed you haven't added a website yet. No rush at all.</p>
            <p>When you're ready, adding just one site takes about 30 seconds. It helps you get a feel for the quiet monitoring we're building.</p>
            <p><a href="${data.dashboardUrl}" style="color: #000; text-decoration: underline;">Add Your First Site</a></p>
            <p>Again, no pressure. We're here when you need us.</p>
            <p>Best,<br>Sumit</p>
        `)
    }),

    // STATE 3: FIRST SITE ADDED
    marketing_first_site: (data) => ({
        subject: 'Setup complete',
        html: wrapHtml(`
            <div style="${HEADER_STYLE}">Sumit Shaw (SilentPulse)</div>
            <p>Hi ${data.fullName || 'there'},</p>
            <p>Great seeing you set up <strong>${data.websiteName || 'your website'}</strong>.</p>
            <p>Everything connects properly. SilentPulse is quietly watching it now.</p>
            <p>You don't need to do anything else. If something happens, we'll let you know.</p>
            <p>Relax,<br>Sumit</p>
        `)
    }),

    // STATE 4: FIRST ALERT
    marketing_first_alert: (data) => ({
        subject: `We detected an issue with ${data.websiteName || 'your website'}`,
        html: wrapHtml(`
            <div style="${HEADER_STYLE}">Sumit Shaw (SilentPulse)</div>
            <p>Hi ${data.fullName || 'there'},</p>
            <p>We just sent your first alert for <strong>${data.websiteName || 'your website'}</strong>.</p>
            <p>I wanted to send a quick note to say: this is good. It means the system is working.</p>
            <p>Finding issues early is exactly why we built this. You're now aware, which puts you in control.</p>
            <p>We'll keep watching.</p>
            <p>Best,<br>Sumit</p>
        `)
    }),

    // STATE 5: LONG SILENCE (14 days)
    marketing_long_silence: (data) => ({
        subject: "It's been quiet (which is good)",
        html: wrapHtml(`
            <div style="${HEADER_STYLE}">Sumit Shaw (SilentPulse)</div>
            <p>Hi ${data.fullName || 'there'},</p>
            <p>You haven't heard from us in a while.</p>
            <p>That's actually great news. It means <strong>${data.websiteName || 'your website'}</strong> has been running smoothly without any downtown or critical issues for the last two weeks.</p>
            <p>We're still checking it in the background, 24/7. Just wanted you to know we're still here, staying quiet until you need us.</p>
            <p>Best,<br>Sumit</p>
        `)
    }),

    // STATE 6: BETA GRATITUDE
    marketing_beta_gratitude: (data) => ({
        subject: 'Thank you for being early',
        html: wrapHtml(`
            <div style="${HEADER_STYLE}">Sumit Shaw (SilentPulse)</div>
            <p>Hi ${data.fullName || 'there'},</p>
            <p>You've been with us for a few weeks now.</p>
            <p>As an early beta user, you're helping us shape SilentPulse into something useful. I genuinely appreciate that.</p>
            <p>We're constantly improving the reliability and calmness of the system. Thanks for trusting us with your monitoring.</p>
            <p>If there's anything you think we should build next, just hit reply.</p>
            <p>Best,<br>Sumit</p>
        `)
    })
}
