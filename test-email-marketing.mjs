/**
 * Test Email Marketing Script
 * 
 * Run with: node test-email-marketing.mjs
 */

import { sendFirstWebsiteEmail, sendPerfectWeekEmail, sendProTipsEmail } from './src/lib/email-marketing.ts'

const testEmail = 'stshaw112@gmail.com'
const testName = 'Aarya'

console.log('🧪 Testing Email Marketing Campaigns...\n')

// Test 1: First Website Email
console.log('📧 Sending "First Website" email...')
const result1 = await sendFirstWebsiteEmail(testEmail, testName, 'example.com')
console.log(result1.success ? '✅ Success!' : `❌ Failed: ${result1.error}`)

// Test 2: Perfect Week Achievement
console.log('\n📧 Sending "Perfect Week" email...')
const result2 = await sendPerfectWeekEmail(testEmail, testName, 'example.com', 100)
console.log(result2.success ? '✅ Success!' : `❌ Failed: ${result2.error}`)

// Test 3: Pro Tips
console.log('\n📧 Sending "Pro Tips" email...')
const result3 = await sendProTipsEmail(testEmail, testName)
console.log(result3.success ? '✅ Success!' : `❌ Failed: ${result3.error}`)

console.log('\n✨ All test emails sent!')
console.log(`📬 Check ${testEmail} inbox for the emails.`)
