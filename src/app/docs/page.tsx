import Header from '@/components/Header'
import Footer from '@/components/Footer'
import DocsPage from '@/components/DocsPage'

export const metadata = {
    title: 'Documentation - BrokFinder',
    description: 'Learn how to use BrokFinder to monitor your websites',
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
