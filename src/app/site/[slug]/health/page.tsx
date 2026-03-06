import SiteHealthPage from '@/components/public/SiteHealthPage'

export default async function HealthPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    return <SiteHealthPage slug={slug} />
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    return {
        title: 'Site Health Report — SilentPulse',
        description: `Live health monitoring report for ${slug} — powered by SilentPulse`,
        robots: 'noindex, nofollow',
    }
}
