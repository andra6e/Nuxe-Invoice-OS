import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { cookies } from 'next/headers'
import { THEME_COOKIE } from '@/server/session'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'], display: 'swap' })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'], display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Sistema Financiero', template: '%s · Sistema Financiero' },
  description: 'Facturación, cobros y gastos de Nuxe Productions y Estrategia de Contenido',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#121213' },
    { media: '(prefers-color-scheme: light)', color: '#f3f3f4' },
  ],
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get(THEME_COOKIE)?.value
  const dataTheme = theme === 'light' || theme === 'system' ? theme : 'dark'
  return (
    <html lang="es" data-theme={dataTheme} className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  )
}
