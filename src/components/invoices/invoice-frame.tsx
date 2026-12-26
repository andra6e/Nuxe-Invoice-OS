'use client'

import * as React from 'react'
import {
  DOCUMENT_FONT_PATH,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  renderInvoiceHtml,
  type DocumentState,
  type InvoiceDocument,
} from '@/lib/invoice-document'
import { cn } from '@/lib/utils'

/**
 * El documento tal como saldrá en PDF y PNG: la misma plantilla dentro de un iframe sin scripts,
 * escalado al ancho disponible.
 */
export function InvoiceFrame({
  document: doc,
  state,
  className,
}: {
  document: InvoiceDocument
  state: DocumentState
  className?: string
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const frame = React.useRef<HTMLIFrameElement>(null)
  const [scale, setScale] = React.useState(1)
  const [height, setHeight] = React.useState(PAGE_HEIGHT)
  const html = React.useMemo(() => renderInvoiceHtml(doc, { state, fontSrc: DOCUMENT_FONT_PATH }), [doc, state])

  React.useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry!.contentRect.width / PAGE_WIDTH))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const measure = React.useCallback(async () => {
    const inner = frame.current?.contentDocument
    if (!inner) return
    await inner.fonts?.ready
    const sheet = inner.querySelector<HTMLElement>('.sheet')
    if (sheet) setHeight(sheet.offsetHeight)
  }, [])

  return (
    <div ref={box} className={cn('w-full', className)}>
      <div
        className="mx-auto overflow-hidden rounded-[6px] bg-white shadow-pop ring-1 ring-border"
        style={{ width: PAGE_WIDTH * scale, height: height * scale }}
      >
        <iframe
          ref={frame}
          title={doc.number ? `Factura ${doc.number}` : 'Borrador de factura'}
          srcDoc={html}
          sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          onLoad={measure}
          className="origin-top-left border-0"
          style={{ width: PAGE_WIDTH, height, transform: `scale(${scale})` }}
        />
      </div>
    </div>
  )
}
