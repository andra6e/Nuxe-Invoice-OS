/**
 * Plantilla única de la factura (D-014, D-050): A4, fondo negro, Inter. La misma función dibuja la vista web,
 * la vista previa del editor, el enlace público, el portal, el PDF y el PNG, a partir del documento que
 * entrega la base (snapshot o borrador). Devuelve HTML autónomo, sin scripts, que `paginateDocument`
 * reparte en páginas. Todo texto del usuario se escapa. Aquí no se calcula ningún importe que cobre alguien:
 * total, pagado y saldo llegan de la base.
 */
import { countryName } from './catalog'
import { formatAmount, formatDate } from './format'
import { parseDecimal, sumAmounts } from './invoice-calc'

export type DocumentItem = {
  item_type: 'service' | 'expense_reimbursement' | 'other'
  service_name: string | null
  unit: string | null
  description: string
  quantity: string
  unit_price: string
  line_discount: string
  line_total: string
  drive_url: string | null
  notes: string | null
  end_client_name: string | null
  /** Desde el esquema 2: período propio de la línea, si no es el de toda la factura. */
  service_period_start?: string | null
  service_period_end?: string | null
}

export type InvoiceDocument = {
  /** 1: facturas emitidas antes de la migración 9 (sin contrato ni períodos por línea). */
  schema: 1 | 2
  number: string | null
  contract_number?: string | null
  currency: string
  decimals: number
  issue_date: string | null
  due_date: string | null
  service_period_start: string | null
  service_period_end: string | null
  business: {
    name: string
    legal_name: string | null
    tax_id: string | null
    address: string | null
    email: string | null
    phone: string | null
    accent: string | null
    payment_instructions: { title: string; lines: string[] }[]
  }
  client: {
    name: string
    email: string | null
    phone: string | null
    address: string | null
    tax_id: string | null
    country: string | null
  }
  items: DocumentItem[]
  taxes: { name: string; rate: string; base_amount: string; amount: string }[]
  subtotal: string
  invoice_discount: string
  tax_total: string
  total: string
  notes: string | null
  terms: string | null
}

export type DocumentState = 'draft' | 'issued' | 'void'

/** Cobrado y saldo a la fecha, calculados por la base. No forman parte del snapshot: cambian con cada cobro. */
export type DocumentPayment = { paid: string; balance: string }

/** Un borrador todavía no tiene saldo en la base: lo que se cobrará es su total. */
export function documentPayment(source: {
  status: DocumentState
  paid: string
  balance: string
  document: InvoiceDocument
}): DocumentPayment {
  return { paid: source.paid, balance: source.status === 'draft' ? source.document.total : source.balance }
}

/** Cambia al modificar el diseño: los archivos guardados con otra versión se conservan aparte. */
export const TEMPLATE_VERSION = 'v2'

/** A4 a 96 ppp. */
export const PAGE_WIDTH = 794
export const PAGE_HEIGHT = 1123
/** Separación entre páginas en la vista previa. */
export const PREVIEW_GAP = 20
export const DOCUMENT_FONT_PATH = '/fonts/inter-latin.woff2'

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const esc = (value: string | null | undefined) => (value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]!)
/** Los saltos de línea se respetan con `white-space: pre-line`, para poder cortar el texto entre renglones. */
const text = (value: string | null | undefined) => esc(value).replace(/\r\n?/g, '\n')

