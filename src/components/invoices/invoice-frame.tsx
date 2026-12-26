'use client'

import { ChevronLeft, ChevronRight, Printer } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  DOCUMENT_FONT_PATH,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  PREVIEW_GAP,
  renderInvoiceHtml,
  type DocumentPayment,
  type DocumentState,
  type InvoiceDocument,
} from '@/lib/invoice-document'
import { paginateDocument } from '@/lib/paginate-document'
import { cn } from '@/lib/utils'

/**
 * El documento tal como saldrá en PDF: la misma plantilla y el mismo reparto en páginas, dentro de un iframe
 * sin scripts y escalado al ancho disponible. Con varias páginas se ven todas y se puede saltar entre ellas.
 */
export function InvoiceFrame({
  document: doc,
  state,
  payment,
  className,
  scrollClassName,
}: {
  document: InvoiceDocument
  state: DocumentState
  payment: DocumentPayment
  className?: string
  /** Alto máximo de las páginas cuando la vista previa acompaña a un formulario. */
  scrollClassName?: string
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const frame = React.useRef<HTMLIFrameElement>(null)
  const [scale, setScale] = React.useState(1)
  const [count, setCount] = React.useState(1)
  const [current, setCurrent] = React.useState(1)
  const { paid, balance } = payment
  const html = React.useMemo(
    () => renderInvoiceHtml(doc, { state, payment: { paid, balance }, fontSrc: DOCUMENT_FONT_PATH, preview: true }),
    [doc, state, paid, balance],
  )

  const paginate = React.useCallback(async () => {
    const inner = frame.current?.contentDocument
    const flow = inner?.getElementById('flow')
    if (!inner || !flow || flow.hidden || inner.readyState !== 'complete') return
    // La fuente decide dónde corta cada renglón: sin ella las páginas no coincidirían con el PDF.
    await Promise.all([...inner.fonts].map((font) => font.load().catch(() => null)))
    if (frame.current?.contentDocument !== inner) return
    // Oculta (el editor en el móvil) todo mide 0 y no se puede repartir: se hace al mostrarla.
    if (!inner.documentElement.getBoundingClientRect().width) return
    if (!flow.hidden) setCount(paginateDocument(inner))
  }, [])

  React.useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width } = entry!.contentRect
      if (!width) return
      setScale(Math.min(1, width / PAGE_WIDTH))
      void paginate()
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [paginate])

  // Al abrir la página directamente, el iframe llega en el HTML y termina de cargar antes de que React
  // escuche su `onLoad`: aquí se atiende ese caso.
  React.useEffect(() => void paginate(), [paginate])

  const pageTop = (page: number) => (page - 1) * (PAGE_HEIGHT + PREVIEW_GAP) * scale
  const height = count * PAGE_HEIGHT + (count - 1) * PREVIEW_GAP

  // Página que ocupa el centro de lo visible, tanto si se desplaza la ventana como el propio recuadro.
  React.useEffect(() => {
    const element = box.current
    if (!element || count < 2) return
    const update = () => {
      const view = element.getBoundingClientRect()
      const middle = (Math.max(view.top, 0) + Math.min(view.bottom, window.innerHeight)) / 2
      const offset = middle - view.top + element.scrollTop
      setCurrent(Math.min(count, Math.max(1, Math.floor(offset / ((PAGE_HEIGHT + PREVIEW_GAP) * scale)) + 1)))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    element.addEventListener('scroll', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      element.removeEventListener('scroll', update)
    }
  }, [count, scale])

  function goTo(page: number) {
    const element = box.current
    if (!element) return
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior = smooth ? 'smooth' : 'auto'
    if (element.scrollHeight > element.clientHeight + 1) element.scrollTo({ top: pageTop(page), behavior })
    else window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top + pageTop(page) - 88, behavior })
  }

  const shown = Math.min(current, count)

  return (
    <div className={cn('w-full', className)}>
      <div
        className="mx-auto mb-2 flex h-8 items-center justify-between gap-2 text-xs text-muted"
        style={{ maxWidth: PAGE_WIDTH }}
      >
        {count > 1 ? (
          <nav aria-label="Páginas de la factura" className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Página anterior"
              disabled={shown <= 1}
              onClick={() => goTo(shown - 1)}
            >
              <ChevronLeft />
            </Button>
            <span className="num" aria-live="polite">
              Página {shown} de {count}
            </span>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Página siguiente"
              disabled={shown >= count}
              onClick={() => goTo(shown + 1)}
            >
              <ChevronRight />
            </Button>
          </nav>
        ) : (
          <span>1 página</span>
        )}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="in-data-native:hidden"
          onClick={() => frame.current?.contentWindow?.print()}
        >
          <Printer /> Imprimir
        </Button>
      </div>
      <div
        ref={box}
        className={cn('w-full overflow-x-hidden', scrollClassName)}
        // Con desplazamiento propio, también se recorre con el teclado.
        {...(scrollClassName && { tabIndex: 0, role: 'region', 'aria-label': 'Vista previa de la factura' })}
      >
        <div className="mx-auto" style={{ width: PAGE_WIDTH * scale, height: height * scale }}>
          <iframe
            ref={frame}
            title={doc.number ? `Factura ${doc.number}` : 'Borrador de factura'}
            srcDoc={html}
            sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-modals"
            onLoad={paginate}
            className="block origin-top-left border-0"
            // Con otro esquema de color que el documento, el navegador pinta de blanco el hueco entre páginas.
            style={{ width: PAGE_WIDTH, height, transform: `scale(${scale})`, colorScheme: 'light' }}
          />
        </div>
      </div>
    </div>
  )
}
