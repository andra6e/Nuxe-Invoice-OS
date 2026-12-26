'use client'

import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Ellipsis,
  GripVertical,
  Link2,
  Plus,
  Trash2,
  Undo2,
} from 'lucide-react'
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react'
import * as React from 'react'
import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Collapse } from '@/components/ui/collapse'
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from '@/components/ui/dropdown'
import { Field, fieldAria, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatMoney } from '@/lib/format'
import { insertAt, removeAt, swapAt } from '@/lib/open-rows'
import type { InvoiceDraftInput } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import type { InvoiceClientOption, InvoiceOptions } from '@/server/types'

type Line = InvoiceDraftInput['items'][number]
type Form = UseFormReturn<InvoiceDraftInput>
type LineErrors = Partial<Record<keyof Line, { message?: string }>>

const ITEM_TYPE_LABEL = {
  service: 'Servicio',
  expense_reimbursement: 'Reembolso de gasto',
  other: 'Otro',
} as const

export const emptyLine = (): Line => ({
  end_client_id: '',
  service_id: '',
  item_type: 'service',
  description: '',
  quantity: '1',
  unit_price: '',
  line_discount: '',
  drive_url: '',
  notes: '',
  service_period_start: '',
  service_period_end: '',
})

/**
 * Líneas de la factura como filas compactas: número, servicio, descripción, cantidad × precio e importe. Una fila se
 * despliega para editarla; plegada conserva todo lo escrito, porque los valores viven en el formulario.
 */
export function InvoiceLines({
  form,
  values,
  totals,
  subtotal,
  client,
  services,
  currency,
  decimals,
}: {
  form: Form
  values: Line[]
  /** Importe de cada línea; null si está incompleta. */
  totals: (string | null)[]
  subtotal: string
  client: InvoiceClientOption | undefined
  services: InvoiceOptions['services']
  currency: string
  decimals: number
}) {
  const items = useFieldArray({ control: form.control, name: 'items' })
  const errors = form.formState.errors.items
  const [open, setOpen] = React.useState<ReadonlySet<number>>(
    () => new Set(values.length === 1 && !values[0]!.description ? [0] : []),
  )
  const [removed, setRemoved] = React.useState<{ index: number; line: Line } | null>(null)
  const list = React.useRef<HTMLElement>(null)
  const count = items.fields.length

  // Al fallar el guardado se despliegan las líneas con error: ninguna queda escondida.
  const submits = form.formState.submitCount
  const [seen, setSeen] = React.useState(submits)
  if (submits !== seen) {
    setSeen(submits)
    const wrong = items.fields.flatMap((_, i) => (errors?.[i] ? [i] : []))
    if (wrong.length > 0) setOpen(new Set([...open, ...wrong]))
  }

  React.useEffect(() => {
    if (!removed) return
    const t = setTimeout(() => setRemoved(null), 8000)
    return () => clearTimeout(t)
  }, [removed])

  /** El cursor queda listo para escribir en la línea nueva. */
  const focusLine = (index: number) =>
    requestAnimationFrame(() =>
      list.current?.querySelector<HTMLElement>(`#it-${index}-service`)?.focus({ preventScroll: false }),
    )

  function add() {
    // Las demás se pliegan: se trabaja en una a la vez.
    setOpen(new Set([count]))
    items.append(emptyLine(), { shouldFocus: false })
    focusLine(count)
  }
  function duplicate(i: number) {
    setOpen(insertAt(open, i + 1))
    items.insert(i + 1, { ...form.getValues(`items.${i}`) }, { shouldFocus: false })
  }
  function remove(i: number) {
    setRemoved({ index: i, line: { ...form.getValues(`items.${i}`) } })
    setOpen(removeAt(open, i))
    items.remove(i)
  }
  function undo() {
    if (!removed) return
    const index = Math.min(removed.index, count)
    setOpen(insertAt(open, index, false))
    items.insert(index, removed.line, { shouldFocus: false })
    setRemoved(null)
  }
  function swap(i: number) {
    if (i < 0 || i + 1 >= count) return
    setOpen(swapAt(open, i))
    items.move(i, i + 1)
  }
  const toggle = (i: number) => {
    const next = new Set(open)
    if (!next.delete(i)) next.add(i)
    setOpen(next)
  }

  const ids = items.fields.map((f) => f.id)
  const allOpen = count > 0 && open.size >= count

  return (
    <Panel ref={list} className="overflow-hidden">
      <PanelHeader
        title={
          <>
            Líneas <span className="num ml-1 text-xs font-normal text-muted">{count}</span>
          </>
        }
        actions={
          count > 1 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setOpen(new Set(allOpen ? [] : ids.map((_, i) => i)))}
            >
              {allOpen ? <ChevronsDownUp aria-hidden /> : <ChevronsUpDown aria-hidden />}
              <span className="max-sm:sr-only">{allOpen ? 'Plegar todas' : 'Desplegar todas'}</span>
            </Button>
          )
        }
      />
      <Reorder.Group
        as="ol"
        axis="y"
        values={ids}
        // Arrastrar intercambia siempre dos vecinas: basta con encontrar la primera que cambió de lugar.
        onReorder={(next: string[]) => swap(next.findIndex((id, i) => id !== ids[i]))}
        className="border-t border-border"
      >
        <AnimatePresence initial={false}>
          {items.fields.map((field, i) => (
            <Row
              key={field.id}
              id={field.id}
              index={i}
              last={i === count - 1}
              line={values[i] ?? field}
              total={totals[i] ?? null}
              errors={errors?.[i] as LineErrors | undefined}
              open={open.has(i)}
              onToggle={() => toggle(i)}
              onDuplicate={() => duplicate(i)}
              onRemove={() => remove(i)}
              onUp={() => swap(i - 1)}
              onDown={() => swap(i)}
              form={form}
              client={client}
              services={services}
              currency={currency}
              decimals={decimals}
            />
          ))}
        </AnimatePresence>
      </Reorder.Group>
      {count === 0 && <p className="px-5 py-6 text-center text-[13px] text-muted">Agrega la primera línea.</p>}
      <div className="flex flex-wrap items-center gap-2 px-5 py-3">
        <Button type="button" variant="secondary" onClick={add} disabled={count >= 200}>
          <Plus /> Agregar línea
        </Button>
        <AnimatePresence>
          {removed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status">
              <Button type="button" variant="ghost" onClick={undo}>
                <Undo2 /> Recuperar la línea quitada
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        <p className="num ml-auto text-[13px] text-muted">
          Subtotal <strong className="font-semibold text-fg">{formatMoney(subtotal, currency)}</strong>
        </p>
      </div>
    </Panel>
  )
}

