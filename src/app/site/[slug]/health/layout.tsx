// Minimal layout for public site health pages — no sidebar, no nav, dark background
export default function SiteHealthLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body style={{ margin: 0, background: '#0a0a0f', color: '#fff', fontFamily: '-apple-system, "Inter", Arial, sans-serif' }}>
                {children}
            </body>
        </html>
    )
}
