/** Etiquetas de los valores fijos de clientes y servicios (los mismos que aceptan las tablas). */

export const CLIENT_TYPES = ['company', 'person', 'agency'] as const
export type ClientType = (typeof CLIENT_TYPES)[number]
export const CLIENT_TYPE_LABEL: Record<ClientType, string> = {
  company: 'Empresa',
  person: 'Persona',
  agency: 'Agencia',
}

export const CLIENT_STATUSES = ['active', 'archived'] as const
export type ClientStatus = (typeof CLIENT_STATUSES)[number]
export const CLIENT_STATUS_LABEL: Record<ClientStatus, string> = { active: 'Activo', archived: 'Archivado' }

export const SERVICE_CATEGORIES = [
  'short_video',
  'long_video',
  'podcast',
  'ad',
  'audit',
  'strategy',
  'planning',
  'consulting',
  'other',
] as const
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number]
export const SERVICE_CATEGORY_LABEL: Record<ServiceCategory, string> = {
  short_video: 'Video corto',
  long_video: 'Video largo',
  podcast: 'Podcast',
  ad: 'Anuncio',
  audit: 'Auditoría',
  strategy: 'Estrategia',
  planning: 'Planificación',
  consulting: 'Consultoría y asesoría',
  other: 'Otro',
}

export const SERVICE_UNITS = ['video', 'episode', 'piece', 'month', 'hour', 'session', 'project', 'unit'] as const
export type ServiceUnit = (typeof SERVICE_UNITS)[number]
export const SERVICE_UNIT_LABEL: Record<ServiceUnit, string> = {
  video: 'Por video',
  episode: 'Por episodio',
  piece: 'Por pieza',
  month: 'Por mes',
  hour: 'Por hora',
  session: 'Por sesión',
  project: 'Por proyecto',
  unit: 'Por unidad',
}

/** Países frecuentes primero; el resto en orden alfabético. Códigos ISO 3166-1 alfa-2. */
export const COUNTRY_CODES = [
  'HN',
  'US',
  'MX',
  'GT',
  'SV',
  'NI',
  'CR',
  'PA',
  'ES',
  'AR',
  'BO',
  'BR',
  'CA',
  'CL',
  'CO',
  'CU',
  'DE',
  'DO',
  'EC',
  'FR',
  'GB',
  'IT',
  'PE',
  'PR',
  'PT',
  'PY',
  'UY',
  'VE',
] as const

const regionNames = typeof Intl !== 'undefined' ? new Intl.DisplayNames(['es'], { type: 'region' }) : null

export function countryName(code: string | null | undefined) {
  if (!code) return null
  try {
    return regionNames?.of(code) ?? code
  } catch {
    return code
  }
}

export function labelOf<T extends string>(map: Record<T, string>, value: string | null | undefined) {
  return (value && map[value as T]) || value || '—'
}