function Row({
  id,
  index: i,
  last,
  line,
  total,
  errors: le,
  open,
  onToggle,
  onDuplicate,
  onRemove,
  onUp,
  onDown,
  form,
  client,
  services,
  currency,
  decimals,
}: {
  id: string
  index: number
  last: boolean
  line: Line
  total: string | null
  errors: LineErrors | undefined
  open: boolean
  onToggle: () => void
  onDuplicate: () => void
  onRemove: () => void
  onUp: () => void
  onDown: () => void
  form: Form
  client: InvoiceClientOption | undefined
  services: InvoiceOptions['services']
  currency: string
  decimals: number
}) {
  const drag = useDragControls()
  const service = services.find((s) => s.id === line.service_id)
  const endClient = client?.end_clients.find((c) => c.id === line.end_client_id)?.name
  // Sin servicio elegido manda el cliente final; la palabra «Servicio» repetida en cada fila no dice nada.
  const plain = !service && line.item_type === 'service'
  const name = service?.name ?? (plain && endClient ? endClient : ITEM_TYPE_LABEL[line.item_type])
  const text = [endClient, line.description].filter((x) => x && x !== name).join(' · ')
  const problem = le ? (Object.values(le).find((x) => x?.message)?.message ?? 'Revisa esta línea') : null
  const number = String(i + 1).padStart(2, '0')
  const price = Number(line.unit_price)
  const amount = line.unit_price && Number.isFinite(price) ? formatMoney(line.unit_price, currency) : 'sin precio'
  const detail = `${line.quantity || '0'} × ${amount}`

  return (
    <Reorder.Item
      as="li"
      value={id}
      layout="position"
      dragListener={false}
      dragControls={drag}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12, transition: { duration: 0.12 } }}
      whileDrag={{ scale: 1.01, zIndex: 10, boxShadow: '0 12px 32px rgb(0 0 0 / 0.35)' }}
      className={cn(
        'relative border-b border-border bg-surface',
        problem && 'shadow-[inset_2px_0_0_var(--danger)]',
        open && 'bg-surface-2/30',
      )}
    >
      <div className="flex items-center gap-1 pr-2 pl-1.5">
        <span
          aria-hidden
          onPointerDown={(e) => drag.start(e)}
          className="grid h-10 w-6 shrink-0 cursor-grab touch-none place-items-center text-subtle transition-colors hover:text-fg active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`line-${id}`}
          onClick={onToggle}
          className="grid min-h-11 min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg py-1.5 text-left text-[13px] sm:grid-cols-[auto_minmax(0,9rem)_minmax(0,1fr)_auto_minmax(4.5rem,auto)]"
        >
          <span className="num text-xs text-subtle max-sm:row-span-2 max-sm:self-start max-sm:pt-0.5">
            <span className="sr-only">Línea </span>
            {number}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 font-medium text-fg">
            <span className="truncate">{name}</span>
            {line.drive_url && <Link2 className="size-3.5 shrink-0 text-accent" aria-label="Con enlace de entrega" />}
          </span>
          <span className="num text-right font-medium whitespace-nowrap text-fg sm:order-last">
            {total ? formatMoney(total, currency) : '—'}
          </span>
          <span className={cn('truncate max-sm:col-start-2 max-sm:text-xs', problem ? 'text-danger' : 'text-muted')}>
            {problem ?? (text || (line.description ? '' : 'Sin descripción'))}
          </span>
          <span className="num text-xs whitespace-nowrap text-muted max-sm:text-right">{detail}</span>
        </button>
        <Dropdown>
          <DropdownTrigger asChild>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={`Opciones de la línea ${i + 1}`}>
              <Ellipsis />
            </Button>
          </DropdownTrigger>
          <DropdownContent align="end">
            <DropdownItem onSelect={onDuplicate}>
              <Copy aria-hidden /> Duplicar
            </DropdownItem>
            <DropdownItem onSelect={onUp} disabled={i === 0}>
              <ArrowUp aria-hidden /> Subir
            </DropdownItem>
            <DropdownItem onSelect={onDown} disabled={last}>
              <ArrowDown aria-hidden /> Bajar
            </DropdownItem>
            <DropdownItem onSelect={onRemove} className="text-danger">
              <Trash2 aria-hidden /> Quitar
            </DropdownItem>
          </DropdownContent>
        </Dropdown>
        <ChevronDown
          aria-hidden
          className={cn(
            'pointer-events-none size-4 text-subtle transition-transform duration-200 max-sm:hidden',
            open && 'rotate-180',
          )}
        />
      </div>
      <Collapse open={open} id={`line-${id}`}>
        <LineFields
          index={i}
          line={line}
          errors={le}
          form={form}
          client={client}
          services={services}
          currency={currency}
          decimals={decimals}
        />
      </Collapse>
    </Reorder.Item>
  )
}

