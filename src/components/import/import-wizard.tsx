'use client'

import { Download, FileSpreadsheet, FileUp, Upload, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { useRun } from '@/components/forms/use-run'
import { Button } from '@/components/ui/button'
import { Field, FormError, Input, NativeSelect } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { Segmented } from '@/components/ui/segmented'
import {
  autoMap,
  guessKind,
  IMPORT_FIELDS,
  IMPORT_KINDS,
  KIND_FILE,
  KIND_NAME,
  MAX_IMPORT_ROWS,
  missingColumns,
  parseCsv,
  SOURCE_NAME,
  templateCsv,
  toImportRows,
  type DateOrder,
  type ImportKind,
  type ImportRow,
  type ImportSource,
  type Mapping,
} from '@/lib/import'
import { runImport, type ImportInput } from '@/server/actions/imports'
import type { ImportReport as Report } from '@/server/types'
import { downloadCsv } from './import-actions'
import { ImportReport } from './import-report'

type LoadedFile = { id: number; name: string; csv: ReturnType<typeof parseCsv>; kind: ImportKind; map: Mapping }

/** Excel en español guarda a veces en Windows-1252: si no es UTF-8 válido, se lee así. */
async function readText(file: File) {
  const bytes = await file.arrayBuffer()
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

let nextId = 1

export function ImportWizard({ businesses }: { businesses: { id: string; name: string }[] }) {
  const router = useRouter()
  const [business, setBusiness] = React.useState(businesses.length === 1 ? businesses[0]!.id : '')
  const [source, setSource] = React.useState<ImportSource | ''>('')
  const [label, setLabel] = React.useState('')
  const [order, setOrder] = React.useState<DateOrder>('dmy')
  const [files, setFiles] = React.useState<LoadedFile[]>([])
  const [preview, setPreview] = React.useState<Report | null>(null)
  const [key, renewKey] = useIdempotencyKey()
  const { run, pending, error, setError } = useRun()
  const input = React.useRef<HTMLInputElement>(null)
  const result = React.useRef<HTMLDivElement>(null)

  // Cualquier cambio deja sin valor la vista previa: se importa solo lo que se ha visto.
  function change(fn: () => void) {
    fn()
    setPreview(null)
    setError(null)
  }

  async function add(list: FileList) {
    const loaded: LoadedFile[] = []
    for (const file of list) {
      try {
        const csv = parseCsv(await readText(file))
        if (csv.rows.length === 0) throw new Error('no tiene filas')
        const kind = guessKind(file.name, csv.headers)
        loaded.push({ id: nextId++, name: file.name, csv, kind, map: autoMap(kind, csv.headers) })
      } catch (e) {
        setError(`«${file.name}» no se pudo leer: ${(e as Error).message}`)
      }
    }
    if (loaded.length) {
      setFiles((f) => [...f, ...loaded])
      setPreview(null)
    }
    if (input.current) input.current.value = ''
  }

  const update = (id: number, patch: Partial<LoadedFile>) =>
    change(() => setFiles((all) => all.map((f) => (f.id === id ? { ...f, ...patch } : f))))

  function build(): ImportInput {
    const rows: Partial<Record<ImportKind, ImportRow[]>> = {}
    for (const f of files) rows[f.kind] = [...(rows[f.kind] ?? []), ...toImportRows(f.kind, f.csv, f.map, order)]
    return {
      business_id: business,
      source: source as ImportSource,
      label:
        label.trim() || `${SOURCE_NAME[source as ImportSource]}: ${files.map((f) => f.name).join(', ')}`.slice(0, 120),
      rows,
    }
  }

  const total = files.reduce((n, f) => n + f.csv.rows.length, 0)
  const incomplete = files.some((f) => missingColumns(f.kind, f.map).length > 0)
  const ready = business && source && files.length > 0 && !incomplete && total <= MAX_IMPORT_ROWS

  function check() {
    const data = build()
    if (new Blob([JSON.stringify(data)]).size > 3_500_000) return setError('Los archivos pesan demasiado: divídelos')
    run(
      () => runImport(data, null),
      (r) => {
        setPreview(r)
        requestAnimationFrame(() => result.current?.focus())
      },
    )
  }

  const entering = preview ? IMPORT_KINDS.reduce((n, k) => n + (preview.counts[k]?.imported ?? 0), 0) : 0

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          icon={<Upload />}
          title="Importar datos"
          description="Clientes, facturas, cobros y gastos desde archivos CSV. Primero ves el resultado; lo que ya está no se cambia."
        />
        <div className="space-y-4 px-5 pb-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Negocio" htmlFor="import-business">
              <NativeSelect
                id="import-business"
                value={business}
                onChange={(e) => change(() => setBusiness(e.target.value))}
              >
                <option value="">Elige uno</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="De dónde vienen" htmlFor="import-source">
              <NativeSelect
                id="import-source"
                value={source}
                onChange={(e) => change(() => setSource(e.target.value as ImportSource))}
              >
                <option value="">Elige uno</option>
                {Object.entries(SOURCE_NAME).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Nombre (opcional)" htmlFor="import-label">
              <Input
                id="import-label"
                value={label}
                onChange={(e) => change(() => setLabel(e.target.value))}
                maxLength={120}
                placeholder="Historial 2025–2026"
              />
            </Field>
          </div>

          <div>
            <input
              ref={input}
              id="import-files"
              type="file"
              accept=".csv,text/csv"
              multiple
              aria-label="Archivos CSV"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => e.target.files?.length && void add(e.target.files)}
            />
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (e.dataTransfer.files.length) void add(e.dataTransfer.files)
              }}
              disabled={pending}
              className="flex w-full flex-col items-center gap-1 rounded-xl border border-dashed border-border-strong px-4 py-6 text-center transition-colors hover:border-accent/50 hover:bg-surface-2/60"
            >
              <FileUp className="size-5 text-muted" aria-hidden />
              <span className="text-[13px] font-medium text-fg">Elige los archivos CSV o suéltalos aquí</span>
              <span className="text-xs text-muted">
                Puedes añadir varios a la vez, hasta {MAX_IMPORT_ROWS} filas en total.
              </span>
            </button>
          </div>

          {files.map((f) => (
            <FileCard
              key={f.id}
              file={f}
              onKind={(kind) => update(f.id, { kind, map: autoMap(kind, f.csv.headers) })}
              onMap={(map) => update(f.id, { map })}
              onRemove={() => change(() => setFiles((all) => all.filter((x) => x.id !== f.id)))}
            />
          ))}

          {files.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted">
              <span>Fechas como 05/02/2026:</span>
              <Segmented
                label="Orden del día y el mes"
                value={order}
                onChange={(v) => change(() => setOrder(v))}
                options={[
                  { value: 'dmy', label: 'Día/mes' },
                  { value: 'mdy', label: 'Mes/día' },
                ]}
              />
            </div>
          )}
          {total > MAX_IMPORT_ROWS && (
            <FormError message={`Hay ${total} filas y el máximo es ${MAX_IMPORT_ROWS}: importa en varias partes.`} />
          )}
          <FormError message={error} />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={preview ? 'secondary' : 'primary'}
              disabled={!ready}
              loading={pending && !preview}
              onClick={check}
            >
              Ver qué pasará
            </Button>
            <details className="text-[13px] text-muted">
              <summary className="cursor-pointer rounded-[10px] px-2 py-1.5 hover:text-fg">Plantillas</summary>
              <div className="mt-2 flex flex-wrap gap-2">
                {IMPORT_KINDS.map((k) => (
                  <Button
                    key={k}
                    size="sm"
                    onClick={() => downloadCsv(`plantilla-${KIND_FILE[k]}.csv`, templateCsv(k))}
                  >
                    <Download aria-hidden /> {KIND_NAME[k]}
                  </Button>
                ))}
              </div>
            </details>
          </div>
        </div>
      </Panel>

      {preview && (
        <div ref={result} tabIndex={-1} className="space-y-4 outline-none" aria-label="Vista previa de la importación">
          <ImportReport report={preview} />
          <Panel className="flex flex-wrap items-center gap-3 px-5 py-4">
            <p className="min-w-0 flex-1 basis-60 text-[13px] text-muted">
              {entering === 0
                ? 'No hay nada nuevo que importar.'
                : 'Todavía no se ha guardado nada. Si después ves un error, la importación se puede deshacer entera.'}
            </p>
            <Button
              variant="primary"
              disabled={entering === 0}
              loading={pending}
              onClick={() =>
                run(
                  () => runImport(build(), key),
                  (r) => {
                    renewKey()
                    router.push(`/settings/import/${r.id}`)
                  },
                )
              }
            >
              Importar {entering} {entering === 1 ? 'fila' : 'filas'}
            </Button>
          </Panel>
        </div>
      )}
    </div>
  )
}

