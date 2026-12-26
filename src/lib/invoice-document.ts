/**
 * Plantilla única de la factura (D-014). La misma función dibuja la vista web, la vista previa del editor,
 * el enlace público, el PDF y el PNG, a partir del documento que entrega la base (snapshot o borrador).
 * Devuelve HTML autónomo (sin Tailwind ni scripts). Todo texto del usuario se escapa.
 */
import { countryName } from './catalog'
import { formatDate, formatMoney } from './format'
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
}

export type InvoiceDocument = {
  schema: 1
  number: string | null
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

/** Carta (8.5 × 11 pulgadas) a 96 ppp. */
export const PAGE_WIDTH = 816
export const PAGE_HEIGHT = 1056
export const DOCUMENT_FONT_PATH = '/fonts/geist-latin.woff2'

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const esc = (value: string | null | undefined) => (value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]!)
const lines = (value: string | null | undefined) => esc(value).replace(/\r?\n/g, '<br>')

export const safeAccent = (accent: string | null | undefined) =>
  accent && /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : '#2BD2C1'

const safeUrl = (url: string | null) => (url && /^https:\/\/[^\s<>"]+$/.test(url) ? url : null)

export function servicePeriodLabel(start: string | null, end: string | null) {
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

export function renderInvoiceHtml(doc: InvoiceDocument, { state, fontSrc }: { state: DocumentState; fontSrc: string }) {
  const money = (amount: string) => esc(formatMoney(amount, doc.currency))
  const accent = safeAccent(doc.business.accent)
  const period = servicePeriodLabel(doc.service_period_start, doc.service_period_end)
  const isPositive = (amount: string) => (parseDecimal(amount, doc.decimals) ?? 0n) > 0n

  const issuer = [
    doc.business.legal_name !== doc.business.name ? doc.business.legal_name : null,
    doc.business.tax_id ? `RTN ${doc.business.tax_id}` : null,
    doc.business.address,
    [doc.business.email, doc.business.phone].filter(Boolean).join(' · '),
  ].filter(Boolean)

  const client = [
    doc.client.tax_id ? `RTN ${doc.client.tax_id}` : null,
    doc.client.address,
    doc.client.country ? countryName(doc.client.country) : null,
    [doc.client.email, doc.client.phone].filter(Boolean).join(' · '),
  ].filter(Boolean)

  const meta: [string, string][] = [
    ['Emisión', doc.issue_date ? formatDate(doc.issue_date) : 'Al emitir'],
    ['Vencimiento', doc.due_date ? formatDate(doc.due_date) : 'Al emitir'],
  ]
  if (period) meta.push(['Período de servicio', period])
  meta.push(['Moneda', doc.currency])

  const row = (item: DocumentItem) => {
    const url = safeUrl(item.drive_url)
    const extra = [
      item.notes ? `<span class="note">${lines(item.notes)}</span>` : '',
      isPositive(item.line_discount) ? `<span class="note">Descuento: ${money(item.line_discount)}</span>` : '',
      url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Ver archivos ↗</a>` : '',
    ].join('')
    return `<tr><td><span class="desc">${lines(item.description)}</span>${extra}</td><td class="n">${esc(item.quantity)}</td><td class="n">${money(item.unit_price)}</td><td class="n strong">${money(item.line_total)}</td></tr>`
  }

  const groups = groupByEndClient(doc.items)
  const grouped = groups.some((g) => g.name)
  const body = doc.items.length
    ? groups
        .map((group) => {
          if (!grouped) return group.rows.map(row).join('')
          const subtotal = sumAmounts(
            group.rows.map((r) => r.line_total),
            doc.decimals,
          )
          return `<tr class="group"><td colspan="3">${esc(group.name ?? 'Servicios generales')}</td><td class="n">${money(subtotal)}</td></tr>${group.rows.map(row).join('')}`
        })
        .join('')
    : '<tr><td colspan="4" class="empty">Sin líneas todavía</td></tr>'

  const totals = [
    ['Subtotal', money(doc.subtotal)],
    ...(isPositive(doc.invoice_discount) ? [['Descuento', `−${money(doc.invoice_discount)}`]] : []),
    ...doc.taxes.map((t) => [`${esc(t.name)} ${esc(t.rate)}%`, money(t.amount)]),
  ]

  const payments = doc.business.payment_instructions
    .map(
      (m) =>
        `<div class="method"><strong>${esc(m.title)}</strong>${m.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div>`,
    )
    .join('')

  const watermark = state === 'draft' ? 'BORRADOR' : state === 'void' ? 'ANULADA' : ''
  const title = doc.number ? `Factura ${doc.number}` : 'Borrador de factura'

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${PAGE_WIDTH}">
<title>${esc(title)} · ${esc(doc.business.name)}</title>
<style>
@font-face { font-family: 'Doc'; src: url('${fontSrc}') format('woff2'); font-weight: 100 900; font-display: block; }
@page { size: Letter; margin: 0; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { background: #fff; }
body { font: 12px/1.45 'Doc', system-ui, -apple-system, 'Segoe UI', sans-serif; color: #16181d; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet { position: relative; width: ${PAGE_WIDTH}px; min-height: ${PAGE_HEIGHT}px; padding: 44px 52px 36px; overflow: hidden; }
.bar { position: absolute; inset: 0 0 auto; height: 6px; background: ${accent}; }
.top { display: flex; justify-content: space-between; gap: 32px; }
.brand { min-width: 0; }
.brand h1 { font-size: 21px; font-weight: 650; letter-spacing: -0.01em; line-height: 1.25; }
.brand p { color: #5b606b; }
.doc { text-align: right; flex: none; }
.doc .label { font-size: 11px; font-weight: 600; letter-spacing: 0.16em; color: #5b606b; }
.doc .number { font-size: 24px; font-weight: 650; letter-spacing: -0.02em; line-height: 1.3; }
.meta { margin-top: 8px; border-collapse: collapse; margin-left: auto; }
.meta th { font-weight: 400; color: #5b606b; text-align: left; padding: 1px 16px 1px 0; }
.meta td { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.bill { margin-top: 22px; padding: 10px 14px; border-left: 3px solid ${accent}; background: #f6f7f8; border-radius: 0 8px 8px 0; }
.eyebrow { font-size: 10.5px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #5b606b; }
.bill h2 { font-size: 15px; font-weight: 600; margin-top: 2px; }
.bill p { color: #5b606b; }
table.items { width: 100%; border-collapse: collapse; margin-top: 20px; table-layout: fixed; }
.items thead { display: table-header-group; }
.items th { font-size: 10.5px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #5b606b; text-align: left; padding: 0 0 8px; border-bottom: 1.5px solid #16181d; }
.items th.n, .items td.n { text-align: right; font-variant-numeric: tabular-nums; }
.items td { padding: 7px 0; border-bottom: 1px solid #e6e7ea; vertical-align: top; overflow-wrap: anywhere; }
.items td.n { padding-left: 12px; white-space: nowrap; overflow-wrap: normal; }
.items tr { break-inside: avoid; }
.items tr.group { break-after: avoid; }
.items tr.group td { padding: 10px 0 5px; font-weight: 600; border-bottom: 1px solid #16181d; }
.items tr.group td:first-child { border-left: 0; }
.items .empty { color: #8a8f99; text-align: center; padding: 24px 0; }
.desc { display: block; }
.note { display: block; font-size: 11.5px; color: #5b606b; }
a { display: inline-block; font-size: 11.5px; color: #0f5fbd; text-decoration: none; }
.strong { font-weight: 600; }
.totals { width: 296px; margin: 12px 0 0 auto; break-inside: avoid; }
.totals div { display: flex; justify-content: space-between; gap: 16px; padding: 3px 0; font-variant-numeric: tabular-nums; }
.totals span:first-child { color: #5b606b; }
.totals .grand { margin-top: 6px; padding-top: 10px; border-top: 2px solid ${accent}; font-size: 18px; font-weight: 650; }
.totals .grand span:first-child { color: #16181d; }
section { margin-top: 18px; break-inside: avoid; }
section p { color: #3f444d; margin-top: 4px; }
.methods { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
.method { flex: 1 1 200px; border: 1px solid #e6e7ea; border-radius: 8px; padding: 10px 12px; }
.method strong { display: block; font-weight: 600; }
.method span { display: block; color: #3f444d; overflow-wrap: anywhere; }
.watermark { position: absolute; top: 430px; left: 0; right: 0; text-align: center; font-size: 104px; font-weight: 700; letter-spacing: 0.08em; color: ${state === 'void' ? 'rgba(200,30,45,0.16)' : 'rgba(22,24,29,0.07)'}; transform: rotate(-24deg); pointer-events: none; }
@media print {
  @page { margin: 40px 0; }
  @page :first { margin-top: 0; }
  .sheet { min-height: 0; padding-bottom: 0; }
  .watermark { position: fixed; }
}
</style>
</head>
<body>
<main class="sheet">
<div class="bar"></div>
${watermark ? `<div class="watermark" aria-hidden="true">${watermark}</div>` : ''}
<header class="top">
<div class="brand"><h1>${esc(doc.business.name)}</h1>${issuer.map((l) => `<p>${lines(l)}</p>`).join('')}</div>
<div class="doc">
<div class="label">FACTURA${state === 'void' ? ' · ANULADA' : ''}</div>
<div class="number">${esc(doc.number ?? 'Borrador')}</div>
<table class="meta"><tbody>${meta.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
</div>
</header>
<div class="bill"><div class="eyebrow">Facturar a</div><h2>${esc(doc.client.name)}</h2>${client.map((l) => `<p>${lines(l)}</p>`).join('')}</div>
<table class="items">
<colgroup><col><col style="width:64px"><col style="width:112px"><col style="width:120px"></colgroup>
<thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">Importe</th></tr></thead>
<tbody>${body}</tbody>
</table>
<div class="totals">${totals.map(([k, v]) => `<div><span>${k}</span><span>${v}</span></div>`).join('')}<div class="grand"><span>Total</span><span>${money(doc.total)}</span></div></div>
${payments ? `<section><div class="eyebrow">Cómo pagar</div><div class="methods">${payments}</div></section>` : ''}
${doc.notes ? `<section><div class="eyebrow">Notas</div><p>${lines(doc.notes)}</p></section>` : ''}
${doc.terms ? `<section><div class="eyebrow">Términos</div><p>${lines(doc.terms)}</p></section>` : ''}
</main>
</body>
</html>`
}
