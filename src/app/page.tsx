import LandingPage from '@/components/LandingPage'

export const metadata = {
  title: 'Veltra RPS — Revenue Protection System for Websites',
  description: 'Monitor uptime, SSL, DNS, broken links, and page speed. Get alerted in 30 seconds before revenue threats become revenue losses. Trusted by 2,000+ freelancers and agencies.',
  openGraph: {
    title: 'Veltra RPS — Revenue Protection System',
    description: 'Your 24/7 revenue protection system. Stop losing money to downtime, broken links, and slow pages.',
    siteName: 'Veltra RPS',
  },
}

export default function Home() {
  return <LandingPage />
}
