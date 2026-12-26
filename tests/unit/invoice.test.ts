import { describe, expect, it } from 'vitest'
import { formatAmount } from '@/lib/format'
import { calculateInvoice, formatDecimal, parseDecimal, rescale, sumAmounts } from '@/lib/invoice-calc'
import { documentPayment, renderInvoiceHtml, type DocumentState, type InvoiceDocument } from '@/lib/invoice-document'

describe('vista previa de importes (mismo redondeo que la base)', () => {
  it('lee y escribe decimales exactos', () => {
    expect(parseDecimal('12.5', 2)).toBe(1250n)
    expect(parseDecimal('12.505', 2)).toBeNull()
    expect(parseDecimal('12.500', 2)).toBe(1250n)
    expect(parseDecimal('-1', 2)).toBeNull()
    expect(formatDecimal(5n, 2)).toBe('0.05')
  })

  it('redondea la mitad lejos de cero, como Postgres', () => {
    expect(rescale(15015n, 3, 2)).toBe(1502n)
    expect(rescale(-15015n, 3, 2)).toBe(-1502n)
  })

  it('coincide con la base: descuentos, impuesto y total', () => {
    const r = calculateInvoice(
      [
        { quantity: '1', unit_price: '100.10' },
        { quantity: '1.5', unit_price: '10.01', line_discount: '0.02' },
      ],
      '15.00',
      [{ id: 't', name: 'ISV', rate: '15' }],
      2,
    )
    expect(r).toMatchObject({ lines: ['100.10', '15.00'], subtotal: '115.10', total: '115.12' })
    expect(r.taxes[0]).toMatchObject({ base_amount: '100.10', amount: '15.02' })
  })

  it('A08: 23 entregables suman 375', () => {
    const r = calculateInvoice(
      [
        { quantity: '5', unit_price: '15' },
        { quantity: '3', unit_price: '15' },
        { quantity: '8', unit_price: '15' },
        { quantity: '7', unit_price: '19.29', line_discount: '0.03' },
      ],
      '',
      [],
      2,
    )
    expect(r.total).toBe('375.00')
  })

  it('una línea incompleta no suma', () => {
    const r = calculateInvoice([{ quantity: '', unit_price: '10' }], '', [], 2)
    expect(r.lines).toEqual([null])
    expect(r.total).toBe('0.00')
  })
})

const doc: InvoiceDocument = {
  schema: 1,
  number: 'EC-001',
  currency: 'USD',
  decimals: 2,
  issue_date: '2026-12-25',
  due_date: '2027-01-09',
  service_period_start: '2026-12-01',
  service_period_end: '2026-12-31',
  business: {
    name: '<script>alert(1)</script>',
    legal_name: null,
    tax_id: null,
    address: null,
    email: null,
    phone: null,
    accent: 'red;}</style>',
    payment_instructions: [{ title: 'Banco', lines: ['Cuenta "123"'] }],
  },
  client: { name: 'Agencia', email: null, phone: null, address: null, tax_id: null, country: 'HN' },
  items: [
    {
      item_type: 'service',
      service_name: 'Reel',
      unit: 'video',
      description: 'Reels',
      quantity: '5',
      unit_price: '15.00',
      line_discount: '0.00',
      line_total: '75.00',
      drive_url: 'https://drive.google.com/x?a=1&b=2',
      notes: null,
      end_client_name: 'Cliente A',
    },
    {
      item_type: 'service',
      service_name: null,
      unit: null,
      description: 'Sin enlace',
      quantity: '1',
      unit_price: '1.00',
      line_discount: '0.00',
      line_total: '1.00',
      drive_url: 'javascript:alert(1)',
      notes: null,
      end_client_name: null,
    },
  ],
  taxes: [],
  subtotal: '76.00',
  invoice_discount: '0.00',
  tax_total: '0.00',
  total: '76.00',
  notes: null,
  terms: null,
}

const payment = { paid: '20.00', balance: '56.00' }
const render = (d: InvoiceDocument, state: DocumentState = 'issued') =>
  renderInvoiceHtml(d, { state, payment, fontSrc: '/fonts/x.woff2' })

describe('plantilla del documento', () => {
  const html = render(doc)

  it('escapa el texto del usuario y no admite enlaces que no sean https', () => {
    expect(html).not.toContain('<script')
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('red;}')
    expect(html).toContain('Cuenta &quot;123&quot;')
  })

  it('el enlace de Drive abre en pestaña nueva con noopener noreferrer', () => {
    expect(html).toContain(
      '<a href="https://drive.google.com/x?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">',
    )
  })

  it('agrupa por cliente final con su subtotal', () => {
    expect(html).toContain('<td colspan="3" class="name">Cliente A</td><td class="n">75.00</td>')
    expect(html).toContain('Servicios generales')
  })

  it('pagado y saldo son los que entrega el sistema, no un cálculo de la plantilla', () => {
    const odd = renderInvoiceHtml(doc, { state: 'issued', payment: { paid: '1.11', balance: '2.22' }, fontSrc: '' })
    expect(odd).toContain('<dt>Pagado a la fecha</dt><dd>1.11</dd>')
    expect(odd).toContain(`<dt>Saldo a pagar (${doc.currency})</dt><dd>2.22</dd>`)
  })

  it('descuento e impuestos solo salen si existen', () => {
    expect(html).not.toContain('<dt>Descuento</dt>')
    const full = render({
      ...doc,
      invoice_discount: '1000.00',
      taxes: [{ name: 'ISV', rate: '15', base_amount: '1.00', amount: '0.15' }],
    })
    expect(full).toContain('<dt>Descuento</dt><dd>−1,000.00</dd>')
    expect(full).toContain('<dt>ISV 15%</dt><dd>0.15</dd>')
  })

  it('contrato y período por línea solo salen si existen; las facturas del esquema 1 siguen sirviendo', () => {
    expect(html).not.toContain('Contrato n.º')
    expect(html).not.toContain('Período: ')
    const items = [{ ...doc.items[0]!, service_period_start: '2026-10-15', service_period_end: '2026-11-14' }]
    const full = render({ ...doc, schema: 2, contract_number: 'C-7', items })
    expect(full).toContain('C-7')
    expect(full).toContain('Período: 15 oct 2026 – 14 nov 2026')
  })

  it('marca borradores y anuladas', () => {
    expect(render(doc, 'draft')).toContain('BORRADOR')
    expect(render(doc, 'void')).toContain('ANULADA')
    expect(html).not.toContain('class="watermark"')
  })

  it('un borrador debe su total; una emitida, el saldo de la base', () => {
    const source = { paid: '0.00', balance: '0.00', document: doc }
    expect(documentPayment({ ...source, status: 'draft' }).balance).toBe(doc.total)
    expect(documentPayment({ ...source, status: 'issued', balance: '5.00' }).balance).toBe('5.00')
  })
})

describe('importes del documento', () => {
  it('separa miles sin pasar por coma flotante', () => {
    expect(formatAmount('1234567890123456.78')).toBe('1,234,567,890,123,456.78')
    expect(formatAmount('-1000.5')).toBe('−1,000.5')
    expect(formatAmount('999')).toBe('999')
    expect(formatAmount('abc')).toBe('—')
  })

  it('el subtotal de un cliente final admite líneas de más de nueve cifras', () => {
    expect(sumAmounts(['1000000000.10', '0.05'], 2)).toBe('1000000000.15')
  })
})
