import type { Metadata } from "next";
import { IBM_Plex_Sans, Inter, JetBrains_Mono } from 'next/font/google'
import "./globals.css";
import { Toaster } from "@/components/ui/sonner"

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-heading',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
})

export const metadata: Metadata = {
  title: "BEC Hub | Brians Engineers Operations",
  description: "Brians Engineers Central Hub — Secure Operations Portal for Construction Contract Management",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${ibmPlexSans.variable} ${jetbrainsMono.variable} antialiased font-sans bg-slate-50 text-slate-900`}>
        {children}
        <Toaster /> {/* Required for error popups */}
      </body>
    </html>
  );
}