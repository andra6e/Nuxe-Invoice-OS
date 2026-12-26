// Reparto en páginas del PDF (D-051), con un Chrome real: sin motor de maquetación no se puede comprobar.
// Se omite si el equipo no tiene Chrome ni Edge (o CHROME_PATH).
import { existsSync, readFileSync } from 'node:fs'
import puppeteer, { type Browser, type Page } from 'puppeteer-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { renderInvoiceHtml, type DocumentItem, type InvoiceDocument } from '@/lib/invoice-document'
import { paginateDocument } from '@/lib/paginate-document'
import { LOCAL_BROWSERS, renderDocumentFile } from '@/server/render-document'

const chrome = process.env.CHROME_PATH || LOCAL_BROWSERS.find((p) => existsSync(p))
const font = `data:font/woff2;base64,${readFileSync('public/fonts/inter-latin.woff2').toString('base64')}`
const payment = { paid: '0.00', balance: '100.00' }

const item = (n: number, extra: Partial<DocumentItem> = {}): DocumentItem => ({
  item_type: 'service',
  service_name: null,
  unit: null,
  description: `Línea ${n}`,
  quantity: '1',
  unit_price: '100.00',
  line_discount: '0.00',
  line_total: '100.00',
  drive_url: null,
  notes: null,
  end_client_name: null,
  ...extra,
})
const invoice = (items: DocumentItem[], extra: Partial<InvoiceDocument> = {}): InvoiceDocument => ({
  schema: 2,
  number: 'AAA-001',
  currency: 'USD',
  decimals: 2,
  issue_date: '2026-12-01',
  due_date: '2026-12-08',
  service_period_start: '2026-11-01',
  service_period_end: '2026-11-30',
  business: {
    name: 'Negocio de prueba',
    legal_name: null,
    tax_id: null,
    address: 'Calle 1',
    email: 'negocio@demo.test',
    phone: null,
    accent: null,
    payment_instructions: [
      { title: 'Banco Demo', lines: ['Titular de prueba', 'Cuenta 000'] },
      { title: 'Otro medio', lines: ['usuario-demo'] },
      { title: 'Efectivo', lines: ['En oficina'] },
    ],
  },
  client: { name: 'Cliente', email: null, phone: null, address: null, tax_id: null, country: 'HN' },
  items,
  taxes: [],
  subtotal: '100.00',
  invoice_discount: '0.00',
  tax_total: '0.00',
  total: '100.00',
  notes: null,
  terms: 'Pago a 7 días.',
  ...extra,
})
const range = (n: number, extra?: (i: number) => Partial<DocumentItem>) =>
  Array.from({ length: n }, (_, i) => item(i + 1, extra?.(i)))
const words = (n: number, tag = 'palabra') => Array.from({ length: n }, (_, i) => `${tag}${i}`).join(' ')

type Layout = {
  pages: {
    foot: string
    overflow: number
    tables: { head: boolean; rows: { group: boolean; text: string; amount: string }[] }[]
    totals: boolean
    headings: string[]
    text: string
    lastIsHeading: boolean
  }[]
}

