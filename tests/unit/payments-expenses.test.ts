import { describe, expect, it } from 'vitest'
import {
  appliedAmount,
  compareAmounts,
  fromUnits,
  subtractAmounts,
  suggestSplit,
  sumAmounts,
  toUnits,
} from '@/lib/payment-calc'
import { detectReceiptType, receiptPath } from '@/lib/receipts'
import {
  disbursementSchema,
  expenseListParamsSchema,
  expenseSchema,
  paymentListParamsSchema,
  paymentSchema,
  recurringExpenseSchema,
  vendorSchema,
} from '@/lib/schemas'

const ID = '3f1c1a3e-8a51-4a6b-9a55-2a8a1b0f1c2d'

describe('aritmética de cobros (sin coma flotante)', () => {
  it('convierte entre texto y unidades', () => {
    expect(toUnits('1500.5', 2)).toBe(150050n)
    expect(toUnits('0.1', 2)).toBe(10n)
    expect(toUnits('1.234', 2)).toBeNull()
    expect(toUnits('abc', 2)).toBeNull()
    expect(toUnits('-1', 2)).toBeNull()
    expect(fromUnits(150050n, 2)).toBe('1500.50')
    expect(fromUnits(5n, 2)).toBe('0.05')
    expect(fromUnits(-5n, 2)).toBe('-0.05')
    expect(fromUnits(7n, 0)).toBe('7')
  })
  it('suma y resta exactas', () => {
    expect(sumAmounts(['0.1', '0.2'], 2)).toBe('0.30')
    expect(subtractAmounts('100', '33.33', 2)).toBe('66.67')
    expect(compareAmounts('10.00', '10', 2)).toBe(0)
    expect(compareAmounts('10.01', '10', 2)).toBe(1)
    expect(sumAmounts(['1', 'x'], 2)).toBeNull()
  })
  it('misma moneda: se aplica lo mismo', () => {
    expect(
      appliedAmount({
        amount: '250',
        paymentCurrency: 'USD',
        paymentDecimals: 2,
        invoiceCurrency: 'USD',
        invoiceDecimals: 2,
      }),
    ).toBe('250.00')
  })
  it('otra moneda: divide o multiplica según la base de la tasa (igual que la base de datos)', () => {
    // 1000 HNL a una factura en USD con 1 USD = 26.45 HNL → 37.81 USD (mismo caso que tests/db/payments).
    const base = { paymentCurrency: 'HNL', paymentDecimals: 2, invoiceCurrency: 'USD', invoiceDecimals: 2 }
    expect(appliedAmount({ ...base, amount: '1000', rate: '26.45', rateBase: 'USD' })).toBe('37.81')
    // 100 USD a una factura en HNL con 1 USD = 26.45 HNL → 2645.00 HNL.
    expect(
      appliedAmount({
        amount: '100',
        paymentCurrency: 'USD',
        paymentDecimals: 2,
        invoiceCurrency: 'HNL',
        invoiceDecimals: 2,
        rate: '26.45',
        rateBase: 'USD',
      }),
    ).toBe('2645.00')
    // Redondeo a la mitad hacia arriba: 1 / 8 = 0.125 → 0.13.
    expect(appliedAmount({ ...base, amount: '1', rate: '8', rateBase: 'USD' })).toBe('0.13')
    expect(appliedAmount({ ...base, amount: '1000', rate: '', rateBase: 'USD' })).toBeNull()
    expect(appliedAmount({ ...base, amount: '1000', rate: '0', rateBase: 'USD' })).toBeNull()
  })
  it('reparto sugerido de la más antigua a la más nueva', () => {
    const invoices = [
      { id: 'a', balance: '100.00' },
      { id: 'b', balance: '0.00' },
      { id: 'c', balance: '50.00' },
      { id: 'd', balance: '80.00' },
    ]
    expect(suggestSplit('130', 2, invoices)).toEqual([
      { id: 'a', amount: '100.00' },
      { id: 'c', amount: '30.00' },
    ])
    expect(suggestSplit('500', 2, invoices).map((x) => x.amount)).toEqual(['100.00', '50.00', '80.00'])
    expect(suggestSplit('0', 2, invoices)).toEqual([])
    expect(suggestSplit('-5', 2, invoices)).toEqual([])
  })
  it('propiedad: el reparto nunca supera el importe ni el saldo de cada factura', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31
    for (let n = 0; n < 200; n++) {
      const invoices = Array.from({ length: 1 + Math.floor(rnd() * 6) }, (_, i) => ({
        id: String(i),
        balance: fromUnits(BigInt(Math.floor(rnd() * 100000)), 2),
      }))
      const amount = fromUnits(BigInt(Math.floor(rnd() * 300000)), 2)
      const split = suggestSplit(amount, 2, invoices)
      const total = sumAmounts(
        split.map((s) => s.amount),
        2,
      )!
      expect(compareAmounts(total, amount, 2)).not.toBe(1)
      for (const s of split) {
        expect(compareAmounts(s.amount, invoices.find((i) => i.id === s.id)!.balance, 2)).not.toBe(1)
      }
    }
  })
})

