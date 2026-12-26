export type FieldErrors = Record<string, string>

/** Resultado de toda acción de servidor: nunca lanza al cliente, siempre devuelve esto (o redirige). */
export type ActionResult<T = undefined> =
  { ok: true; data: T; message?: string } | { ok: false; error: string; fieldErrors?: FieldErrors }
