import crypto from 'crypto';

interface LemonSqueezyConfig {
  apiKey: string;
  storeId: string;
  webhookSecret: string;
}

const config: LemonSqueezyConfig = {
  apiKey: process.env.LEMON_SQUEEZY_API_KEY || '',
  storeId: process.env.LEMON_SQUEEZY_STORE_ID || '',
  webhookSecret: process.env.LEMON_SQUEEZY_WEBHOOK_SECRET || '',
};

// Verify webhook signature
export function verifyWebhookSignature(
  payload: string,
  signature: string
): boolean {
  const hmac = crypto.createHmac('sha256', config.webhookSecret);
  const digest = hmac.update(payload).digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(digest)
  );
}

// Generate checkout URL
export function generateCheckoutUrl(
  planVariantId: string,
  userEmail: string,
  userId: string
): string {
  const baseUrl = 'https://brokefinder.lemonsqueezy.com/checkout/buy';
  const checkoutUrl = new URL(`${baseUrl}/${planVariantId}`);
  
  checkoutUrl.searchParams.set('checkout[email]', userEmail);
  checkoutUrl.searchParams.set('checkout[custom][user_id]', userId);
  
  return checkoutUrl.toString();
}

// Get customer portal URL
export function getCustomerPortalUrl(customerId: string): string {
  return `https://brokefinder.lemonsqueezy.com/billing?customer_id=${customerId}`;
}

// Plan variant IDs (you'll get these from Lemon Squeezy dashboard)
export const PLAN_VARIANTS = {
  SOLO: process.env.LEMON_SQUEEZY_SOLO_VARIANT_ID || '',
  FREELANCER: process.env.LEMON_SQUEEZY_FREELANCER_VARIANT_ID || '',
  AGENCY: process.env.LEMON_SQUEEZY_AGENCY_VARIANT_ID || '',
  PRO_AGENCY: process.env.LEMON_SQUEEZY_PRO_AGENCY_VARIANT_ID || '',
  ENTERPRISE: process.env.LEMON_SQUEEZY_ENTERPRISE_VARIANT_ID || '',
};
