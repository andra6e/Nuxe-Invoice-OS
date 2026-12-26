'use server'

import { MOVEMENT_KINDS } from '@/lib/movements'
import { recentMovementsSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, ok, type ActionResult } from '../errors'
import { requireAppContext } from '../session'
import type { MovementPage } from '../types'

/** Los diez movimientos más recientes que coinciden, en todo el historial. La base decide qué puede ver la persona. */
export async function findMovements(input: unknown): Promise<ActionResult<MovementPage>> {
  const parsed = recentMovementsSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa la búsqueda')
  const { q, tipo, moneda, negocio } = parsed.data
  const { org } = await requireAppContext()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_movements', {
    p: {
      organization_id: org.id,
      business_id: negocio,
      currency: moneda,
      kind: MOVEMENT_KINDS[tipo],
      q: q || null,
      page_size: 10,
    },
  })
  if (error) return fail(dbErrorMessage(error))
  return ok(data as unknown as MovementPage)
}
