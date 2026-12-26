import { ArrowRight, Building2, Check, CreditCard, Landmark, ReceiptText, Wallet } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { BreakdownPanelEmpty, FlowPanelEmpty, RecentPanelEmpty } from '@/components/dashboard/empty-charts'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { can } from '@/lib/permissions'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Resumen' }

export default async function OverviewPage() {
  const { org, businesses, scope } = await requireAppContext()
  const isOwner = org.role === 'owner'

  if (businesses.length === 0) {
    return (
      <Panel>
        <EmptyState
          icon={<Building2 />}
          title={isOwner ? 'Empieza creando tus negocios' : 'Aún no tienes negocios asignados'}
          description={
            isOwner
              ? 'Cada negocio tiene su prefijo de facturas, su moneda base y sus métodos de pago. Por ejemplo, Nuxe Productions y Estrategia de Contenido.'
              : 'Pide al propietario que te dé acceso a un negocio. En cuanto lo haga, lo verás aquí.'
          }
          action={
            isOwner && (
              <Button variant="primary" asChild>
                <Link href="/businesses?nuevo=1">Crear el primer negocio</Link>
              </Button>
            )
          }
        />
      </Panel>
    )
  }

  const inScope = scope ? [scope] : businesses
  const canSeeFinance = inScope.some((b) => can(b.permissions, 'analytics.read'))
  const currency = scope?.base_currency ?? org.reporting_currency

  if (!canSeeFinance) {
    return (
      <div className="space-y-4">
        <Panel>
          <PanelHeader icon={<Building2 />} title="Tus negocios" description="Tu rol no incluye cifras financieras" />
          <ul className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
            {businesses.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-4 py-3"
              >
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: b.accent }} />
                <span className="font-medium">{b.name}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    )
  }

  const setup = isOwner ? await getSetupSteps(org.id, businesses) : null

  return (
    <div className="space-y-4">
      {setup && setup.some((s) => !s.done) && <SetupPanel steps={setup} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Cobrado"
          icon={Wallet}
          tint="var(--accent)"
          value={null}
          meter={null}
          caption="Sin cobros este mes"
        />
        <KpiCard
          title="Gastos"
          icon={ReceiptText}
          tint="var(--expense)"
          value={null}
          meter={null}
          caption="Sin gastos este mes"
        />
        <KpiCard
          title="Resultado operativo"
          icon={Landmark}
          tint="var(--violet)"
          value={null}
          meter={null}
          caption="Cobrado menos gastos devengados"
        />
        <KpiCard
          title="Flujo neto"
          icon={CreditCard}
          tint="var(--blue)"
          value={null}
          meter={null}
          caption="Entradas menos salidas de caja"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]">
        <FlowPanelEmpty currency={currency} />
        <BreakdownPanelEmpty />
      </div>

      <RecentPanelEmpty />
    </div>
  )
}

type Step = { label: string; detail: string; href: string; done: boolean }

async function getSetupSteps(orgId: string, businesses: { payment_instructions: unknown[] }[]): Promise<Step[]> {
  const supabase = await createClient()
  const [rates, members] = await Promise.all([
    supabase.from('exchange_rates').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
    supabase.from('memberships').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
  ])
  return [
    {
      label: 'Crear los negocios',
      detail: 'Prefijo, moneda y plazo de pago',
      href: '/businesses',
      done: businesses.length > 0,
    },
    {
      label: 'Agregar métodos de pago',
      detail: 'Cuentas que verán tus clientes en la factura',
      href: '/businesses',
      done: businesses.some((b) => b.payment_instructions.length > 0),
    },
    {
      label: 'Registrar la tasa USD → HNL',
      detail: 'Para convertir lo que se cobre en lempiras',
      href: '/settings/currencies',
      done: (rates.count ?? 0) > 0,
    },
    {
      label: 'Invitar al equipo',
      detail: 'Finanzas o Equipo, por negocio',
      href: '/settings/members',
      done: (members.count ?? 0) > 1,
    },
  ]
}

function SetupPanel({ steps }: { steps: Step[] }) {
  const done = steps.filter((s) => s.done).length
  return (
    <Panel>
      <PanelHeader icon={<Check />} title="Puesta en marcha" description={`${done} de ${steps.length} pasos listos`} />
      <ol className="grid gap-2 px-5 pb-5 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.label}>
            <Link
              href={s.href}
              className={cn(
                'group flex h-full items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors',
                s.done ? 'border-border bg-transparent' : 'border-border bg-surface-2/50 hover:border-border-strong',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border text-[11px] font-semibold',
                  s.done ? 'border-success/40 bg-success-soft text-success' : 'border-border-strong text-muted',
                )}
                aria-hidden
              >
                {s.done ? <Check className="size-3" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    'block text-[13px] font-medium',
                    s.done ? 'text-muted line-through decoration-subtle' : 'text-fg',
                  )}
                >
                  {s.label}
                  <span className="sr-only">{s.done ? ' (hecho)' : ' (pendiente)'}</span>
                </span>
                <span className="block text-xs text-subtle">{s.detail}</span>
              </span>
              {!s.done && (
                <ArrowRight
                  className="mt-0.5 size-4 text-subtle transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              )}
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  )
}
