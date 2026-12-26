'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Coins, History, Plus, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useActionForm } from '@/components/forms/use-action-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Field, fieldAria, FormError, Input, NativeSelect } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatRate } from '@/lib/format'
import { isStaleRate, rateAge } from '@/lib/rates'
import { exchangeRateSchema, type ExchangeRateInput } from '@/lib/schemas'
import { previewRateImpact, setExchangeRate } from '@/server/actions/currencies'
import type { Currency, ExchangeRate } from '@/server/types'

/** Filas del historial antes de «Ver más»: con tres tasas al día, la lista completa es larga. */
const HISTORY = 12

type DialogState = { mode: 'new' } | { mode: 'override'; rate: ExchangeRate }

export function RatesManager({
  orgId,
  today,
  reportingCurrency,
  currencies,
  rates,
  canReport,
  canOverride,
}: {
  orgId: string
  today: string
  reportingCurrency: string
  currencies: Currency[]
  rates: ExchangeRate[]
  canReport: boolean
  canOverride: boolean
}) {
  const [dialog, setDialog] = React.useState<DialogState | null>(null)
  const [all, setAll] = React.useState(false)
  const overridden = React.useMemo(() => new Set(rates.map((r) => r.overrides_id).filter(Boolean)), [rates])

  // Tasa vigente por par: la de fecha más reciente que nadie sobrescribió.
  const current = React.useMemo(() => {
    const map = new Map<string, ExchangeRate>()
    for (const r of rates) {
      if (overridden.has(r.id)) continue
      const key = `${r.base}-${r.quote}`
      if (!map.has(key)) map.set(key, r)
    }
    return [...map.values()]
  }, [rates, overridden])

  const symbol = (code: string) => currencies.find((c) => c.code === code)?.symbol ?? code

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Panel>
          <PanelHeader icon={<Coins />} title="Monedas activas" description={`Consolidación en ${reportingCurrency}`} />
          <ul className="divide-y divide-border border-t border-border">
            {currencies.map((c) => (
              <li key={c.code} className="flex items-center gap-3 px-5 py-2.5 text-[13px]">
                <span className="grid h-7 w-11 place-items-center rounded-md border border-border bg-surface-2 font-mono text-xs text-fg">
                  {c.code}
                </span>
                <span className="flex-1 text-fg">{c.name}</span>
                <span className="num text-muted">{c.symbol}</span>
                {c.code === reportingCurrency && <Badge tone="accent">Principal</Badge>}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader
            title="Tasas vigentes"
            description="Se actualizan solas cada día"
            actions={
              <>
                {canReport && (
                  <Button size="sm" asChild>
                    <Link href="/analytics/currencies">Consolidación</Link>
                  </Button>
                )}
                {canOverride && (
                  <Button variant="primary" size="sm" onClick={() => setDialog({ mode: 'new' })}>
                    <Plus /> Registrar tasa
                  </Button>
                )}
              </>
            }
          />
          {current.length === 0 ? (
            <EmptyState
              title="Sin tasas registradas"
              description="Llegan solas en la próxima actualización diaria. También puedes registrar una a mano."
              className="border-t border-border"
            />
          ) : (
            <ul className="grid gap-3 border-t border-border p-5 sm:grid-cols-2">
              {current.map((r) => (
                <li key={r.id} className="rounded-xl border border-border bg-surface-2/40 px-4 py-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                    {r.base} <ArrowRight className="size-3" aria-hidden /> {r.quote}
                  </p>
                  <p className="num mt-1 text-xl font-semibold tracking-[-0.01em] text-fg">
                    1 {r.base} = {symbol(r.quote)} {formatRate(r.rate)}
                  </p>
                  {isStaleRate(r.effective_date, today) && (
                    <p className="mt-0.5 text-xs text-expense">
                      Tasa del {formatDate(r.effective_date)} (no actualizada, {rateAge(r.effective_date, today)} días)
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-subtle">
                    Desde {formatDate(r.effective_date)} · {r.source === 'manual' ? 'manual' : 'automática'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          icon={<History />}
          title="Historial"
          description="Mercado por fecha. Una tasa manual siempre manda sobre la automática de ese día"
        />
        {rates.length === 0 ? (
          <p className="border-t border-border px-5 py-8 text-center text-[13px] text-muted">Aún no hay historial.</p>
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full min-w-[620px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Fecha efectiva
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Par
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Tasa
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Nota
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Estado
                  </th>
                  <th scope="col" className="px-5 py-2.5">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(all ? rates : rates.slice(0, HISTORY)).map((r) => {
                  const replaced = overridden.has(r.id)
                  return (
                    <tr key={r.id} className={replaced ? 'text-subtle' : 'text-fg'}>
                      <td className="num px-5 py-2.5">{formatDate(r.effective_date)}</td>
                      <td className="px-3 py-2.5 font-mono text-xs">
                        {r.base} → {r.quote}
                      </td>
                      <td className={`num px-3 py-2.5 text-right ${replaced ? 'line-through' : ''}`}>
                        {formatRate(r.rate)}
                      </td>
                      <td className="max-w-[220px] truncate px-3 py-2.5 text-muted">{r.note ?? '—'}</td>
                      <td className="px-3 py-2.5">
                        {replaced ? (
                          <Badge tone="muted">Sustituida</Badge>
                        ) : r.overrides_id ? (
                          <Badge tone="warning">Corrección</Badge>
                        ) : (
                          <Badge>{r.source === 'manual' ? 'Manual' : 'Automática'}</Badge>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {canOverride && !replaced && (
                          <Button size="sm" variant="ghost" onClick={() => setDialog({ mode: 'override', rate: r })}>
                            <RotateCcw /> Corregir
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {!all && rates.length > HISTORY && (
              <div className="border-t border-border px-5 py-3 text-center">
                <Button size="sm" variant="ghost" onClick={() => setAll(true)}>
                  Ver más
                </Button>
              </div>
            )}
          </div>
        )}
      </Panel>

      {dialog && (
        <RateDialog
          key={dialog.mode === 'override' ? dialog.rate.id : 'new'}
          orgId={orgId}
          today={today}
          currencies={currencies}
          reportingCurrency={reportingCurrency}
          state={dialog}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}

function RateDialog({
  orgId,
  today,
  currencies,
  reportingCurrency,
  state,
  onClose,
}: {
  orgId: string
  today: string
  currencies: Currency[]
  reportingCurrency: string
  state: DialogState
  onClose: () => void
}) {
  const override = state.mode === 'override' ? state.rate : null
  const fallbackQuote =
    currencies.find((c) => c.code === 'HNL')?.code ?? currencies.find((c) => c.code !== reportingCurrency)?.code ?? ''
  const form = useForm<ExchangeRateInput>({
    resolver: zodResolver(exchangeRateSchema) as never,
    defaultValues: {
      base: override?.base ?? reportingCurrency,
      quote: override?.quote ?? fallbackQuote,
      rate: override ? String(override.rate) : '',
      effective_date: override?.effective_date ?? today,
      note: '',
      overrides_id: override?.id ?? '',
    },
  })
  const { onSubmit, pending, formError } = useActionForm(form, (v) => setExchangeRate(orgId, v), { onSuccess: onClose })
  const e = form.formState.errors
  const base = useWatch({ control: form.control, name: 'base' })
  const quote = useWatch({ control: form.control, name: 'quote' })
  const date = useWatch({ control: form.control, name: 'effective_date' })
  const overrideId = override?.id ?? null

  const impactKey = [base, quote, date].join('|')
  const [preview, setPreview] = React.useState<{
    key: string
    data: Awaited<ReturnType<typeof previewRateImpact>>
  } | null>(null)
  const impact = preview?.key === impactKey ? preview.data : null
  React.useEffect(() => {
    let live = true
    if (!base || !quote || base === quote || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    const t = setTimeout(async () => {
      const r = await previewRateImpact(orgId, { base, quote, effective_date: date, overrides_id: overrideId })
      if (live) setPreview({ key: [base, quote, date].join('|'), data: r })
    }, 250)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [orgId, base, quote, date, overrideId])

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={override ? 'Corregir tasa' : 'Registrar tasa'}
        description={
          override
            ? `Sustituye la tasa ${override.base} → ${override.quote} del ${formatDate(override.effective_date)}. La anterior queda en el historial.`
            : 'Tasa del día según tu banco o la fuente que uses.'
        }
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormError message={formError} />
          {override ? (
            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-surface-2/40 px-4 py-3 text-[13px]">
              <div>
                <dt className="text-xs text-muted">Par</dt>
                <dd className="font-mono text-fg">
                  {override.base} → {override.quote}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Fecha efectiva</dt>
                <dd className="num text-fg">{formatDate(override.effective_date)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted">Tasa actual</dt>
                <dd className="num text-fg line-through decoration-subtle">{formatRate(override.rate)}</dd>
              </div>
            </dl>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <Field label="De" htmlFor="fx-base" error={e.base?.message}>
                <NativeSelect {...fieldAria('fx-base', e.base?.message)} {...form.register('base')}>
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="A" htmlFor="fx-quote" error={e.quote?.message}>
                <NativeSelect {...fieldAria('fx-quote', e.quote?.message)} {...form.register('quote')}>
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field
                label="Fecha efectiva"
                htmlFor="fx-date"
                error={e.effective_date?.message}
                className="col-span-2 sm:col-span-1"
              >
                <Input
                  {...fieldAria('fx-date', e.effective_date?.message)}
                  {...form.register('effective_date')}
                  type="date"
                  max={today}
                />
              </Field>
            </div>
          )}
          <Field label={`1 ${base || '—'} equivale a (${quote || '—'})`} htmlFor="fx-rate" error={e.rate?.message}>
            <Input
              {...fieldAria('fx-rate', e.rate?.message)}
              {...form.register('rate')}
              inputMode="decimal"
              placeholder="26.2500"
              className="num"
              autoFocus
            />
          </Field>
          <Field
            label="Nota (opcional)"
            htmlFor="fx-note"
            hint="Fuente o motivo, por ejemplo «BCH, venta»"
            error={e.note?.message}
          >
            <Input {...fieldAria('fx-note', e.note?.message, true)} {...form.register('note')} />
          </Field>
          {impact && impact.changes + impact.gains > 0 && (
            <p
              role="status"
              className="rounded-xl border border-border bg-surface-2/40 px-3.5 py-2.5 text-xs text-muted"
            >
              En los reportes en {impact.currency}:{' '}
              {impact.changes > 0 && (
                <span className="text-expense">
                  cambia la conversión de {impact.changes} {impact.changes === 1 ? 'operación' : 'operaciones'}
                </span>
              )}
              {impact.changes > 0 && impact.gains > 0 && ' y '}
              {impact.gains > 0 && (
                <span className="text-success">
                  {impact.gains} {impact.gains === 1 ? 'operación gana' : 'operaciones ganan'} conversión
                </span>
              )}
              . Los importes originales y las tasas ya guardadas en cobros y pagos no cambian.
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={pending}>
              {override ? 'Guardar corrección' : 'Registrar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
