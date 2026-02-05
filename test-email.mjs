// Quick test script to verify email sending
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

async function testEmail() {
    console.log('Testing email with Resend...')
    console.log('API Key exists:', !!process.env.RESEND_API_KEY)
    console.log('App URL:', process.env.NEXT_PUBLIC_APP_URL)

    try {
        const { data, error } = await resend.emails.send({
            from: 'BrokFinder <onboarding@resend.dev>',
            to: 'stshaw110@gmail.com',
            subject: 'Test Email - BrokFinder',
            html: '<h1>This is a test email</h1><p>If you receive this, email is working!</p>'
        })

        if (error) {
            console.error('❌ Email failed:', error)
            return
        }

        console.log('✅ Email sent successfully!')
        console.log('Message ID:', data?.id)
    } catch (err) {
        console.error('❌ Error:', err)
    }
}

testEmail()
