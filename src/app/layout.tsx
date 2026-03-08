import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SocketProvider } from "@/contexts/SocketContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Veltra RPS — Revenue Protection System",
  description: "Veltra RPS protects your revenue 24/7. Every second your site is down, slow, or broken costs you money. We stop the bleeding before it starts.",
  keywords: ["revenue protection", "uptime monitoring", "website monitoring", "broken link checker", "revenue loss prevention", "site health"],
  authors: [{ name: "Veltra" }],
  openGraph: {
    title: "Veltra RPS — Revenue Protection System",
    description: "Stop losing revenue to downtime, broken links, and slow pages. Veltra RPS is your 24/7 revenue shield.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable}`} style={{ fontFamily: 'var(--font-inter), var(--font-sans)' }}>
        <SocketProvider>
          {children}
        </SocketProvider>
      </body>
    </html>
  );
}
