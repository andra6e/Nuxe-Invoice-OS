import { CheckCircle2, ListChecks, Scale } from 'lucide-react'
import Link from 'next/link'
import { Notice } from '@/components/analytics/report-parts'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatMoney } from '@/lib/format'
import { IMPORT_KINDS, KIND_NAME, type ImportKind } from '@/lib/import'
import { monthLabel } from '@/lib/chart'
import { cn } from '@/lib/utils'
import type { ImportReport as Report, ReconciliationRow } from '@/server/types'

const DETAIL: Partial<Record<ImportKind, string>> = {
  client: '/clients',
  invoice: '/invoices',
  payment: '/payments',
  expense: '/expenses',
}
const OUTCOME = {
  failed: ['danger', 'No entró'],
  skipped: ['neutral', 'Ya estaba'],
  imported: ['accent', 'Entró, con aviso'],
  reverted: ['muted', 'Deshecha'],
} as const

/** Resultado de una importación, o de su vista previa: qué entra, qué no y si los importes cuadran con el origen. */
export function ImportReport({ report: r }: { report: Report }) {
  const { reconciliation: rec } = r
  const kinds = IMPORT_KINDS.filter((k) => r.counts[k])
  const preview = r.id === null
  const failed = kinds.reduce((n, k) => n + (r.counts[k]?.failed ?? 0), 0)
  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          icon={<ListChecks />}
          title={preview ? 'Qué pasará al importar' : 'Qué entró'}
          description={
            r.next_number && r.counts.invoice
              ? `La próxima factura de este negocio llevará el número ${r.next_number}.`
              : undefined
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="text-xs text-subtle">
              <tr className="border-b border-border">
                <Th className="px-5">Archivo</Th>
                <Th right>{preview ? 'Entrarán' : 'Entraron'}</Th>
                <Th right>Ya estaban</Th>
                <Th right className="px-5">
                  No {preview ? 'entrarán' : 'entraron'}
                </Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {kinds.map((k) => (
                <tr key={k}>
                  <th scope="row" className="px-5 py-2.5 font-normal text-fg">
                    {KIND_NAME[k]}
                  </th>
                  <td className="num px-3 py-2.5 text-right font-medium text-fg">{r.counts[k]?.imported ?? 0}</td>
                  <td className="num px-3 py-2.5 text-right text-muted">{r.counts[k]?.skipped ?? 0}</td>
                  <td className={cn('num px-5 py-2.5 text-right', r.counts[k]?.failed ? 'text-danger' : 'text-muted')}>
                    {r.counts[k]?.failed ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {rec.totals.length + rec.expenses.length > 0 && (
        <Panel>
          <PanelHeader
            icon={<Scale />}
            title="Origen frente a sistema"
            description="Lo que dicen los archivos y lo que queda guardado, con cada moneda por separado."
          />
          {rec.differences.length === 0 ? (
            <p className="flex items-center gap-2 px-5 pb-3 text-[13px] text-success">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden />
              {rec.totals.length > 0
                ? 'Todas las facturas coinciden con el origen en total y en saldo.'
                : 'Estos archivos no traen facturas que comparar.'}
            </p>
          ) : (
            <div className="px-5 pb-3">
              <Notice>
                {rec.differences.length === 1
                  ? '1 factura no coincide con el origen.'
                  : `${rec.differences.length} facturas no coinciden con el origen.`}{' '}
                {failed > 0 && 'Más abajo está el motivo de cada fila que no entró.'}
              </Notice>
            </div>
          )}
          <Compare
            caption="Totales"
            first="Facturas"
            rows={rec.totals.map((t) => ({
              ...t,
              key: t.status,
              name: t.status === 'issued' ? 'Emitidas' : 'Borradores',
            }))}
          />
          {rec.differences.length > 0 && (
            <Compare
              caption="Facturas con diferencias"
              first="Factura"
              rows={rec.differences.map((d, i) => ({
                ...d,
                key: `${d.number}-${i}`,
                name: `${d.number ?? 'Sin número'} · ${d.client}`,
              }))}
            />
          )}
          <Compare
            caption="Por cliente"
            first="Cliente"
            closed
            rows={rec.clients.map((c) => ({ ...c, key: c.client, name: c.client }))}
          />
          <Compare
            caption="Por mes de servicio"
            first="Mes"
            closed
            rows={rec.months.map((m) => ({
              ...m,
              key: m.month,
              name: /^\d{4}-\d{2}$/.test(m.month) ? monthLabel(m.month) : m.month,
            }))}
          />
          <Compare
            caption="Gastos"
            first="Moneda"
            rows={rec.expenses.map((e) => ({
              ...e,
              key: 'gastos',
              name: `${e.system_count} de ${e.count} en ${e.currency}`,
            }))}
          />
        </Panel>
      )}

      <Panel>
        <PanelHeader
          title="Filas que conviene revisar"
          description={
            r.issues_total > r.issues.length
              ? `Se enseñan las primeras ${r.issues.length} de ${r.issues_total}.`
              : undefined
          }
        />
        {r.issues.length === 0 ? (
          <EmptyState title="Ninguna: todas las filas entraron sin avisos" />
        ) : (
          <ul
            className="max-h-[32rem] divide-y divide-border overflow-y-auto border-t border-border"
            tabIndex={0}
            aria-label="Filas con avisos"
          >
            {r.issues.map((x, i) => {
              const [tone, label] = OUTCOME[x.outcome]
              const base = DETAIL[x.kind]
              return (
                <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-2.5 text-[13px]">
                  <Badge tone={tone}>{label}</Badge>
                  <span className="min-w-0 break-words font-medium text-fg">
                    {base && x.entity_id && r.id && x.outcome !== 'reverted' ? (
                      <Link href={`${base}/${x.entity_id}`} className="hover:underline">
                        {x.ref ?? 'Sin nombre'}
                      </Link>
                    ) : (
                      (x.ref ?? 'Sin nombre')
                    )}
                  </span>
                  <span className="text-xs text-subtle">
                    {KIND_NAME[x.kind]}, fila {x.row}
                  </span>
                  <span className="w-full break-words text-muted">{x.message}</span>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </div>
  )
}

type CompareRow = { key: string; name: string } & Pick<ReconciliationRow, 'currency' | 'total' | 'system_total'> &
  Partial<Pick<ReconciliationRow, 'balance' | 'system_balance'>>

function Compare({
  caption,
  first,
  rows,
  closed,
}: {
  caption: string
  first: string
  rows: CompareRow[]
  closed?: boolean
}) {
  if (rows.length === 0) return null
  const withBalance = rows[0]!.balance !== undefined
  const cell = (source: string | undefined, system: string | undefined, currency: string, last?: boolean) => (
    <td className={cn('num py-2.5 text-right', last ? 'px-5' : 'px-3', source === system ? 'text-fg' : 'text-danger')}>
      {formatMoney(system ?? '0', currency)}
      {source !== system && <span className="block text-xs">Origen: {formatMoney(source ?? '0', currency)}</span>}
    </td>
  )
  return (
    <details className="group border-t border-border" open={!closed}>
      <summary className="cursor-pointer px-5 py-2.5 text-[13px] font-medium text-fg hover:bg-surface-2/60">
        {caption} <span className="font-normal text-subtle">({rows.length})</span>
      </summary>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <caption className="sr-only">{caption}</caption>
          <thead className="text-xs text-subtle">
            <tr className="border-b border-border">
              <Th className="px-5">{first}</Th>
              <Th right className={withBalance ? undefined : 'px-5'}>
                Total
              </Th>
              {withBalance && (
                <Th right className="px-5">
                  Saldo
                </Th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={`${r.key}-${r.currency}`}>
                <th scope="row" className="min-w-32 px-5 py-2.5 font-normal text-fg">
                  {r.name}
                </th>
                {cell(r.total, r.system_total, r.currency, !withBalance)}
                {withBalance && cell(r.balance, r.system_balance, r.currency, true)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

function Th({ right, className, children }: { right?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <th scope="col" className={cn('px-3 py-2.5 font-medium', right && 'text-right', className)}>
      {children}
    </th>
  )
}
