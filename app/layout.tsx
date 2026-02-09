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
    statusBarStyle: 'default',
    title: 'Grateful',
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  themeColor: '#d4913d',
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
      <body className="bg-warm-50 text-warm-900 font-sans antialiased min-h-screen safe-area">
        <ServiceWorkerRegistrar />
        <div className="min-h-screen flex flex-col">
          {children}
        </div>
      </body>
    </html>
  )
}
