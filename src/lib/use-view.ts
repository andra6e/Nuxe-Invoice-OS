'use client'

import * as React from 'react'

export type View = 'chart' | 'table'

const KEY = 'vista:'
const EVENT = 'vista'
const subscribe = (notify: () => void) => {
  window.addEventListener(EVENT, notify)
  window.addEventListener('storage', notify)
  return () => {
    window.removeEventListener(EVENT, notify)
    window.removeEventListener('storage', notify)
  }
}
const read = (id: string): View => {
  try {
    return localStorage.getItem(KEY + id) === 'table' ? 'table' : 'chart'
  } catch {
    return 'chart' // Almacenamiento bloqueado: siempre gráfico.
  }
}

/** Gráfico o tabla en un panel. Se recuerda por panel en este navegador; de entrada, gráfico. */
export function useView(id: string): [View, (view: View) => void] {
  const view = React.useSyncExternalStore(
    subscribe,
    () => read(id),
    () => 'chart' as const,
  )
  const set = React.useCallback(
    (next: View) => {
      try {
        if (next === 'table') localStorage.setItem(KEY + id, next)
        else localStorage.removeItem(KEY + id)
      } catch {}
      window.dispatchEvent(new Event(EVENT))
    },
    [id],
  )
  return [view, set]
}
