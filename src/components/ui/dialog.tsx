'use client'

import { X } from 'lucide-react'
import { Dialog as D } from 'radix-ui'
import * as React from 'react'
import { cn } from '@/lib/utils'

export const Dialog = D.Root
export const DialogTrigger = D.Trigger
export const DialogClose = D.Close

export function DialogContent({
  title,
  description,
  className,
  children,
  ...props
}: React.ComponentProps<typeof D.Content> & { title: React.ReactNode; description?: React.ReactNode }) {
  useEscapeClosesListFirst()
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-black/55 data-[state=open]:animate-[dlg-fade_160ms_ease-out] data-[state=closed]:animate-[dlg-fade-out_140ms_forwards]" />
      <D.Content
        className={cn(
          'fixed z-50 flex max-h-[min(90dvh,760px)] flex-col overflow-hidden border border-border bg-surface shadow-pop outline-none',
          // Móvil: hoja inferior. Escritorio: modal centrado.
          'inset-x-0 bottom-0 rounded-t-[18px] pb-[env(safe-area-inset-bottom)] sm:pb-0 data-[state=open]:animate-[dlg-sheet_260ms_var(--ease-out)] data-[state=closed]:animate-[dlg-sheet-out_160ms_var(--ease-in-out)_forwards]',
          'sm:inset-x-auto sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:w-[calc(100vw-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[16px] sm:data-[state=open]:animate-[dlg-pop_200ms_var(--ease-out)] sm:data-[state=closed]:animate-[dlg-pop-out_140ms_var(--ease-in-out)_forwards]',
          className,
        )}
        {...props}
      >
        <ExitGhost />
        <div className="flex items-start gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 flex-1">
            <D.Title className="text-[15px] font-medium text-fg">{title}</D.Title>
            {description ? (
              <D.Description className="mt-0.5 text-[13px] text-muted">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{typeof title === 'string' ? title : 'Diálogo'}</D.Description>
            )}
          </div>
          <D.Close
            className="-mr-1 grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </D.Close>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </D.Content>
    </D.Portal>
  )
}

/**
 * Muchos diálogos se desmontan al cerrarse (`{abierto && <Dialog open>}`) y desaparecerían de golpe. Al desmontarse
 * todavía abiertos, una copia inerte de la hoja y del fondo hace la salida y se quita sola.
 */
function ExitGhost() {
  const mark = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    const content = mark.current?.parentElement
    return () => {
      if (!content?.isConnected || content.dataset.state !== 'open') return
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const overlay = content.previousElementSibling
      for (const el of [overlay, content]) {
        if (!(el instanceof HTMLElement)) continue
        const ghost = el.cloneNode(true) as HTMLElement
        ghost.dataset.state = 'closed'
        ghost.inert = true
        ghost.setAttribute('aria-hidden', 'true')
        for (const n of [ghost, ...ghost.querySelectorAll('[id]')]) n.removeAttribute('id')
        ghost.removeAttribute('role')
        document.body.append(ghost)
        setTimeout(() => ghost.remove(), 170)
      }
    }
  }, [])
  return <span ref={mark} hidden />
}

/**
 * Con una lista desplegada, Escape cierra la lista y no el diálogo. Radix escucha en `document` y anularía la tecla:
 * aquí no le llega, y el navegador cierra la lista como siempre.
 */
function useEscapeClosesListFirst() {
  React.useEffect(() => {
    if (!CSS.supports('selector(select:open)')) return
    const stop = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && document.querySelector('select:open')) e.stopPropagation()
    }
    window.addEventListener('keydown', stop, true)
    return () => window.removeEventListener('keydown', stop, true)
  }, [])
}

export function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)} {...props} />
}