export const safeUrl = (url: string | null) => (url && /^https:\/\/[^\s<>"]+$/.test(url) ? url : null)

export function servicePeriodLabel(start: string | null | undefined, end: string | null | undefined) {
  if (!start || !end) return null
  return start === end ? formatDate(start) : `${formatDate(start)} – ${formatDate(end)}`
}

/** Agrupa por cliente final respetando el orden en que aparecen. */
export function groupByEndClient(items: DocumentItem[]) {
  const groups = new Map<string, DocumentItem[]>()
  for (const item of items) {
    const key = item.end_client_name ?? ''
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups].map(([name, rows]) => ({ name: name || null, rows }))
}

export type RenderOptions = {
  state: DocumentState
  payment: DocumentPayment
  fontSrc: string
  /** Vista previa en pantalla: páginas separadas sobre el fondo de la aplicación. */
  preview?: boolean
}

export function renderInvoiceHtml(doc: InvoiceDocument, { state, payment, fontSrc, preview }: RenderOptions) {
  const amount = (value: string) => esc(formatAmount(value))
  const currency = esc(doc.currency)
  const period = servicePeriodLabel(doc.service_period_start, doc.service_period_end)
  const isPositive = (value: string) => (parseDecimal(value, doc.decimals, 14) ?? 0n) > 0n
  const title = doc.number ? `Factura ${doc.number}` : 'Borrador de factura'

  const party = (label: string, name: string, details: (string | null | undefined)[]) =>
    `<div><p class="label">${label}</p><p class="party">${esc(name)}</p>${details
      .filter(Boolean)
      .map((d) => `<p class="pre">${text(d)}</p>`)
      .join('')}</div>`

  const issuer = party('De', doc.business.name, [
    doc.business.legal_name !== doc.business.name ? doc.business.legal_name : null,
    doc.business.tax_id ? `RTN ${doc.business.tax_id}` : null,
    doc.business.address,
    doc.business.email,
    doc.business.phone,
  ])
  const client = party('Facturar a', doc.client.name, [
    doc.client.tax_id ? `RTN ${doc.client.tax_id}` : null,
    doc.client.address,
    doc.client.country ? countryName(doc.client.country) : null,
    doc.client.email,
    doc.client.phone,
  ])

  const info: [string, string][] = [
    ['Factura n.º', doc.number ?? 'Borrador'],
    ['Fecha', doc.issue_date ? formatDate(doc.issue_date) : 'Al emitir'],
    ['Vence', formatDate(doc.due_date, doc.issue_date && doc.number ? 'Sin vencimiento' : 'Al emitir')],
  ]
  if (doc.contract_number) info.push(['Contrato n.º', doc.contract_number])
  if (period) info.push(['Período de servicio', period])
  const infoCells = info.map(
    ([k, v], i) => `<div${i > 3 ? ' class="wide"' : ''}><p class="label">${k}</p><p>${esc(v)}</p></div>`,
  )

  const row = (item: DocumentItem) => {
    const url = safeUrl(item.drive_url)
    const own = servicePeriodLabel(item.service_period_start, item.service_period_end)
    // El primer renglón es el título de la línea; el resto, su detalle.
    const [heading = '', ...rest] = item.description.trim().split(/\r?\n/)
    const parts = [
      `<p class="part text pre title">${text(heading)}</p>`,
      rest.length ? `<p class="part text pre detail">${text(rest.join('\n'))}</p>` : '',
      own && own !== period ? `<p class="part detail">Período: ${esc(own)}</p>` : '',
      item.notes ? `<p class="part text pre detail">${text(item.notes)}</p>` : '',
      isPositive(item.line_discount) ? `<p class="part detail">Descuento: −${amount(item.line_discount)}</p>` : '',
      url
        ? `<p class="part detail"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Ver archivos entregados</a></p>`
        : '',
    ].join('')
    return `<tr><td>${parts}</td><td class="n">${esc(item.quantity)}</td><td class="n">${amount(item.unit_price)}</td><td class="n">${amount(item.line_total)}</td></tr>`
  }

  const groups = groupByEndClient(doc.items)
  const grouped = groups.some((g) => g.name)
  const rows = doc.items.length
    ? groups
        .map((group) => {
          if (!grouped) return group.rows.map(row).join('')
          const subtotal = sumAmounts(
            group.rows.map((r) => r.line_total),
            doc.decimals,
          )
          return `<tr class="group"><td colspan="3" class="name">${esc(group.name ?? 'Servicios generales')}</td><td class="n">${amount(subtotal)}</td></tr>${group.rows.map(row).join('')}`
        })
        .join('')
    : '<tr><td colspan="4" class="detail">Sin líneas todavía</td></tr>'

  const totals: [string, string, string?][] = [
    ['Subtotal', amount(doc.subtotal), 'rule'],
    ...(isPositive(doc.invoice_discount)
      ? [['Descuento', `−${amount(doc.invoice_discount)}`] as [string, string]]
      : []),
    ...doc.taxes.map((t) => [`${esc(t.name)} ${esc(t.rate)}%`, amount(t.amount)] as [string, string]),
    ['Total', amount(doc.total), 'rule'],
    ['Pagado a la fecha', amount(payment.paid)],
    [`Saldo a pagar (${currency})`, amount(payment.balance), 'rule due'],
  ]

  const section = (heading: string, value: string | null) =>
    value ? `<section data-kind="text"><h2>${heading}</h2><p class="text pre">${text(value.trim())}</p></section>` : ''

  const methods = doc.business.payment_instructions
  const methodRows = methods
    .filter((_, i) => i % 2 === 0)
    .map((_, i) => {
      const cells = methods
        .slice(i * 2, i * 2 + 2)
        .map((m) => `<div><h3>${esc(m.title)}</h3>${m.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>`)
      return `<div class="methods-row">${cells.join('')}</div>`
    })
    .join('')

  const watermark = state === 'draft' ? 'BORRADOR' : state === 'void' ? 'ANULADA' : ''

  return `<!doctype html>
<html lang="es"${preview ? ' class="preview"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${PAGE_WIDTH}">
<title>${esc(title)} · ${esc(doc.business.name)}</title>
<style>
@font-face { font-family: 'Doc'; src: url('${fontSrc}') format('woff2'); font-weight: 100 900; font-display: block; }
@page { size: A4; margin: 0; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { background: #000; }
body { width: 210mm; font: 9.5pt/1.34 'Doc', system-ui, -apple-system, 'Segoe UI', sans-serif; color: #fff; text-rendering: geometricPrecision; -webkit-text-size-adjust: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
#flow { padding: 45pt 54pt; }
#flow[hidden] { display: none; }
.page { position: relative; width: 210mm; height: 297mm; overflow: hidden; background: #000; break-after: page; break-inside: avoid; }
.page:last-child { break-after: auto; }
.running { position: absolute; top: 45pt; left: 54pt; right: 54pt; display: flex; justify-content: space-between; gap: 24pt; font-size: 7.5pt; line-height: 1.3; letter-spacing: 0.7pt; text-transform: uppercase; color: #d8d8d8; }
.running span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.running .number { display: none; }
.next .running .number { display: inline; }
.body { position: absolute; top: 80pt; bottom: 58pt; left: 54pt; right: 54pt; }
.next .body { top: 79pt; }
.foot { position: absolute; bottom: 34pt; left: 54pt; right: 54pt; text-align: right; font-size: 7.5pt; line-height: 1.3; color: #aaa; }
.pre { white-space: pre-line; }
p, td, h1, h2, h3 { overflow-wrap: anywhere; }
h1 { font-size: 38pt; line-height: 1.1; font-weight: 700; letter-spacing: -0.95pt; }
.label, th { font-size: 7.5pt; line-height: 1.4; font-weight: 400; letter-spacing: 0.35pt; text-transform: uppercase; color: #aaa; }
.parties { display: grid; grid-template-columns: 5000fr 4752fr; margin-top: 16pt; padding: 7pt 0 8pt; border-top: 0.5pt solid #484848; }
.parties > div { padding-right: 18pt; }
.party { font-weight: 700; }
.info { display: grid; grid-template-columns: repeat(4, 1fr); row-gap: 8pt; padding-top: 7pt; border-top: 0.5pt solid #484848; }
.info.fluid { grid-template-columns: 1fr 1fr 1fr auto; }
.info .wide { grid-column: span 2; }
.info > div { padding-right: 10pt; }
.info p + p { font-weight: 700; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; margin-top: 18pt; }
.next table:first-child { margin-top: 0; }
th { text-align: left; vertical-align: middle; padding: 5pt 0; border: solid #484848; border-width: 0.5pt 0; }
td { vertical-align: top; padding: 6pt 0 7pt; border-bottom: 0.5pt solid #2e2e2e; }
td:first-child { padding-right: 16pt; }
th.n, td.n { text-align: right; }
td.n { font-variant-numeric: tabular-nums; white-space: nowrap; overflow-wrap: normal; }
.title { font-weight: 700; }
.group td { padding: 11pt 0 5pt; font-weight: 700; border-bottom-color: #484848; }
.detail { font-size: 8.5pt; line-height: 1.38; color: #cfcfcf; }
td .detail { margin-top: 2pt; }
a { color: inherit; text-decoration: underline; text-decoration-thickness: 0.5pt; text-underline-offset: 2pt; }
.totals { width: 220pt; margin: 10pt 0 0 auto; font-variant-numeric: tabular-nums; }
.totals div { display: flex; justify-content: space-between; align-items: baseline; gap: 12pt; padding: 2.5pt 0 3pt; }
.totals dt { color: #aaa; }
.totals dd { white-space: nowrap; font-weight: 700; }
.totals .rule { border-top: 0.5pt solid #484848; }
.totals .due dt { font-size: 11pt; font-weight: 700; color: #fff; }
.totals .due dd { font-size: 13pt; font-weight: 700; }
section { margin-top: 16pt; }
.next section:first-child { margin-top: 0; }
h2 { font-size: 11pt; line-height: 1.3; font-weight: 700; margin-bottom: 5pt; }
.methods-row { display: grid; grid-template-columns: 5000fr 4752fr; padding: 5pt 0 6pt; border-top: 0.5pt solid #484848; font-size: 8.5pt; line-height: 1.34; }
.methods-row > div { padding-right: 18pt; }
h3 { font-size: inherit; line-height: inherit; font-weight: 700; }
.watermark { position: absolute; top: 122mm; left: 0; right: 0; text-align: center; font-size: 78pt; line-height: 1; font-weight: 700; letter-spacing: 6pt; color: ${state === 'void' ? 'rgba(255,92,104,0.34)' : 'rgba(255,255,255,0.1)'}; transform: rotate(-24deg); pointer-events: none; }
@media screen {
  .preview, .preview body { background: transparent; }
  .preview #flow { background: #000; }
  .preview .page + .page { margin-top: ${PREVIEW_GAP}px; }
}
</style>
</head>
<body>
<template id="page-template"><article class="page"><header class="running"><span>Factura<span class="number"> ${esc(doc.number ?? 'en borrador')}</span></span><span>${esc(doc.business.name)}</span></header><div class="body"></div><footer class="foot"></footer>${watermark ? `<div class="watermark" aria-hidden="true">${watermark}</div>` : ''}</article></template>
<template id="table-template"><table class="items"><colgroup><col style="width:54.88%"><col style="width:9.23%"><col style="width:17.43%"><col style="width:18.46%"></colgroup><thead><tr><th>Detalle</th><th class="n">Cant.</th><th class="n">Precio (${currency})</th><th class="n">Importe (${currency})</th></tr></thead><tbody></tbody></table></template>
<main id="pages"></main>
<div id="flow">
<h1>${state === 'void' ? 'FACTURA ANULADA' : 'FACTURA'}</h1>
<div class="parties">${issuer}${client}</div>
<div class="info${info.length === 4 ? ' fluid' : ''}">${infoCells.join('')}</div>
<table data-kind="table"><tbody>${rows}</tbody></table>
<dl class="totals" data-kind="totals">${totals.map(([k, v, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
${section('Notas', doc.notes)}
${section('Condiciones de pago', doc.terms)}
${methodRows ? `<section data-kind="methods"><h2>Medios de pago</h2>${methodRows}</section>` : ''}
</div>
</body>
</html>`
}