function FileCard({
  file: f,
  onKind,
  onMap,
  onRemove,
}: {
  file: LoadedFile
  onKind: (k: ImportKind) => void
  onMap: (m: Mapping) => void
  onRemove: () => void
}) {
  const missing = missingColumns(f.kind, f.map)
  const unused = f.csv.headers.filter((_, i) => !Object.values(f.map).includes(i))
  return (
    <div className="rounded-xl border border-border bg-surface-2/40 p-3.5">
      <div className="flex flex-wrap items-center gap-3">
        <FileSpreadsheet className="size-5 shrink-0 text-muted" aria-hidden />
        <div className="min-w-0 flex-1 basis-40">
          <p className="truncate text-[13px] font-medium text-fg">{f.name}</p>
          <p className="text-xs text-muted">
            {f.csv.rows.length} {f.csv.rows.length === 1 ? 'fila' : 'filas'}
          </p>
        </div>
        <NativeSelect
          aria-label={`Qué contiene ${f.name}`}
          className="w-44"
          value={f.kind}
          onChange={(e) => onKind(e.target.value as ImportKind)}
        >
          {IMPORT_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_NAME[k]}
            </option>
          ))}
        </NativeSelect>
        <Button size="icon-sm" variant="ghost" aria-label={`Quitar ${f.name}`} onClick={onRemove}>
          <X />
        </Button>
      </div>
      {missing.length > 0 && (
        <p role="alert" className="mt-2 text-xs text-danger">
          Falta elegir la columna de: {missing.join(', ')}
        </p>
      )}
      <details className="mt-2" open={missing.length > 0 || undefined}>
        <summary className="cursor-pointer text-xs text-muted hover:text-fg">
          Columnas{unused.length > 0 && ` · sin usar: ${unused.join(', ')}`}
        </summary>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {IMPORT_FIELDS[f.kind].map((field) => {
            const at = f.map[field.key]
            const id = `map-${f.id}-${field.key}`
            const sample = at === undefined ? '' : f.csv.rows.find((r) => r.cells[at]?.trim())?.cells[at]
            return (
              <Field
                key={field.key}
                label={field.required ? `${field.label} (obligatoria)` : field.label}
                htmlFor={id}
                hint={sample ? <span className="block truncate">Ej.: {sample}</span> : undefined}
              >
                <NativeSelect
                  id={id}
                  value={at ?? ''}
                  onChange={(e) => {
                    const next = { ...f.map }
                    if (e.target.value === '') delete next[field.key]
                    else next[field.key] = Number(e.target.value)
                    onMap(next)
                  }}
                >
                  <option value="">No está en el archivo</option>
                  {f.csv.headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Columna ${i + 1}`}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )
          })}
        </div>
      </details>
    </div>
  )
}