function LineFields({
  index: i,
  line,
  errors: le,
  form,
  client,
  services,
  currency,
  decimals,
}: {
  index: number
  line: Line
  errors: LineErrors | undefined
  form: Form
  client: InvoiceClientOption | undefined
  services: InvoiceOptions['services']
  currency: string
  decimals: number
}) {
  const agency = client?.client_type === 'agency'

  function pickService(id: string) {
    form.setValue(`items.${i}.service_id`, id, { shouldDirty: true })
    const service = services.find((s) => s.id === id)
    if (!service) return
    const now = form.getValues(`items.${i}`)
    if (!now.description) form.setValue(`items.${i}.description`, service.name, { shouldDirty: true })
    // El precio sugerido solo se propone en su propia moneda: no se convierte.
    if (!now.unit_price && service.default_price !== null && service.currency === currency) {
      form.setValue(`items.${i}.unit_price`, Number(service.default_price).toFixed(decimals), { shouldDirty: true })
    }
  }

  return (
    <div className="grid grid-cols-6 gap-3 px-5 pt-1 pb-4">
      <Field label="Servicio" htmlFor={`it-${i}-service`} className="col-span-6">
        <NativeSelect
          id={`it-${i}-service`}
          value={line.service_id ?? ''}
          onChange={(e) => pickService(e.target.value)}
        >
          <option value="">Ninguno</option>
          {services
            .filter((s) => s.active || s.id === line.service_id)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </NativeSelect>
      </Field>
      {agency && (
        <Field label="Cliente final" htmlFor={`it-${i}-end`} error={le?.end_client_id?.message} className="col-span-6">
          <NativeSelect
            {...fieldAria(`it-${i}-end`, le?.end_client_id?.message)}
            {...form.register(`items.${i}.end_client_id`)}
          >
            <option value="">Servicios generales</option>
            {client.end_clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <Field label="Descripción" htmlFor={`it-${i}-desc`} error={le?.description?.message} className="col-span-6">
        <Textarea
          {...fieldAria(`it-${i}-desc`, le?.description?.message)}
          {...form.register(`items.${i}.description`)}
          rows={2}
          className="min-h-14"
        />
      </Field>
      {(
        [
          ['quantity', 'qty', 'Cantidad', ''],
          ['unit_price', 'price', 'Precio', '0.00'],
        ] as const
      ).map(([key, short, label, placeholder]) => (
        <Field key={key} label={label} htmlFor={`it-${i}-${short}`} error={le?.[key]?.message} className="col-span-3">
          <Input
            {...fieldAria(`it-${i}-${short}`, le?.[key]?.message)}
            {...form.register(`items.${i}.${key}`)}
            inputMode="decimal"
            placeholder={placeholder}
            className="num"
          />
        </Field>
      ))}
      <Field label="Enlace de entrega" htmlFor={`it-${i}-url`} error={le?.drive_url?.message} className="col-span-6">
        <Input
          {...fieldAria(`it-${i}-url`, le?.drive_url?.message)}
          {...form.register(`items.${i}.drive_url`)}
          type="url"
          placeholder="https://drive.google.com/…"
        />
      </Field>
      <details
        className="col-span-6"
        open={
          line.item_type !== 'service' ||
          [line.line_discount, line.notes, line.service_period_start, line.service_period_end].some(Boolean) ||
          [le?.line_discount, le?.notes, le?.service_period_end].some(Boolean)
        }
      >
        <summary className="w-fit cursor-pointer text-xs text-muted hover:text-fg">
          Tipo, descuento, nota y período propio
        </summary>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Field label="Tipo" htmlFor={`it-${i}-type`}>
            <NativeSelect id={`it-${i}-type`} {...form.register(`items.${i}.item_type`)}>
              {Object.entries(ITEM_TYPE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Descuento" htmlFor={`it-${i}-disc`} error={le?.line_discount?.message}>
            <Input
              {...fieldAria(`it-${i}-disc`, le?.line_discount?.message)}
              {...form.register(`items.${i}.line_discount`)}
              inputMode="decimal"
              placeholder="0.00"
              className="num"
            />
          </Field>
          <Field label="Nota" htmlFor={`it-${i}-notes`} error={le?.notes?.message} className="col-span-2">
            <Input {...fieldAria(`it-${i}-notes`, le?.notes?.message)} {...form.register(`items.${i}.notes`)} />
          </Field>
          {(
            [
              ['service_period_start', 'from', 'Servicio desde'],
              ['service_period_end', 'to', 'Servicio hasta'],
            ] as const
          ).map(([key, short, label]) => (
            <Field key={key} label={label} htmlFor={`it-${i}-${short}`} error={le?.[key]?.message}>
              <Input
                type="date"
                {...fieldAria(`it-${i}-${short}`, le?.[key]?.message)}
                {...form.register(`items.${i}.${key}`)}
              />
            </Field>
          ))}
        </div>
      </details>
    </div>
  )
}
