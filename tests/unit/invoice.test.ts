import { describe, expect, it } from 'vitest'
import { calculateInvoice, formatDecimal, parseDecimal, rescale } from '@/lib/invoice-calc'
import { renderInvoiceHtml, type InvoiceDocument } from '@/lib/invoice-document'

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

describe('plantilla del documento', () => {
  const html = renderInvoiceHtml(doc, { state: 'issued', fontSrc: '/fonts/x.woff2' })

  it('escapa el texto del usuario y no admite enlaces que no sean https', () => {
    expect(html).not.toContain('<script>')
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
    expect(html).toContain('<td colspan="3">Cliente A</td><td class="n">$75.00</td>')
    expect(html).toContain('Servicios generales')
  })

  it('marca borradores y anuladas', () => {
    expect(renderInvoiceHtml(doc, { state: 'draft', fontSrc: '' })).toContain('BORRADOR')
    expect(renderInvoiceHtml(doc, { state: 'void', fontSrc: '' })).toContain('ANULADA')
    expect(html).not.toContain('class="watermark"')
  })
})
