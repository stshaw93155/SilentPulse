import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'Founder Portal — SilentPulse',
    description: 'Private command centre. Not indexed.',
    robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body suppressHydrationWarning>{children}</body>
        </html>
    )
}
