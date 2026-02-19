import PricingSection from '@/components/PricingPage'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export const metadata = {
    title: 'Pricing - SilentPulse',
    description: 'Choose the right plan for your website monitoring needs',
}

export default function PricingPage() {
    return (
        <>
            <Header />
            <main>
                <PricingSection />
            </main>
            <Footer />
        </>
    )
}
