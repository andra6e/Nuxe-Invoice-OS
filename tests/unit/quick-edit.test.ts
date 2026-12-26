import { describe, expect, it } from 'vitest'
import { addDays, datesFrom, moveIssue } from '@/lib/invoice-dates'
import { editable, linkPaid, nextChoices, parseAmount, quickCan, type QuickInvoice } from '@/lib/quick-edit'

const invoice = (x: Partial<QuickInvoice> = {}): QuickInvoice => ({
  id: 'i',
  business_id: 'b',
  number: 'AAA-001',
  status: 'issued',
  overdue: true,
  currency: 'USD',
  total: '3000.00',
  paid: '1800.00',
  balance: '1200.00',
  ...x,
})
const all = { draft: true, issue: true, correct: true, pay: true }

describe('importes escritos a mano', () => {
  it.each([
    ['841', '841.00'],
    ['$1,262.50', '1262.50'],
    ['1.262,50', '1262.50'],
    ['1,262', '1262.00'],
    ['12,5', '12.50'],
    [' 0 ', '0.00'],
  ])('«%s» es %s', (text, value) => expect(parseAmount(text, 2)).toBe(value))
  it.each(['', '-5', 'abc', '1.234', '1.2.3'])('«%s» no vale', (text) => expect(parseAmount(text, 2)).toBeNull())
})

describe('abono, pagado y por cobrar enlazados', () => {
  it('las tres maneras de decir lo mismo dan la misma cuenta', () => {
    const same = { ok: true, delta: '700.00', payment: '700.00', paid: '2500.00', balance: '500.00' }
    expect(linkPaid('payment', '700', invoice())).toMatchObject(same)
    expect(linkPaid('paid', '2500', invoice())).toMatchObject(same)
    expect(linkPaid('balance', '500', invoice())).toMatchObject(same)
  })
  it('bajar lo pagado es una corrección, no un abono', () =>
    expect(linkPaid('paid', '700', invoice())).toMatchObject({ delta: '-1100.00', payment: '', balance: '2300.00' }))
  it('avisa si se pasa', () => {
    expect(linkPaid('payment', '1200.01', invoice())).toMatchObject({
      ok: false,
      error: 'Supera lo que falta por cobrar',
    })
    expect(linkPaid('balance', '3001', invoice())).toMatchObject({ ok: false, error: 'Supera el total de la factura' })
    expect(linkPaid('payment', '', invoice())).toEqual({ ok: false, error: null })
  })
})

describe('qué se puede cambiar', () => {
  it('una vencida admite abonos; una anulada, nada', () => {
    expect(editable(invoice(), all)).toEqual({ status: true, number: true, total: true, paid: true })
    expect(editable(invoice({ status: 'void' }), all)).toMatchObject({ number: false, total: false, paid: false })
  })
  it('sin permiso para corregir se puede cobrar, no reescribir', () => {
    const finance = quickCan({
      active: true,
      permissions: ['invoices.write_draft', 'invoices.issue', 'payments.record', 'payments.allocate'],
    })
    expect(editable(invoice(), finance)).toEqual({ status: true, number: false, total: false, paid: true })
    expect(nextChoices(invoice(), finance)).toEqual(['pending', 'paid'])
    expect(quickCan({ active: false, permissions: ['payments.record', 'payments.allocate'] }).pay).toBe(false)
  })
  it('cada estado ofrece solo los pasos que existen', () => {
    expect(nextChoices(invoice(), all)).toEqual(['draft', 'pending', 'paid', 'void'])
    expect(nextChoices(invoice({ status: 'draft' }), all)).toEqual(['draft', 'pending', 'paid'])
    expect(nextChoices(invoice({ status: 'void' }), all)).toEqual(['pending', 'void'])
  })
})

describe('fechas automáticas', () => {
  it('hoy, el mes en curso y 30 días', () => {
    expect(datesFrom('2026-12-26', 30)).toEqual({
      issue_date: '2026-12-26',
      due_date: '2027-01-25',
      service_period_start: '2026-12-01',
      service_period_end: '2026-12-31',
    })
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
  it('al cambiar la emisión la siguen, salvo lo elegido a mano', () => {
    const now = datesFrom('2026-12-26', 30)
    expect(moveIssue(now, '2026-11-10', 30)).toEqual(datesFrom('2026-11-10', 30))
    expect(moveIssue({ ...now, due_date: '2027-03-01', service_period_start: '2026-12-15' }, '2026-11-10', 30)).toEqual(
      {
        issue_date: '2026-11-10',
        due_date: '2027-03-01',
        service_period_start: '2026-12-15',
        service_period_end: '2026-12-31',
      },
    )
    // Borrar la fecha no borra lo demás.
    expect(moveIssue(now, '', 30)).toEqual({ ...now, issue_date: '' })
  })
})
