import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SocketProvider } from "@/contexts/SocketContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "SilentPulse - Website Uptime & Broken Link Monitor",
  description: "Simple, affordable website monitoring. Know when your site goes down and find broken links before your visitors do.",
  keywords: ["uptime monitoring", "website monitoring", "broken link checker", "SEO tools"],
  authors: [{ name: "SilentPulse" }],
  openGraph: {
    title: "SilentPulse - Website Uptime & Broken Link Monitor",
    description: "Simple, affordable website monitoring for small businesses and creators.",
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
