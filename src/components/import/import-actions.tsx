'use client'

import { Download, Undo2 } from 'lucide-react'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { useRun } from '@/components/forms/use-run'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, FormError, Textarea } from '@/components/ui/field'
import { importReportCsv } from '@/lib/import'
import { nativePlugins, shareFile } from '@/lib/native'
import { revertImport } from '@/server/actions/imports'
import type { ImportReport } from '@/server/types'

export function downloadCsv(name: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const plugins = nativePlugins()
  if (plugins) return void shareFile(plugins, name, blob)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ImportActions({ report: r }: { report: ImportReport }) {
  const [open, setOpen] = React.useState(false)
  const [reason, setReason] = React.useState('')
  const [key] = useIdempotencyKey()
  const { run, pending, error } = useRun()
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => downloadCsv(`importacion-${r.created_at.slice(0, 10)}.csv`, importReportCsv(r))}>
        <Download aria-hidden /> Informe CSV
      </Button>
      {r.status === 'applied' && (
        <Button variant="danger" onClick={() => setOpen(true)}>
          <Undo2 aria-hidden /> Deshacer
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title="Deshacer la importación"
          description="Sus facturas, cobros y gastos quedan anulados y salen de las listas y los reportes. Las que estaban sin enviar se eliminan y los clientes que nadie más usa se archivan. Después puedes volver a importar los mismos archivos."
        >
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              run(
                () => revertImport(r.id!, reason, key),
                () => setOpen(false),
              )
            }}
          >
            <FormError message={error} />
            <Field label="Motivo" htmlFor="revert-import-reason">
              <Textarea
                id="revert-import-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={300}
                rows={3}
                autoFocus
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="danger" loading={pending} disabled={reason.trim().length < 3}>
                Deshacer importación
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
