import { createHash, timingSafeEqual } from 'node:crypto'
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin'
import { fetchUsdRates, RATE_PROVIDER } from '@/server/rate-provider'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Fechas por ejecución: lo que quede se completa en la siguiente. */
const MAX_DATES = 120
const PARALLEL = 10

const digest = (v: string) => createHash('sha256').update(v).digest()

/** Tarea diaria de Vercel (vercel.json): completa las tasas que faltan. Solo responde con el secreto de la tarea. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  const given = request.headers.get('authorization') ?? ''
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`)))
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  if (!hasAdminKey()) return Response.json({ error: 'Falta configuración del servidor' }, { status: 503 })

  const db = createAdminClient()
  const plan = await db.rpc('rate_sync_plan')
  if (plan.error) {
    console.error('Tasas: no se pudo leer qué falta', plan.error.message)
    return Response.json({ error: 'No se pudo leer qué tasas faltan' }, { status: 500 })
  }
  const { dates, currencies } = plan.data as { dates: string[]; currencies: string[] }

  const days: Record<string, Record<string, number>> = {}
  const pending = dates.slice(0, MAX_DATES)
  for (let i = 0; i < pending.length; i += PARALLEL) {
    await Promise.all(
      pending.slice(i, i + PARALLEL).map(async (date) => {
        const rates = await fetchUsdRates(date, currencies)
        if (rates) days[date] = rates
      }),
    )
  }
  const found = Object.keys(days).length
  if (found === 0) return Response.json({ asked: pending.length, found, saved: 0, odd: 0 })

  const saved = await db.rpc('sync_exchange_rates', { p: { provider: RATE_PROVIDER, days } })
  if (saved.error) {
    console.error('Tasas: no se pudieron guardar', saved.error.message)
    return Response.json({ error: 'No se pudieron guardar las tasas' }, { status: 500 })
  }
  const result = saved.data as { saved: number; odd: number }
  if (result.odd > 0) console.warn(`Tasas: ${result.odd} no se guardaron por alejarse demasiado de las cercanas`)
  return Response.json({ asked: pending.length, found, ...result })
}
