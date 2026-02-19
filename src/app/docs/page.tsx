import Header from '@/components/Header'
import Footer from '@/components/Footer'
import DocsPage from '@/components/DocsPage'

export const metadata = {
    title: 'Documentation - SilentPulse',
    description: 'Learn how to use SilentPulse to monitor your websites',
}

export default function Docs() {
    return (
        <>
            <Header />
            <main>
                <DocsPage />
            </main>
            <Footer />
        </>
    )
}
