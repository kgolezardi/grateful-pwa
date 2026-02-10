import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ServiceWorkerRegistrar } from './components/service-worker-registrar'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  applicationName: 'Grateful',
  title: {
    default: 'Grateful',
    template: '%s | Grateful',
  },
  description: 'A shared daily gratitude journal for individuals and couples',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Grateful',
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  themeColor: '#d1fae5',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-neutral-50 text-neutral-900 font-sans antialiased min-h-screen safe-area">
        <ServiceWorkerRegistrar />
        <div className="min-h-screen flex flex-col">
          {children}
        </div>
      </body>
    </html>
  )
}
