import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'
import { ThemeScript } from '@/components/layout/theme-script'

const inter = Inter({
  // 'vietnamese' is not optional now that the UI speaks it: without that
  // subset the browser falls back to another face for ế, ộ, ữ and a
  // Vietnamese sentence renders in two different fonts at once.
  subsets: ['latin', 'vietnamese'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'VietFam',
  description: 'Research & organize your family tree together',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'VietFam',
  },
  icons: {
    // The banyan mark: crisp SVG where supported, rasterized ICO fallback.
    icon: [
      { url: '/vietfam/logomark.svg', type: 'image/svg+xml' },
      { url: '/images/favicon.ico', sizes: 'any' },
    ],
    apple: '/images/icon192.png',
  },
}

export const viewport = {
  // jade-700 — the banyan canopy (brand tokens: colors_and_type.css).
  themeColor: '#224432',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className={`${inter.variable} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
