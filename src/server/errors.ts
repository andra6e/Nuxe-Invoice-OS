import 'server-only'

import type { ActionResult, FieldErrors } from '@/lib/action'

export type { ActionResult, FieldErrors }

type DbError = { code?: string; message?: string; details?: string | null; hint?: string | null }

const GENERIC = 'Algo falló. Inténtalo de nuevo en unos segundos'

/** La pantalla dice «sin enviar», nunca «borrador» (D-088); la base conserva sus mensajes. */
const plain = (message: string) =>
  message
    .replace(/^Este borrador /, 'Esta factura ')
    .replace('Revísalo', 'Revísala')
    .replace(/^Solo se editan borradores\./, 'Esta factura ya se emitió.')
    .replace(/^Un borrador no se anula/, 'Una factura sin enviar no se anula')
    .replace(/^Esta factura ya no es un borrador/, 'Esta factura ya se emitió')
    .replace('La factura borrador no', 'La factura no')

/**
 * Traduce un error de Postgres/PostgREST a un mensaje para la persona.
 * Los mensajes de las funciones RPC (P0001) ya están redactados en español y se muestran tal cual.
 * El detalle técnico nunca sale del servidor.
 */
export function dbErrorMessage(error: DbError | null | undefined): string {
  if (!error) return GENERIC
  const code = error.code ?? ''
  if (code === '42501') {
    return error.message === 'Inicia sesión para continuar' ? error.message : 'No tienes permiso para esta acción'
  }
  if (code === 'P0001' && error.message) return plain(error.message)
  if (code === '23505') return 'Ese dato ya existe y no se puede repetir'
  if (code.startsWith('22') || code.startsWith('23')) return 'Revisa los datos: hay un valor que no es válido'
  if (code === 'PGRST202') return 'La función no está disponible. Revisa que la base esté actualizada'
  console.error('[db]', code, error.message)
  return GENERIC
}

export function fail(error: string, fieldErrors?: FieldErrors): ActionResult<never> {
  return { ok: false, error, fieldErrors }
}

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message }
}

/** Errores de Zod → { campo: primer mensaje }. */
export function zodFieldErrors(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const out: FieldErrors = {}
  for (const issue of issues) {
    const key = issue.path.map(String).join('.') || '_'
    if (!out[key]) out[key] = issue.message
  }
  return out
}
