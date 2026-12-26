'use client'

import { BookOpenCheck, Check, Download, FileSpreadsheet } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/ui/panel'
import { useToast } from '@/components/ui/toast'
import { EXPORTS, type ExportParam } from '@/lib/exports'
import { pop } from '@/lib/motion'

type What = ExportParam | 'todo'

/** Descargas del período elegido. El aviso de listo sale cuando el archivo llegó, no al pulsar. */
export function ExportList({ query }: { query: string }) {
  const toast = useToast()
  const [busy, setBusy] = React.useState<string | null>(null)
  const [done, setDone] = React.useState<string | null>(null)

  async function download(what: What, format: 'csv' | 'xlsx') {
    const id = `${what}-${format}`
    setBusy(id)
    setDone(null)
    try {
      const res = await fetch(`/analytics/exports/file?${query}&que=${what}&formato=${format}`)
      if (!res.ok) throw new Error(res.status === 403 ? await res.text() : 'No se pudo preparar el archivo')
      const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? `${what}.${format}`
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      setDone(id)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo preparar el archivo')
    } finally {
      setBusy(null)
    }
  }

  const button = (what: What, format: 'csv' | 'xlsx', label: string, primary?: boolean) => {
    const id = `${what}-${format}`
    return (
      <Button
        size={primary ? 'md' : 'sm'}
        variant={primary ? 'primary' : 'secondary'}
        loading={busy === id}
        disabled={busy !== null && busy !== id}
        onClick={() => download(what, format)}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={done === id ? 'ok' : 'go'} {...pop}>
            {done === id ? <Check aria-hidden /> : <Download aria-hidden />}
          </motion.span>
        </AnimatePresence>
        {label}
      </Button>
    )
  }

  return (
    <>
      <Panel className="panel-tint rise relative flex flex-wrap items-center gap-4 px-5 py-4">
        <BookOpenCheck className="size-6 shrink-0 stroke-[1.6] text-accent" aria-hidden />
        <div className="min-w-0 flex-1 basis-52">
          <h2 className="text-[15px] font-medium text-fg">Libro completo para el contador</h2>
          <p className="text-xs text-muted">Un Excel con todas las hojas de abajo</p>
        </div>
        {button('todo', 'xlsx', 'Descargar Excel', true)}
      </Panel>
      <Panel className="overflow-hidden">
        <ul className="divide-y divide-border">
          {EXPORTS.map((e, i) => (
            <li
              key={e.key}
              className="rise flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3"
              style={{ ['--i' as string]: i + 1 }}
            >
              <FileSpreadsheet className="size-[18px] shrink-0 stroke-[1.6] text-muted" aria-hidden />
              <div className="min-w-0 flex-1 basis-44">
                <h3 className="text-[13px] font-medium text-fg">{e.label}</h3>
                <p className="text-xs text-muted">{e.hint}</p>
              </div>
              <div className="flex gap-2" role="group" aria-label={e.label}>
                {button(e.key, 'xlsx', 'Excel')}
                {button(e.key, 'csv', 'CSV')}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}
