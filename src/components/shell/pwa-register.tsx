'use client'

import { useEffect } from 'react'

/** Instala el service worker, que solo sirve la página «Sin conexión». En desarrollo no se registra. */
export function PwaRegister() {
  useEffect(() => {
    // Quien abre una factura compartida no usa la aplicación: no se le instala nada.
    if (process.env.NODE_ENV !== 'production' || location.pathname.startsWith('/f/')) return
    navigator.serviceWorker?.register('/sw.js').catch(() => {})
  }, [])
  return null
}
