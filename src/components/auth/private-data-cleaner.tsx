'use client'

import { useEffect } from 'react'

/**
 * Se monta en /login (X19): al cerrar o caducar la sesión no queda nada de la persona anterior en el dispositivo.
 * Vacía las cachés y el almacenamiento, y si se llegó sin recargar repite la carga: así desaparecen también las
 * pantallas que el enrutador guarda en memoria y «Atrás» no puede mostrarlas.
 */
export function PrivateDataCleaner() {
  useEffect(() => {
    void (async () => {
      try {
        localStorage.clear()
        sessionStorage.clear()
        if ('caches' in window) await Promise.all((await caches.keys()).map((key) => caches.delete(key)))
        // La página «Sin conexión» es pública y no lleva datos: se repone.
        navigator.serviceWorker?.controller?.postMessage('offline')
      } catch {
        // Almacenamiento bloqueado por el navegador: no hay nada que limpiar.
      }
      const [entry] = performance.getEntriesByType('navigation')
      if (entry && new URL(entry.name).pathname !== location.pathname) location.replace(location.href)
    })()
  }, [])
  return null
}
