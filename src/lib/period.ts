/** Períodos de los reportes: fechas civiles (YYYY-MM-DD) calculadas en UTC para que no dependan de la zona. */

export const PERIODS = [
  ['mes', 'Este mes'],
  ['mes-anterior', 'Mes anterior'],
  ['3m', 'Últimos 3 meses'],
  ['6m', 'Últimos 6 meses'],
  ['trimestre', 'Este trimestre'],
  ['anio', 'Este año'],
  ['anio-anterior', 'Año anterior'],
  ['12m', 'Últimos 12 meses'],
  ['todo', 'Todo el historial'],
  ['rango', 'Elegir fechas'],
] as const

type Preset = (typeof PERIODS)[number][0]
/** Un preajuste, un mes («2027-01») o un año completo («2027»). */
export type PeriodKey = Preset | (string & {})
export type Range = { from: string; to: string }
export type Period = {
  key: PeriodKey
  /** En minúscula, para usarlo dentro de una frase. */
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

export const MONTH_NAMES = MONTHS
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** «2027-01» → «Enero 2027». */
export const monthTitle = (month: string) => {
  const [y, m] = month.split('-')
  return `${capitalize(MONTHS[Number(m) - 1] ?? '')} ${y}`
}
/** Texto del selector: el mes con su nombre, o el preajuste elegido. */
export function periodTitle(p: Pick<Period, 'key' | 'from' | 'label'>) {
  if (p.key === 'mes' || p.key === 'mes-anterior' || /^\d{4}-\d{2}$/.test(p.key)) return monthTitle(p.from!.slice(0, 7))
  if (/^\d{4}$/.test(p.key)) return `Año ${p.key}`
  return PERIODS.find(([k]) => k === p.key)?.[1] ?? capitalize(p.label)
}

/** Período de servicio para una tabla: «Dic 2026», «1–15 dic 2026» o «15 nov – 14 dic 2026». */
export function shortRange(from: string | null, to: string | null) {
  if (!from || !to) return null
  const [fy, fm, fd] = from.split('-').map(Number) as [number, number, number]
  const [ty, tm, td] = to.split('-').map(Number) as [number, number, number]
  const name = (m: number) => MONTHS[m - 1]!.slice(0, 3)
  if (fy === ty && fm === tm) {
    if (fd === 1 && td === new Date(Date.UTC(ty, tm, 0)).getUTCDate()) return `${capitalize(name(tm))} ${ty}`
    return `${fd === td ? '' : `${fd}–`}${td} ${name(tm)} ${ty}`
  }
  return `${fd} ${name(fm)}${fy === ty ? '' : ` ${fy}`} – ${td} ${name(tm)} ${ty}`
}

/** Período de servicio dentro de una frase: «diciembre de 2026», «1–15 de diciembre de 2026» o «noviembre – diciembre de 2026». */
export function longRange(from: string | null, to: string | null) {
  if (!from || !to) return null
  const [fy, fm, fd] = from.split('-').map(Number) as [number, number, number]
  const [ty, tm, td] = to.split('-').map(Number) as [number, number, number]
  const whole = fd === 1 && td === new Date(Date.UTC(ty, tm, 0)).getUTCDate()
  const [a, b] = [MONTHS[fm - 1]!, `${MONTHS[tm - 1]} de ${ty}`]
  const year = fy === ty ? '' : ` de ${fy}`
  if (fy === ty && fm === tm) return whole ? b : `${fd === td ? '' : `${fd}–`}${td} de ${b}`
  return whole ? `${a}${year} – ${b}` : `${fd} de ${a}${year} – ${td} de ${b}`
}

/** Años del selector: desde el primero con registros hasta el siguiente al último, sin ninguno escrito a mano. */
export function yearOptions(range: { min: number | null; max: number | null } | null, today: string) {
  const now = Number(today.slice(0, 4))
  const first = Math.min(range?.min ?? now, now)
  const last = Math.max(range?.max ?? now, now) + 1
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}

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
  const asked = input.periodo ?? ''
  const exact = /^(\d{4})(?:-(0[1-9]|1[0-2]))?$/.exec(asked)
  if (exact && Number(exact[1]) >= 1900) {
    const year = Number(exact[1])
    if (!exact[2]) return calendar(asked, `${year}`, iso(year, 0, 1), 12, today)
    const first = iso(year, Number(exact[2]) - 1, 1)
    return calendar(asked, `${MONTHS[Number(exact[2]) - 1]} de ${year}`, first, 1, today)
  }
  const key = PERIODS.some(([k]) => k === asked) ? asked : fallback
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
    case '3m':
    case '6m': {
      const n = key === '3m' ? 3 : 6
      return calendar(key, `últimos ${n} meses`, addMonths(iso(y, m - 1, 1), 1 - n), n, today)
    }
    case 'anio-anterior':
      return calendar(key, `${y - 1}`, iso(y - 1, 0, 1), 12, today)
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
