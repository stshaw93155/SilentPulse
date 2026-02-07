// Standalone Email Marketing Test
// Run with: node test-email-standalone.js

const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY || 're_123'); // Replace with your key

const testEmail = 'stshaw112@gmail.com';
const userName = 'Aarya';
const websiteName = 'example.com';

function createEmailTemplate(content, userName) {
    const greeting = userName ? `Hey ${userName}` : 'Hey there';

    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f7;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f7; padding: 40px 20px;">
                <tr>
                    <td align="center">
                        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
                            <tr>
                                <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 32px; text-align: center;">
                                    <h1 style="margin: 0; color: white; font-size: 28px; font-weight: 700;">⚡ BrokFinder</h1>
                                </td>
                            </tr>
                            
                            <tr>
                                <td style="padding: 40px 32px;">
                                    ${content}
                                </td>
                            </tr>
                            
                            <tr>
                                <td style="background-color: #f9fafb; padding: 24px 32px; border-top: 1px solid #e5e7eb;">
                                    <p style="margin: 0 0 12px 0; font-size: 14px; color: #6b7280; text-align: center;">
                                        You're receiving this because you have an active BrokFinder account.
                                    </p>
                                    <p style="margin: 0; font-size: 12px; color: #9ca3af; text-align: center;">
                                        <a href="http://localhost:3000/dashboard/settings" style="color: #6366f1; text-decoration: none;">Manage preferences</a>
                                    </p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;
}

const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 24px; font-weight: 700;">
        🎉 Amazing! Your first website is being monitored
    </h2>
    
    <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; line-height: 1.6;">
        <strong>${websiteName}</strong> is now under our watchful eye. We'll check it every few minutes and alert you the moment something goes wrong.
    </p>
    
    <div style="background: linear-gradient(135deg, #dbeafe 0%, #e0e7ff 100%); border-radius: 12px; padding: 20px; margin: 24px 0;">
        <p style="margin: 0 0 12px 0; font-size: 14px; color: #1e40af; font-weight: 600;">
            ⚡ What happens next?
        </p>
        <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #1e40af; line-height: 1.8;">
            <li>We monitor your site 24/7</li>
            <li>You get instant alerts if it goes down</li>
            <li>Weekly reports land in your inbox</li>
            <li>Broken links? We'll find them for you</li>
        </ul>
    </div>
    
    <div style="text-align: center; margin: 32px 0 0 0;">
        <a href="http://localhost:3000/dashboard" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
            View Dashboard →
        </a>
    </div>
    
    <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
        Pro tip: Add more websites to get a complete picture of your online presence! 💪
    </p>
`;

async function sendTestEmail() {
    console.log('🧪 Testing Email Marketing Campaign...\n');
    console.log(`📧 Sending to: ${testEmail}`);
    console.log(`👤 User: ${userName}`);
    console.log(`🌐 Website: ${websiteName}\n`);

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <onboarding@resend.dev>',
            to: testEmail,
            subject: '🎉 Your first website is now being watched!',
            html: createEmailTemplate(content, userName)
        });

        if (error) {
            console.error('❌ Error:', error);
            return;
        }

        console.log('✅ Email sent successfully!');
        console.log('📬 Message ID:', data.id);
        console.log('\n💡 Check your inbox at', testEmail);
    } catch (err) {
        console.error('❌ Failed to send email:', err);
    }
}

sendTestEmail();
