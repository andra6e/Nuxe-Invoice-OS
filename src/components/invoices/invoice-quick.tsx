'use client'

import { ChevronDown, HandCoins } from 'lucide-react'
import Link from 'next/link'
import { Popover as P } from 'radix-ui'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { useRun } from '@/components/forms/use-run'
import { InvoiceStatusBadge } from '@/components/invoices/invoice-status'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownRadioGroup,
  DropdownRadioItem,
  DropdownSeparator,
  DropdownTrigger,
} from '@/components/ui/dropdown'
import { Field, fieldAria, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { formatMoney } from '@/lib/format'
import {
  decimalsIn,
  editable,
  linkPaid,
  nextChoices,
  parseAmount,
  STATUS_CHOICES,
  statusChoice,
  type PaidField,
  type QuickCan,
  type QuickInvoice,
  type StatusChoice,
} from '@/lib/quick-edit'
import type { QuickEditInput } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { editInvoice } from '@/server/actions/invoices'
import { loadPaymentMethods } from '@/server/actions/payments'
import type { InvoicePatch } from '@/server/types'

type Common = {
  invoice: QuickInvoice
  /** Hoy en la zona de la organización: fecha propuesta de un abono. */
  today: string
  onSaved?: (row: InvoicePatch) => void
}

function useEdit(i: QuickInvoice, onSaved?: (row: InvoicePatch) => void) {
  const [key, renew] = useIdempotencyKey()
  const { run, pending, error } = useRun()
  const save = (input: Omit<QuickEditInput, 'seen'>, after?: () => void) =>
    run(
      () =>
        editInvoice(
          i.id,
          { ...input, seen: { status: i.status, number: i.number, total: i.total, paid: i.paid } },
          key,
        ),
      (row) => {
        renew()
        onSaved?.(row)
        after?.()
      },
    )
  return { save, pending, error }
}

const nameOf = (i: QuickInvoice) => i.number ?? 'Factura sin número'

// ───────────────────────── estado

type StatusDialog = 'payment' | 'paid' | 'unpaid' | 'void'

/** El estado como menú: se cambia donde se ve. Sin permiso para cambiarlo es solo la etiqueta. */
export function StatusMenu({ invoice: i, can, today, onSaved }: Common & { can: QuickCan }) {
  const [dialog, setDialog] = React.useState<StatusDialog | null>(null)
  // El diálogo espera a que el menú se cierre: si se abren a la vez, el menú le quita el foco al campo.
  const next = React.useRef<StatusDialog | null>(null)
  const { save, pending, error } = useEdit(i, onSaved)
  const toast = useToast()
  React.useEffect(() => {
    if (error) toast.error(error)
  }, [error, toast])

  const badge = <InvoiceStatusBadge status={i.status} overdue={i.overdue} paid={i.paid} balance={i.balance} />
  const allowed = editable(i, can)
  if (!allowed.status) return badge

  const now = statusChoice(i)
  const choices = nextChoices(i, can)
  const close = () => setDialog(null)
  function pick(to: StatusChoice) {
    if (to === now) return
    if (to === 'paid' || to === 'void') next.current = to
    else if (to === 'pending' && now === 'paid') next.current = 'unpaid'
    else save({ field: 'status', value: to })
  }

  return (
    <>
      <Dropdown>
        <DropdownTrigger asChild>
          <button
            type="button"
            disabled={pending}
            className="inline-flex min-h-7 items-center gap-1 rounded-md transition-opacity hover:opacity-80 disabled:opacity-50"
          >
            <span className="sr-only">Cambiar estado de {nameOf(i)}: </span>
            {badge}
            <ChevronDown aria-hidden className="size-3 text-subtle" />
          </button>
        </DropdownTrigger>
        <DropdownContent
          align="start"
          onCloseAutoFocus={() => {
            setDialog(next.current)
            next.current = null
          }}
        >
          <DropdownRadioGroup value={now} onValueChange={(v) => pick(v as StatusChoice)}>
            {STATUS_CHOICES.filter(([k]) => choices.includes(k)).map(([k, label]) => (
              <DropdownRadioItem key={k} value={k}>
                {label}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
          {allowed.paid && now !== 'paid' && (
            <>
              <DropdownSeparator />
              <DropdownItem onSelect={() => (next.current = 'payment')}>
                <HandCoins aria-hidden /> Agregar abono
              </DropdownItem>
            </>
          )}
        </DropdownContent>
      </Dropdown>
      {(dialog === 'payment' || dialog === 'paid') && (
        <PaymentDialog invoice={i} today={today} onSaved={onSaved} full={dialog === 'paid'} onClose={close} />
      )}
      {(dialog === 'void' || dialog === 'unpaid') && (
        <ConfirmDialog invoice={i} to={dialog === 'void' ? 'void' : 'pending'} onSaved={onSaved} onClose={close} />
      )}
    </>
  )
}

function ConfirmDialog({
  invoice: i,
  to,
  onSaved,
  onClose,
}: Omit<Common, 'today'> & { to: 'void' | 'pending'; onClose: () => void }) {
  const { save, pending, error } = useEdit(i, onSaved)
  const [reason, setReason] = React.useState('')
  const voiding = to === 'void'
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={voiding ? `Anular ${nameOf(i)}` : `${nameOf(i)} vuelve a Pendiente`}
        description={
          voiding
            ? 'Se conserva como anulada, su número no se reutiliza y sus enlaces dejan de funcionar.'
            : `Se quitan sus abonos por ${formatMoney(i.paid, i.currency)}. Quedan en el historial como anulados.`
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save({ field: 'status', value: to, reason }, onClose)
          }}
        >
          <FormError message={error} />
          {voiding && (
            <Field label="Motivo" htmlFor="quick-reason" className={cn(error && 'mt-3')}>
              <Textarea
                id="quick-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                rows={3}
                autoFocus
              />
            </Field>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="danger" loading={pending} disabled={voiding && reason.trim().length < 3}>
              {voiding ? 'Anular factura' : 'Quitar abonos'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ───────────────────────── abono

/** Botón de la vista de la factura. Una vencida se abona igual que cualquier otra. */
export function AddPaymentButton(props: Common & { moreHref?: string }) {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <HandCoins /> Agregar abono
      </Button>
      {open && <PaymentDialog {...props} onClose={() => setOpen(false)} />}
    </>
  )
}

function PaymentDialog({
  full,
  moreHref,
  onClose,
  ...props
}: Common & { full?: boolean; moreHref?: string; onClose: () => void }) {
  const i = props.invoice
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={full ? 'Marcar como pagada' : 'Agregar abono'}
        description={`${nameOf(i)} · faltan ${formatMoney(i.balance, i.currency)}`}
      >
        <PaidForm {...props} field="payment" initial={full ? i.balance : ''} onClose={onClose} />
        {moreHref && (
          <Link href={moreHref} className="mt-3 inline-block text-xs text-accent hover:underline">
            Adjuntar comprobante o cobrar en otra moneda
          </Link>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Abono, pagado y por cobrar van enlazados: se escribe el que se sabe y los otros se calculan. */
function PaidForm({
  invoice: i,
  today,
  onSaved,
  field,
  initial,
  onClose,
}: Common & { field: PaidField; initial?: string; onClose: () => void }) {
  const id = React.useId()
  const start = initial ?? (field === 'payment' ? '' : i[field])
  const [edit, setEdit] = React.useState<{ field: PaidField; text: string }>({ field, text: start })
  const [date, setDate] = React.useState(today)
  const [method, setMethod] = React.useState('')
  const [methods, setMethods] = React.useState<{ id: string; name: string }[]>([])
  const { save, pending, error } = useEdit(i, onSaved)
  React.useEffect(() => {
    let live = true
    void loadPaymentMethods(i.business_id).then((list) => live && setMethods(list))
    return () => {
      live = false
    }
  }, [i.business_id])

  const linked = linkPaid(edit.field, edit.text, i)
  const shown = (f: PaidField) => {
    if (edit.field === f) return edit.text
    if (linked.ok) return linked[f]
    // Sin nada escrito todavía se ve cómo está ahora.
    return edit.text.trim() || f === 'payment' ? '' : i[f]
  }
  const lowering = linked.ok && Number(linked.delta) < 0
  const same = linked.ok && Number(linked.delta) === 0
  const amount = (f: PaidField, label: string) => (
    <Field
      label={label}
      htmlFor={id + f}
      error={!linked.ok && edit.field === f ? (linked.error ?? undefined) : undefined}
    >
      <Input
        {...fieldAria(id + f, !linked.ok && edit.field === f ? (linked.error ?? undefined) : undefined)}
        value={shown(f)}
        onChange={(e) => setEdit({ field: f, text: e.target.value })}
        // Lo que ya había se reemplaza al escribir; lo primero que se tecleó en la celda, no.
        onFocus={(e) => (initial === undefined || f !== field) && e.target.select()}
        autoFocus={f === field}
        inputMode="decimal"
        autoComplete="off"
        placeholder={f === 'payment' ? i.balance : '0.00'}
        className="num"
      />
    </Field>
  )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!linked.ok || same) return
        save({ field: edit.field, value: linked.value, date, method_id: method || null }, onClose)
      }}
      className="space-y-3"
      noValidate
    >
      <FormError message={error} />
      <div className="grid grid-cols-2 items-start gap-3">
        {amount('payment', 'Abono')}
        <Field label="Fecha" htmlFor={`${id}date`}>
          <Input
            id={`${id}date`}
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value || today)}
            disabled={lowering}
            className="num"
          />
        </Field>
        {amount('paid', 'Pagado')}
        {amount('balance', 'Por cobrar')}
      </div>
      {methods.length > 0 && !lowering && (
        <Field label="Método" htmlFor={`${id}method`}>
          <NativeSelect id={`${id}method`} value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="">Sin indicar</option>
            {methods.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <p aria-live="polite" className={cn('text-xs', lowering ? 'text-expense' : 'text-muted')}>
        {lowering
          ? `Quita ${formatMoney(linked.delta.slice(1), i.currency)} de los abonos más recientes. Queda en el historial.`
          : i.status === 'draft'
            ? 'Al registrarlo, la factura pasa a enviada.'
            : null}
      </p>
      <Actions pending={pending} disabled={!linked.ok || same} onClose={onClose} />
    </form>
  )
}

function Actions({ pending, disabled, onClose }: { pending: boolean; disabled: boolean; onClose: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="ghost" onClick={onClose}>
        Cancelar
      </Button>
      <Button type="submit" variant="primary" loading={pending} disabled={disabled}>
        Guardar
      </Button>
    </div>
  )
}

// ───────────────────────── celdas de la tabla

export type CellField = 'number' | 'total' | 'paid' | 'balance'
export type OpenCell = { invoice: QuickInvoice; field: CellField; anchor: HTMLElement; typed?: string }

/** Una cifra que se cambia al tocarla o al empezar a escribir sobre ella. */
export function EditableCell({
  label,
  onOpen,
  className,
  children,
}: {
  label: string
  onOpen: (anchor: HTMLElement, typed?: string) => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={(e) => onOpen(e.currentTarget)}
      onKeyDown={(e) => {
        if (!/^\d$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return
        e.preventDefault()
        onOpen(e.currentTarget, e.key)
      }}
      className={cn(
        '-mx-1.5 min-h-7 cursor-text rounded-md px-1.5 transition-colors hover:bg-surface-3 hover:text-fg data-[open]:bg-surface-3',
        className,
      )}
    >
      <span className="sr-only">{label}: </span>
      {children}
    </button>
  )
}

/** Un solo editor para toda la tabla, anclado a la celda que lo abrió. */
export function CellEditor({
  cell,
  today,
  onSaved,
  onClose,
}: Omit<Common, 'invoice'> & { cell: OpenCell; onClose: () => void }) {
  const anchor = React.useRef(cell.anchor)
  const title = { number: 'Número', total: 'Total', paid: 'Pagado', balance: 'Por cobrar' }[cell.field]
  return (
    <P.Root open onOpenChange={(o) => !o && onClose()}>
      <P.Anchor virtualRef={anchor} />
      <P.Portal>
        <P.Content
          align={cell.field === 'number' ? 'start' : 'end'}
          sideOffset={6}
          collisionPadding={12}
          aria-label={`${title} de ${nameOf(cell.invoice)}`}
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            anchor.current.focus()
          }}
          className={cn(
            'glass z-50 rounded-[16px] p-3.5 text-[13px] text-fg data-[state=open]:animate-[pop-in_160ms_var(--ease-out)]',
            cell.field === 'paid' || cell.field === 'balance' ? 'w-[min(94vw,320px)]' : 'w-[min(94vw,240px)]',
          )}
        >
          {cell.field === 'paid' || cell.field === 'balance' ? (
            <PaidForm
              invoice={cell.invoice}
              today={today}
              onSaved={onSaved}
              field={cell.field}
              initial={cell.typed}
              onClose={onClose}
            />
          ) : (
            <ValueForm
              invoice={cell.invoice}
              onSaved={onSaved}
              field={cell.field}
              label={title}
              typed={cell.typed}
              onClose={onClose}
            />
          )}
        </P.Content>
      </P.Portal>
    </P.Root>
  )
}

function ValueForm({
  invoice: i,
  onSaved,
  field,
  label,
  typed,
  onClose,
}: Omit<Common, 'today'> & { field: 'number' | 'total'; label: string; typed?: string; onClose: () => void }) {
  const id = React.useId()
  const now = field === 'number' ? (i.number ?? '') : i.total
  const [text, setText] = React.useState(typed ?? now)
  const { save, pending, error } = useEdit(i, onSaved)
  const value = field === 'number' ? text.trim() : parseAmount(text, decimalsIn(i.total))
  const wrong = value === null && text.trim() ? 'Escribe un importe' : undefined
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (value === now) return onClose()
        if (value !== null) save({ field, value }, onClose)
      }}
      className="space-y-3"
    >
      <Field label={label} htmlFor={id} error={error ?? wrong}>
        <Input
          {...fieldAria(id, error ?? wrong)}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={(e) => typed === undefined && e.target.select()}
          autoFocus
          autoComplete="off"
          inputMode={field === 'total' ? 'decimal' : undefined}
          placeholder={field === 'number' ? '177' : '0.00'}
          className="num"
        />
      </Field>
      <Actions pending={pending} disabled={value === null} onClose={onClose} />
    </form>
  )
}
