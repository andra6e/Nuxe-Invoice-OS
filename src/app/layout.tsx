import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { cookies, headers } from 'next/headers'
import { NativeBridge } from '@/components/shell/native-bridge'
import { PwaRegister } from '@/components/shell/pwa-register'
import { isNativeAgent } from '@/lib/native'
import { THEME_COOKIE } from '@/server/session'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'], display: 'swap' })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'], display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Sistema Financiero', template: '%s · Sistema Financiero' },
  description: 'Facturación, cobros y gastos',
  applicationName: 'Sistema Financiero',
  appleWebApp: { capable: true, title: 'Finanzas', statusBarStyle: 'black' },
  formatDetection: { telephone: false, email: false, address: false },
  robots: { index: false, follow: false },
}

const inNativeApp = async () => isNativeAgent((await headers()).get('user-agent'))

export async function generateViewport(): Promise<Viewport> {
  return {
    themeColor: [
      { media: '(prefers-color-scheme: dark)', color: '#121213' },
      { media: '(prefers-color-scheme: light)', color: '#f3f3f4' },
    ],
    // La app iOS ocupa toda la pantalla; en el navegador, los márgenes env(safe-area-*) valen 0.
    ...((await inNativeApp()) && { viewportFit: 'cover' }),
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get(THEME_COOKIE)?.value
  const native = await inNativeApp()
  const dataTheme = theme === 'light' || theme === 'system' ? theme : 'dark'
  return (
    <html
      lang="es"
      data-theme={dataTheme}
      data-native={native || undefined}
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-dvh">
        {children}
        {native ? <NativeBridge /> : <PwaRegister />}
      </body>
    </html>
  )
}