describe.skipIf(!chrome)('páginas del documento', () => {
  let browser: Browser
  let page: Page

  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chrome, headless: true })
    page = await browser.newPage()
    await page.setViewport({ width: 794, height: 1123 })
  })
  afterAll(() => browser?.close())

  async function layout(doc: InvoiceDocument): Promise<Layout> {
    await page.setContent(renderInvoiceHtml(doc, { state: 'issued', payment, fontSrc: font }))
    await page.evaluate('document.fonts.ready.then(() => true)')
    await page.evaluate(`(${paginateDocument.toString()})(document)`)
    return page.evaluate(() => ({
      pages: [...document.querySelectorAll('.page')].map((p) => {
        const body = p.querySelector('.body')!
        const bottom = body.getBoundingClientRect().bottom
        return {
          foot: p.querySelector('.foot')!.textContent!,
          overflow: Math.max(
            0,
            ...[...body.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom - bottom),
          ),
          tables: [...body.querySelectorAll('table')].map((t) => ({
            head: !!t.tHead,
            rows: [...t.tBodies[0]!.rows].map((r) => ({
              group: r.classList.contains('group'),
              text: r.cells[0]!.textContent!,
              amount: r.cells[r.cells.length - 1]!.textContent!,
            })),
          })),
          totals: !!body.querySelector('.totals'),
          headings: [...body.querySelectorAll('h2')].map((h) => h.textContent!),
          text: body.textContent!,
          lastIsHeading: body.lastElementChild!.lastElementChild?.tagName === 'H2',
        }
      }),
    }))
  }

  /** Lo que se cumple siempre, tenga la factura lo que tenga. */
  function check(l: Layout) {
    l.pages.forEach((p, i) => {
      expect(p.overflow, `página ${i + 1} se desborda`).toBeLessThanOrEqual(0)
      expect(p.text.trim(), `página ${i + 1} vacía`).not.toBe('')
      expect(p.lastIsHeading, `página ${i + 1} acaba en un título`).toBe(false)
      expect(p.foot).toBe(l.pages.length > 1 ? `Página ${i + 1} de ${l.pages.length}` : '')
      for (const t of p.tables) {
        expect(t.head).toBe(true)
        expect(t.rows.length).toBeGreaterThan(0)
        expect(t.rows.at(-1)!.group, 'un cliente final sin líneas debajo').toBe(false)
      }
    })
    const totals = l.pages.filter((p) => p.totals)
    expect(totals).toHaveLength(1)
    return l.pages.flatMap((p) => p.tables.flatMap((t) => t.rows))
  }

  it('una factura corta ocupa una página', async () => {
    const l = await layout(invoice(range(4)))
    expect(l.pages).toHaveLength(1)
    expect(l.pages[0]!.headings).toEqual(['Condiciones de pago', 'Medios de pago'])
    expect(check(l)).toHaveLength(4)
  })

  // Un barrido: con cada cantidad el corte cae en un sitio distinto (tabla, totales, condiciones, medios).
  it('de 1 a 60 líneas nunca pierde, repite ni parte una, y los totales van con alguna', async () => {
    for (let n = 1; n <= 60; n++) {
      const l = await layout(invoice(range(n)))
      expect(check(l).map((r) => r.text)).toEqual(range(n).map((i) => i.description))
      expect(l.pages.find((p) => p.totals)!.tables.length, `${n} líneas: totales solos`).toBe(1)
    }
  }, 120_000)

  it('repite el cliente final al continuar en otra página', async () => {
    for (const n of [22, 40, 70]) {
      const l = await layout(invoice(range(n, (i) => ({ end_client_name: i < n / 2 ? 'Marca Uno' : 'Marca Dos' }))))
      const rows = check(l)
      expect(rows.filter((r) => !r.group)).toHaveLength(n)
      for (const p of l.pages.slice(1)) for (const t of p.tables) expect(t.rows[0]!.group).toBe(true)
      expect(rows.filter((r) => r.text === 'Marca Uno')).toHaveLength(1)
      expect(rows.some((r) => r.text.endsWith(' (continuación)') && r.amount === '')).toBe(true)
    }
  })

  it('las descripciones largas no se parten entre páginas', async () => {
    const l = await layout(invoice(range(14, (i) => ({ description: `${i}# ${words(55)}`, notes: words(20, 'nota') }))))
    const rows = check(l)
    expect(rows).toHaveLength(14)
    for (const r of rows) expect(r.text).toContain('palabra54')
    expect(l.pages.length).toBeGreaterThan(1)
  })

  it('una línea más alta que la página se parte entre renglones, sin perder texto ni repetir el importe', async () => {
    const description = Array.from({ length: 140 }, (_, i) => `r${i}`).join('\n')
    const l = await layout(invoice([item(1), item(2, { description, notes: 'fin' }), item(3)]))
    const rows = check(l)
    const joined = rows.map((r) => r.text).join('\n')
    for (let i = 0; i < 140; i++) expect(joined).toMatch(new RegExp(`r${i}(?!\\d)`))
    expect(rows.filter((r) => r.amount)).toHaveLength(3)
    expect(joined.match(/fin/g)).toHaveLength(1)
  })

  it('las condiciones largas continúan completas en la página siguiente', async () => {
    const terms = words(550, 't')
    const l = await layout(invoice(range(12), { terms, notes: words(60, 'n') }))
    check(l)
    const all = l.pages.map((p) => p.text).join(' ')
    for (let i = 0; i < 550; i++) expect(all).toMatch(new RegExp(`t${i}(?!\\d)`))
    expect(l.pages.flatMap((p) => p.headings).filter((h) => h === 'Condiciones de pago')).toHaveLength(1)
  })

  it('una palabra interminable no bloquea ni se sale', async () => {
    const l = await layout(invoice([item(1, { description: 'x'.repeat(500) })], { terms: 'y'.repeat(4000) }))
    check(l)
  })

  it('sin medidas (vista previa oculta) termina en vez de repetir sin fin', async () => {
    // En su propia pestaña: si se cuelga, no arrastra a las demás pruebas.
    const hidden = await browser.newPage()
    const html = renderInvoiceHtml(invoice(range(3), { notes: words(80) }), { state: 'draft', payment, fontSrc: font })
    await hidden.setContent(html.replace('<html', '<html style="display:none"'))
    const result = await Promise.race([
      hidden.evaluate(`(${paginateDocument.toString()})(document)`),
      new Promise((resolve) => setTimeout(() => resolve('no termina'), 5000)),
    ])
    expect(result).toBeTypeOf('number')
    await hidden.close()
  }, 15_000)

  it('el PNG mide justo lo que ocupan sus páginas', async () => {
    const doc = invoice(range(40))
    const { pages } = await layout(doc)
    const png = await renderDocumentFile(doc, 'issued', payment, 'png')
    expect(png.readUInt32BE(16)).toBe(794 * 2)
    expect(png.readUInt32BE(20)).toBe(Math.floor(pages.length * 1122.52) * 2)
  })

  it('el PDF tiene las mismas páginas, en A4', async () => {
    for (const n of [3, 30, 80]) {
      const doc = invoice(range(n))
      const { pages } = await layout(doc)
      const pdf = (await renderDocumentFile(doc, 'issued', payment, 'pdf')).toString('latin1')
      expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(pages.length)
      const box = /\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/.exec(pdf)!
      expect(Number(box[1])).toBeCloseTo(595, 0)
      expect(Number(box[2])).toBeCloseTo(842, 0)
    }
  })
})
