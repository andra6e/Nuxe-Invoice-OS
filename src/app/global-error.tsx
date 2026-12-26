'use client'

import './globals.css'

/** Último recurso: el fallo está en el marco de la página, así que no se usa ningún componente suyo. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es" data-theme="dark">
      <body className="grid min-h-dvh place-items-center px-4 text-center">
        <title>Error · Sistema Financiero</title>
        <main>
          <h1 className="text-lg font-medium text-fg">No se pudo abrir la aplicación</h1>
          <p className="mt-1 text-[13px] text-muted">
            Puede ser la conexión o un fallo temporal. Tus datos no se modificaron.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-[10px] bg-accent px-4 py-2 text-[13px] font-medium text-accent-fg"
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  )
}
