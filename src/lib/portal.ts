import { z } from 'zod'

/** Filtros del portal en la URL. Un valor que no sirve se ignora: nunca rompe la página. */
export type PortalSearch = Record<string, string | string[] | undefined>

const schema = z.object({
  estado: z.enum(['all', 'pending', 'overdue', 'paid']).catch('all'),
  cliente: z.uuid().optional().catch(undefined),
  pagina: z.coerce.number().int().min(1).max(10_000).catch(1),
})

export const portalParams = (raw: PortalSearch) => schema.parse(raw)

export function portalHref(pathname: string, params: Record<string, string | undefined>) {
  const qs = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1])).toString()
  return qs ? `${pathname}?${qs}` : pathname
}
