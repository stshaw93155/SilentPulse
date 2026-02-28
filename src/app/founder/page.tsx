import { Metadata } from 'next'
import FounderDashboard from '@/components/dashboard/FounderDashboard'

export const metadata: Metadata = {
    title: 'Founder — SilentPulse',
    description: 'Internal founder analytics dashboard',
    robots: { index: false, follow: false }, // never indexed by search engines
}

export default function FounderPage() {
    return <FounderDashboard />
}
