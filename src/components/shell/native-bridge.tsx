'use client'

import * as React from 'react'
import { clearShared, deepLinkPath, fileNameFrom, nativePlugins, shareFile, type NativePlugins } from '@/lib/native'

/**
 * Puente con la app iOS; solo se monta dentro de ella. Resuelve en un único sitio lo que la web hace
 * con descargas y pestañas nuevas, que ahí no existen, y abre los enlaces que llegan a la app.
 */
export function NativeBridge() {
  const [status, setStatus] = React.useState<{ text: string; error?: boolean } | null>(null)

  React.useEffect(() => {
    const plugins = nativePlugins()
    if (!plugins) return
    clearShared(plugins)

    // El reloj y la batería se leen sobre el tema elegido, que puede no ser el del teléfono.
    const root = document.documentElement
    const paintBars = () => {
      const style = root.dataset.theme === 'light' ? 'LIGHT' : root.dataset.theme === 'system' ? 'DEFAULT' : 'DARK'
      plugins.SystemBars.setStyle({ style }).catch(() => {})
    }
    paintBars()
    const theme = new MutationObserver(paintBars)
    theme.observe(root, { attributeFilter: ['data-theme'] })

    const listener = plugins.App.addListener('appUrlOpen', ({ url }) => {
      const path = deepLinkPath(url, location.origin)
      if (path) location.assign(path)
    })

    let busy = false
    let timer = 0
    const onClick = async (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a')
      if (e.defaultPrevented || !link || link.origin !== location.origin) return
      const task = link.hasAttribute('download') ? download : link.target === '_blank' ? openFile : null
      if (!task) return
      e.preventDefault()
      if (busy) return
      busy = true
      clearTimeout(timer)
      setStatus({ text: 'Preparando el archivo…' })
      try {
        await task(plugins, link.href)
        setStatus(null)
      } catch {
        setStatus({ text: 'No se pudo abrir el archivo. Inténtalo de nuevo.', error: true })
        timer = window.setTimeout(() => setStatus(null), 5000)
      }
      busy = false
    }
    // En window y al subir: antes se cierran los menús desde los que se descarga.
    window.addEventListener('click', onClick)

    return () => {
      window.removeEventListener('click', onClick)
      theme.disconnect()
      clearTimeout(timer)
      Promise.resolve(listener).then((l) => l.remove())
    }
  }, [])

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-1/2 z-[70] flex justify-center px-4">
      {status && (
        <p
          role={status.error ? 'alert' : 'status'}
          className="rounded-xl border border-border bg-surface-3 px-3.5 py-2.5 text-[13px] text-fg shadow-pop"
        >
          {status.text}
        </p>
      )}
    </div>
  )
}

async function download(plugins: NativePlugins, href: string) {
  const res = await fetch(href, { cache: 'no-store' })
  // Una sesión caducada responde con la página de acceso: eso no es el archivo.
  if (!res.ok || res.redirected) throw new Error('archivo')
  const name = fileNameFrom(res.headers.get('content-disposition'), 'archivo')
  await shareFile(plugins, name, await res.blob())
}

/** Comprobantes: el enlace firmado se abre en el navegador, que no tiene la sesión de la app. */
async function openFile(_plugins: NativePlugins, href: string) {
  const res = await fetch(href, { cache: 'no-store', headers: { Accept: 'application/json' } })
  if (!res.ok || res.redirected) throw new Error('archivo')
  location.assign(((await res.json()) as { url: string }).url)
}
