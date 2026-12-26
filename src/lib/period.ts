/** Períodos de los reportes: fechas civiles (YYYY-MM-DD) calculadas en UTC para que no dependan de la zona. */

export const PERIODS = [
  ['mes', 'Este mes'],
  ['mes-anterior', 'Mes anterior'],
  ['trimestre', 'Este trimestre'],
  ['anio', 'Este año'],
  ['12m', 'Últimos 12 meses'],
  ['todo', 'Todo el historial'],
  ['rango', 'Elegir fechas'],
] as const

export type PeriodKey = (typeof PERIODS)[number][0]
export type Range = { from: string; to: string }
export type Period = {
  key: PeriodKey
  label: string
  /** null = sin límite (todo el historial). */
  from: string | null
  to: string | null
  /** El período incluye días que todavía no han pasado. */
  inProgress: boolean
  /** Período anterior completo; null si no hay con qué comparar. */
  previous: Range | null
  /** Lo mismo, pero solo hasta el mismo día relativo si el actual está en curso (FINANCIAL_RULES §6). */
  previousToDate: Range | null
}

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10)
const parts = (s: string) => s.split('-').map(Number) as [number, number, number]
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate()

export const addDays = (s: string, n: number) => {
  const [y, m, d] = parts(s)
  return iso(y, m - 1, d + n)
}
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

/** El mismo día `n` meses después (o antes), sin pasar del último día del mes: 31 mar − 1 = 28 feb. */
export function addMonths(s: string, n: number) {
  const [y, m, d] = parts(s)
  const total = y * 12 + (m - 1) + n
  const ny = Math.floor(total / 12)
  const nm = total - ny * 12
  return iso(ny, nm, Math.min(d, lastDay(ny, nm)))
}

/** Tramo de meses completos que empieza en `from`; se compara con los mismos meses inmediatamente anteriores. */
function calendar(key: PeriodKey, label: string, from: string, months: number, today: string): Period {
  const to = addDays(addMonths(from, months), -1)
  const previous = { from: addMonths(from, -months), to: addDays(from, -1) }
  const inProgress = today >= from && today < to
  // Cortado al mismo día relativo y nunca más allá del período anterior.
  const cut = addMonths(today, -months)
  return {
    key,
    label,
    from,
    to,
    inProgress,
    previous,
    previousToDate: inProgress ? { from: previous.from, to: cut < previous.to ? cut : previous.to } : previous,
  }
}

const isDate = (s: string | null | undefined): s is string =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s

export function resolvePeriod(
  input: { periodo?: string | null; desde?: string | null; hasta?: string | null },
  today: string,
  fallback: PeriodKey = 'mes',
): Period {
  const [y, m] = parts(today)
  const key = PERIODS.some(([k]) => k === input.periodo) ? (input.periodo as PeriodKey) : fallback
  const month = (from: string) => {
    const [fy, fm] = parts(from)
    return `${MONTHS[fm - 1]} de ${fy}`
  }
  switch (key) {
    case 'mes-anterior': {
      const from = addMonths(iso(y, m - 1, 1), -1)
      return calendar(key, month(from), from, 1, today)
    }
    case 'trimestre': {
      const q = Math.floor((m - 1) / 3)
      return calendar(key, `trimestre ${q + 1} de ${y}`, iso(y, q * 3, 1), 3, today)
    }
    case 'anio':
      return calendar(key, `${y}`, iso(y, 0, 1), 12, today)
    case '12m':
      return calendar(key, 'últimos 12 meses', addMonths(iso(y, m - 1, 1), -11), 12, today)
    case 'todo':
      return {
        key,
        label: 'todo el historial',
        from: null,
        to: null,
        inProgress: false,
        previous: null,
        previousToDate: null,
      }
    case 'rango': {
      if (isDate(input.desde) && isDate(input.hasta) && input.desde <= input.hasta) {
        const days = daysBetween(input.desde, input.hasta) + 1
        const previous = { from: addDays(input.desde, -days), to: addDays(input.desde, -1) }
        const inProgress = today >= input.desde && today < input.hasta
        return {
          key,
          label: 'fechas elegidas',
          from: input.desde,
          to: input.hasta,
          inProgress,
          previous,
          previousToDate: inProgress ? { from: previous.from, to: addDays(today, -days) } : previous,
        }
      }
      break
    }
  }
  const from = iso(y, m - 1, 1)
  return calendar('mes', month(from), from, 1, today)
}
