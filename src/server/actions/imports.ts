'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { MAX_IMPORT_ROWS } from '@/lib/import'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, ok, type ActionResult } from '../errors'
import type { ImportReport } from '../types'

const rows = z.array(z.record(z.string(), z.unknown())).max(MAX_IMPORT_ROWS).optional()
const importSchema = z.object({
  business_id: z.uuid(),
  source: z.enum(['v1', 'notion', 'csv']),
  label: z.string().trim().max(120),
  rows: z.object({ client: rows, invoice: rows, line: rows, payment: rows, expense: rows }),
})
export type ImportInput = z.input<typeof importSchema>

/** Sin clave es la vista previa: la base hace la importación completa y la revierte (D-067). */
export async function runImport(
  input: ImportInput,
  idempotencyKey: string | null,
): Promise<ActionResult<ImportReport>> {
  const parsed = importSchema.safeParse(input)
  if (!parsed.success) return fail('Elige el negocio, el origen y al menos un archivo')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('run_import', {
    p: { ...parsed.data, dry_run: !idempotencyKey, idempotency_key: idempotencyKey } as never,
  })
  if (error) {
    // 57014: la base cortó la consulta por tiempo; no queda nada a medias.
    return fail(
      error.code === '57014'
        ? 'La importación tardó demasiado y no se guardó nada: divide el archivo'
        : dbErrorMessage(error),
    )
  }
  if (idempotencyKey) revalidatePath('/', 'layout')
  return ok(data as unknown as ImportReport)
}

export async function revertImport(id: string, reason: string, idempotencyKey: string): Promise<ActionResult> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('revert_import', { p: { id, reason, idempotency_key: idempotencyKey } })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(undefined, 'Importación deshecha')
}
