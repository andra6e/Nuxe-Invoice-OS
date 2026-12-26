/** Primer y último día del mes de `date` desplazado `offset` meses. */
export function monthRange(date: string, offset = 0) {
  const [y, m] = date.split('-').map(Number) as [number, number]
  const day = (d: Date) => d.toISOString().slice(0, 10)
  return [day(new Date(Date.UTC(y, m - 1 + offset, 1))), day(new Date(Date.UTC(y, m + offset, 0)))] as const
}

export function addDays(date: string, days: number) {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

type Dates = { issue_date: string; due_date: string; service_period_start: string; service_period_end: string }

/** Una factura nueva se fecha el día en que se hace, cubre ese mes y vence a los días del negocio (D-092). */
export function datesFrom(issue: string, dueDays: number): Dates {
  const [from, to] = monthRange(issue)
  return { issue_date: issue, due_date: addDays(issue, dueDays), service_period_start: from, service_period_end: to }
}

/** Al cambiar la emisión, el vencimiento y el período la siguen solo mientras sean los automáticos. */
export function moveIssue(now: Dates, issue: string, dueDays: number): Dates {
  if (!issue) return { ...now, issue_date: '' }
  const next = datesFrom(issue, dueDays)
  const auto = now.issue_date ? datesFrom(now.issue_date, dueDays) : null
  const ownDue = !!now.due_date && now.due_date !== auto?.due_date
  const ownPeriod =
    !!now.service_period_start &&
    (now.service_period_start !== auto?.service_period_start || now.service_period_end !== auto?.service_period_end)
  return {
    issue_date: issue,
    due_date: ownDue ? now.due_date : next.due_date,
    service_period_start: ownPeriod ? now.service_period_start : next.service_period_start,
    service_period_end: ownPeriod ? now.service_period_end : next.service_period_end,
  }
}