describe('comprobantes', () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)])
  it('reconoce el tipo por el contenido, no por el nombre', () => {
    expect(detectReceiptType(bytes(0x25, 0x50, 0x44, 0x46, 0x2d))?.ext).toBe('pdf')
    expect(detectReceiptType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext).toBe('png')
    expect(detectReceiptType(bytes(0xff, 0xd8, 0xff, 0xe0))?.mime).toBe('image/jpeg')
    expect(detectReceiptType(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))?.ext).toBe('webp')
    expect(detectReceiptType(bytes(0x3c, 0x73, 0x76, 0x67))).toBeNull() // <svg
    expect(detectReceiptType(bytes(0x3c, 0x68, 0x74, 0x6d))).toBeNull() // <html
    expect(detectReceiptType(new Uint8Array())).toBeNull()
  })
  it('ruta con la forma que exige la base', () => {
    expect(receiptPath(ID, 'payments', ID, 'pdf')).toBe(`${ID}/payments/${ID}.pdf`)
  })
})

describe('esquemas de cobros y gastos', () => {
  const payment = {
    client_id: ID,
    currency: 'usd',
    amount: '100.50',
    payment_date: '2026-12-01',
    method_id: '',
    reference: '  TRX-1 ',
    notes: '',
    receipt_path: null,
    allocations: [{ invoice_id: ID, amount: '50', exchange_rate_id: '', rate: '', rate_base: '' }],
  }
  it('cobro: normaliza y acepta su propia salida', () => {
    const p = paymentSchema.parse(payment)
    expect(p.currency).toBe('USD')
    expect(p.method_id).toBeNull()
    expect(p.reference).toBe('TRX-1')
    expect(p.allocations[0]).toMatchObject({ exchange_rate_id: null, rate: null, rate_base: null })
    expect(paymentSchema.safeParse(p).success).toBe(true)
  })
  it('cobro: rechaza importes no positivos, fechas vacías y más de 50 facturas', () => {
    expect(paymentSchema.safeParse({ ...payment, amount: '0' }).success).toBe(false)
    expect(paymentSchema.safeParse({ ...payment, amount: '1,5' }).success).toBe(false)
    expect(paymentSchema.safeParse({ ...payment, payment_date: '' }).success).toBe(false)
    expect(paymentSchema.safeParse({ ...payment, client_id: '' }).success).toBe(false)
    const many = Array.from({ length: 51 }, () => payment.allocations[0])
    expect(paymentSchema.safeParse({ ...payment, allocations: many }).success).toBe(false)
  })
  it('gasto: vencimiento posterior a la fecha y tipo de costo válido', () => {
    const expense = {
      description: 'Adobe',
      category_id: ID,
      cost_type: 'general',
      vendor_id: null,
      client_id: '',
      currency: 'USD',
      amount: '59.99',
      expense_date: '2026-12-10',
      due_date: '',
      notes: '',
      receipt_path: null,
    }
    expect(expenseSchema.parse(expense).due_date).toBeNull()
    expect(expenseSchema.safeParse({ ...expense, due_date: '2026-12-01' }).success).toBe(false)
    expect(expenseSchema.safeParse({ ...expense, cost_type: 'otro' }).success).toBe(false)
    expect(expenseSchema.safeParse({ ...expense, description: ' ' }).success).toBe(false)
    expect(disbursementSchema.safeParse({ amount: '10', payment_date: '2026-12-10' }).success).toBe(true)
  })
  it('recurrencia y proveedor', () => {
    const base = {
      description: 'Hosting',
      category_id: ID,
      cost_type: 'general',
      currency: 'USD',
      amount: '20',
      frequency: 'monthly',
      next_run_date: '2026-12-01',
      end_date: '2026-11-01',
      status: 'active',
    }
    expect(recurringExpenseSchema.safeParse(base).success).toBe(false)
    expect(recurringExpenseSchema.safeParse({ ...base, end_date: null }).success).toBe(true)
    expect(recurringExpenseSchema.safeParse({ ...base, end_date: null, frequency: 'daily' }).success).toBe(false)
    expect(vendorSchema.safeParse({ name: 'Ana', email: 'no-es-correo', active: true }).success).toBe(false)
    expect(vendorSchema.parse({ name: ' Ana ', email: ' ANA@X.COM ', active: true }).email).toBe('ana@x.com')
  })
  it('parámetros de lista: valores inválidos de la URL se ignoran', () => {
    const p = paymentListParamsSchema.parse({ estado: 'raro', desde: '2026-13', pagina: '-2', por: '999' })
    expect(p).toMatchObject({ estado: 'all', desde: undefined, pagina: 1, por: 25 })
    const e = expenseListParamsSchema.parse({ estado: 'unpaid', tipo: 'direct', categoria: 'x', hasta: '2026-12-31' })
    expect(e).toMatchObject({ estado: 'unpaid', tipo: 'direct', categoria: undefined, hasta: '2026-12-31' })
  })
})
