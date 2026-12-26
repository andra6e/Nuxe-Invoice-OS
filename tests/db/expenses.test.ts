// Fase 5: X13, devengado frente a pagado, estados derivados, recurrencias sin desembolsos y comisiones (D-031).
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor
let financeB: Actor
let categories: Record<string, { id: string; cost_type: string }>
let client: string

const record = (actor: Actor, p: Record<string, unknown>, key = randomUUID()) =>
  rpc(db, actor, 'record_expense', {
    p: {
      business_id: ctx.businessA,
      category_id: categories['Software y suscripciones']!.id,
      description: 'Suscripción de edición',
      expense_date: '2026-12-05',
      idempotency_key: key,
      ...p,
    },
  })
const disburse = (actor: Actor, expense: string, p: Record<string, unknown>, key = randomUUID()) =>
  rpc(db, actor, 'record_expense_disbursement', {
    p: { expense_id: expense, payment_date: '2026-12-10', idempotency_key: key, ...p },
  })
const getExpense = (id: string, actor: Actor = finance) => rpc(db, actor, 'get_expense', { p_id: id })
const list = (p: Record<string, unknown> = {}, actor: Actor = finance) =>
  rpc(db, actor, 'list_expenses', { p: { organization_id: ctx.orgId, business_id: ctx.businessA, ...p } })

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  financeB = (await addMember(db, ctx.owner, ctx.orgId, 'finb@demo.test', 'finance_manager', [ctx.businessB])).actor
  const options = await rpc(db, finance, 'get_expense_options', { p_business: ctx.businessA })
  categories = Object.fromEntries(
    options.categories.map((c: { name: string; id: string; cost_type: string }) => [c.name, c]),
  )
  const c = await rpc(db, ctx.owner, 'save_client', {
    p: { organization_id: ctx.orgId, name: 'Cliente Gasto', client_type: 'company', business_ids: [ctx.businessA] },
  })
  client = c.id
})

describe('gastos y desembolsos', () => {
  it('cada negocio trae categorías directas y generales, con la de comisiones reservada', async () => {
    expect(Object.keys(categories)).toEqual([
      'Colaboradores y freelancers',
      'Producción',
      'Software y suscripciones',
      'Equipo',
      'Publicidad y marketing',
      'Oficina y servicios',
      'Impuestos y trámites',
      'Comisiones de cobro',
      'Otros',
    ])
    expect(categories['Colaboradores y freelancers']!.cost_type).toBe('direct')
    expect(categories['Software y suscripciones']!.cost_type).toBe('general')
    await expect(
      rpc(db, ctx.owner, 'save_expense_category', { p: { id: categories['Comisiones de cobro']!.id, active: false } }),
    ).rejects.toThrow(/la usa el sistema/)
  })

  it('estados derivados: Pendiente → Parcialmente pagado → Pagado', async () => {
    const e = await record(finance, { amount: '300' })
    expect(await getExpense(e.id)).toMatchObject({ state: 'pending', paid: '0.00', pending: '300.00' })
    await disburse(finance, e.id, { amount: '100' })
    expect(await getExpense(e.id)).toMatchObject({ state: 'partial', paid: '100.00', pending: '200.00' })
    await disburse(finance, e.id, { amount: '200' })
    const done = await getExpense(e.id)
    expect(done).toMatchObject({ state: 'paid', paid: '300.00', pending: '0.00' })
    expect(done.disbursements).toHaveLength(2)
    expect(done.can).toMatchObject({ disburse: false, void: false })
  })

  it('X13: desembolsar por encima del gasto se rechaza y no se paga nada', async () => {
    const e = await record(finance, { amount: '100' })
    await disburse(finance, e.id, { amount: '60' })
    await expect(disburse(finance, e.id, { amount: '40.01' })).rejects.toThrow(/Solo quedan 40\.00 USD/)
    expect((await getExpense(e.id)).paid).toBe('60.00')
    // Ni saltándose la función: el trigger diferido lo impide.
    await expect(
      db.query(
        `insert into public.expense_disbursements (organization_id, business_id, expense_id, amount, currency, amount_applied, payment_date)
         values ($1, $2, $3, 50, 'USD', 50, '2026-12-10')`,
        [ctx.orgId, ctx.businessA, e.id],
      ),
    ).rejects.toThrow(/supera el importe del gasto/)
  })

  it('un desembolso en otra moneda exige una tasa (D-009)', async () => {
    const e = await record(finance, { amount: '2500', currency: 'HNL' })
    await expect(disburse(finance, e.id, { amount: '100', currency: 'USD' })).rejects.toThrow(/indica la tasa/)
    await disburse(finance, e.id, { amount: '2500' })
    expect(await getExpense(e.id)).toMatchObject({ state: 'paid', currency: 'HNL' })
  })

  it('registrar un gasto ya pagado crea el gasto y su desembolso en una sola operación (idempotente)', async () => {
    const key = randomUUID()
    const p = { amount: '45', disbursement: { amount: '45', payment_date: '2026-12-05' } }
    const first = await record(finance, p, key)
    const again = await record(finance, p, key)
    expect(again).toEqual(first)
    expect((await getExpense(first.id)).state).toBe('paid')
    const r = await db.query('select count(*)::int as n from public.expenses where idempotency_key = $1', [key])
    expect(r.rows[0]).toEqual({ n: 1 })
  })

  it('el mismo desembolso enviado dos veces se registra una sola vez', async () => {
    const e = await record(finance, { amount: '80' })
    const key = randomUUID()
    await disburse(finance, e.id, { amount: '30' }, key)
    await disburse(finance, e.id, { amount: '30' }, key)
    expect((await getExpense(e.id)).paid).toBe('30.00')
  })

  it('valida importe, fechas, categoría, proveedor y cliente', async () => {
    await expect(record(finance, { amount: '0' })).rejects.toThrow(/mayor que cero/)
    await expect(record(finance, { amount: '1.234' })).rejects.toThrow(/2 decimales/)
    await expect(record(finance, { amount: '5', description: ' ' })).rejects.toThrow(/Describe el gasto/)
    await expect(record(finance, { amount: '5', due_date: '2026-12-01' })).rejects.toThrow(/anterior a la fecha/)
    const optionsB = await rpc(db, financeB, 'get_expense_options', { p_business: ctx.businessB })
    await expect(record(finance, { amount: '5', category_id: optionsB.categories[0].id })).rejects.toThrow(
      /categoría de este negocio/,
    )
    const vendorB = await rpc(db, financeB, 'save_vendor', { p: { business_id: ctx.businessB, name: 'Proveedor B' } })
    await expect(record(finance, { amount: '5', vendor_id: vendorB.id })).rejects.toThrow(
      /proveedor no es de este negocio/,
    )
    const e = await record(finance, { amount: '5' })
    await expect(disburse(finance, e.id, { amount: '5', payment_date: '2099-01-01' })).rejects.toThrow(
      /no puede ser futura/,
    )
  })

  it('el tipo de costo se copia de la categoría y puede cambiarse en el gasto (gasto directo de un cliente)', async () => {
    const vendor = await rpc(db, finance, 'save_vendor', {
      p: { business_id: ctx.businessA, name: 'Editor Freelance' },
    })
    const e = await record(finance, {
      amount: '150',
      category_id: categories['Colaboradores y freelancers']!.id,
      vendor_id: vendor.id,
      client_id: client,
      description: 'Edición de reels de diciembre',
    })
    expect(await getExpense(e.id)).toMatchObject({
      cost_type: 'direct',
      vendor_name: 'Editor Freelance',
      client_name: 'Cliente Gasto',
    })
    await rpc(db, finance, 'update_expense', { p: { id: e.id, cost_type: 'general' } })
    expect((await getExpense(e.id)).cost_type).toBe('general')
    const directs = await list({ cost_type: 'direct' })
    expect(directs.items.some((x: { id: string }) => x.id === e.id)).toBe(false)

    // Filtro por proveedor: lista, devengado y caja hablan solo de él.
    await disburse(finance, e.id, { amount: '50' })
    const byVendor = await list({ vendor_id: vendor.id })
    expect(byVendor.items.map((x: { id: string }) => x.id)).toEqual([e.id])
    expect(byVendor.summary).toMatchObject([{ currency: 'USD', accrued: '150.00', paid: '50.00', pending: '100.00' }])
    expect(byVendor.cash).toMatchObject([{ currency: 'USD', paid: '50.00', count: 1 }])
  })
})

describe('devengado frente a pagado', () => {
  it('el devengado va por fecha del gasto y lo pagado por fecha del desembolso, conciliado con el detalle', async () => {
    const nov = await record(finance, { amount: '200', expense_date: '2026-11-20', description: 'Equipo noviembre' })
    await disburse(finance, nov.id, { amount: '50', payment_date: '2026-11-25' })
    await disburse(finance, nov.id, { amount: '150', payment_date: '2026-12-02' })
    const dec = await record(finance, { amount: '75', expense_date: '2026-11-28', description: 'Hosting' })
    await disburse(finance, dec.id, { amount: '25', payment_date: '2026-11-29' })

    const novList = await list({ from: '2026-11-01', to: '2026-11-30' })
    // Devengado de noviembre: 200 + 75, y su pagado acumulado (de cualquier fecha) 200 + 25.
    expect(novList.summary).toEqual([
      { currency: 'USD', accrued: '275.00', paid: '225.00', pending: '50.00', count: 2 },
    ])
    // Caja de noviembre: solo los desembolsos con fecha en noviembre (50 + 25).
    expect(novList.cash).toEqual([{ currency: 'USD', paid: '75.00', count: 2 }])

    // Conciliación: la suma del detalle es igual al resumen.
    const sum = novList.items.reduce((acc: number, x: { amount: string }) => acc + Number(x.amount) * 100, 0)
    expect(sum).toBe(27500)
    const detailPaid = (await getExpense(nov.id)).disbursements
      .filter((x: { payment_date: string }) => x.payment_date.startsWith('2026-11'))
      .reduce((acc: number, x: { amount: string }) => acc + Number(x.amount) * 100, 0)
    expect(detailPaid + 2500).toBe(7500)
  })

  it('anular un desembolso lo saca de lo pagado; un gasto con pagos no se anula hasta anularlos', async () => {
    const e = await record(finance, { amount: '90' })
    await disburse(finance, e.id, { amount: '90' })
    const disb = (await getExpense(e.id)).disbursements[0].id
    // El Finance Manager no anula (◐); el Owner sí.
    await expect(rpc(db, finance, 'void_expense', { p: { expense_id: e.id, reason: 'Error' } })).rejects.toThrow(
      /permiso/,
    )
    await expect(rpc(db, ctx.owner, 'void_expense', { p: { expense_id: e.id, reason: 'Duplicado' } })).rejects.toThrow(
      /anúlalos antes/,
    )
    await expect(rpc(db, ctx.owner, 'void_disbursement', { p: { disbursement_id: disb } })).rejects.toThrow(/motivo/)
    await rpc(db, ctx.owner, 'void_disbursement', { p: { disbursement_id: disb, reason: 'Pago rebotado' } })
    expect(await getExpense(e.id)).toMatchObject({ state: 'pending', paid: '0.00' })
    await rpc(db, ctx.owner, 'void_expense', { p: { expense_id: e.id, reason: 'Duplicado' } })
    expect(await getExpense(e.id)).toMatchObject({ state: 'void', pending: '0.00', void_reason: 'Duplicado' })
    await expect(disburse(finance, e.id, { amount: '1' })).rejects.toThrow(/anulado/)
    await expect(rpc(db, finance, 'update_expense', { p: { id: e.id, amount: '10' } })).rejects.toThrow(/anulado/)
  })

  it('con desembolsos, el gasto no baja de lo pagado ni cambia de moneda', async () => {
    const e = await record(finance, { amount: '100' })
    await disburse(finance, e.id, { amount: '70' })
    await expect(rpc(db, finance, 'update_expense', { p: { id: e.id, amount: '60' } })).rejects.toThrow(
      /menor que lo ya pagado/,
    )
    await expect(rpc(db, finance, 'update_expense', { p: { id: e.id, currency: 'HNL' } })).rejects.toThrow(/moneda/)
    await rpc(db, finance, 'update_expense', { p: { id: e.id, amount: '70', description: 'Ajustado' } })
    expect(await getExpense(e.id)).toMatchObject({ state: 'paid', description: 'Ajustado' })
  })

  it('gastos y desembolsos no se borran ni se editan saltándose las funciones', async () => {
    const e = await record(finance, { amount: '20' })
    await disburse(finance, e.id, { amount: '20' })
    await expect(db.query('delete from public.expenses where id = $1', [e.id])).rejects.toThrow(/no se elimina/)
    await expect(db.query('delete from public.expense_disbursements where expense_id = $1', [e.id])).rejects.toThrow(
      /no se elimina/,
    )
    await expect(
      db.query('update public.expense_disbursements set amount = 1 where expense_id = $1', [e.id]),
    ).rejects.toThrow(/no se modifica/)
  })
})

describe('recurrencias', () => {
  it('generan gastos por revisar hasta hoy, sin duplicar y sin crear desembolsos', async () => {
    const r = await rpc(db, finance, 'save_recurring_expense', {
      p: {
        business_id: ctx.businessA,
        description: 'Adobe Creative Cloud',
        category_id: categories['Software y suscripciones']!.id,
        amount: '59.99',
        frequency: 'monthly',
        next_run_date: '2026-09-15',
        end_date: '2026-11-30',
      },
    })
    const before = await list({ status: 'review' })
    expect(before.recurring_due).toBeGreaterThan(0)

    const [a, b] = await Promise.all([
      rpc(db, finance, 'generate_recurring_expenses', { p: { organization_id: ctx.orgId } }),
      rpc(db, finance, 'generate_recurring_expenses', { p: { organization_id: ctx.orgId } }),
    ])
    expect(a.generated + b.generated).toBe(3) // 15 sep, 15 oct y 15 nov; la fecha final corta diciembre
    const generated = await db.query<{ id: string; expense_date: string; status: string }>(
      'select id, expense_date::text, status from public.expenses where recurrence_id = $1 order by expense_date',
      [r.id],
    )
    expect(generated.rows.map((x) => [x.expense_date, x.status])).toEqual([
      ['2026-09-15', 'pending_review'],
      ['2026-10-15', 'pending_review'],
      ['2026-11-15', 'pending_review'],
    ])
    // La recurrencia nunca crea desembolsos.
    const disb = await db.query(
      'select count(*)::int as n from public.expense_disbursements where expense_id = any($1)',
      [generated.rows.map((x) => x.id)],
    )
    expect(disb.rows[0]).toEqual({ n: 0 })
    expect(
      (await rpc(db, finance, 'generate_recurring_expenses', { p: { organization_id: ctx.orgId } })).generated,
    ).toBe(0)

    // Por revisar no cuenta en el devengado ni se puede pagar hasta confirmarlo.
    const sep = await list({ from: '2026-09-01', to: '2026-09-30' })
    expect(sep.summary).toEqual([])
    expect(sep.items[0]).toMatchObject({ state: 'review', recurring: true })
    const first = generated.rows[0]!.id
    await expect(disburse(finance, first, { amount: '59.99' })).rejects.toThrow(/Confirma el gasto/)
    await rpc(db, finance, 'confirm_expense', { p: { id: first } })
    expect((await list({ from: '2026-09-01', to: '2026-09-30' })).summary[0]).toMatchObject({ accrued: '59.99' })
    await expect(rpc(db, finance, 'confirm_expense', { p: { id: first } })).rejects.toThrow(/ya no está por revisar/)

    const recs = await rpc(db, finance, 'list_recurring_expenses', { p: { organization_id: ctx.orgId } })
    expect(recs.find((x: { id: string }) => x.id === r.id)).toMatchObject({
      next_run_date: '2026-12-15',
      finished: true,
      due: false,
    })
  })

  it('una recurrencia en pausa no genera nada', async () => {
    const r = await rpc(db, finance, 'save_recurring_expense', {
      p: {
        business_id: ctx.businessA,
        description: 'Hosting anual',
        category_id: categories['Software y suscripciones']!.id,
        amount: '120',
        frequency: 'yearly',
        next_run_date: '2026-01-10',
        status: 'paused',
      },
    })
    await rpc(db, finance, 'generate_recurring_expenses', { p: { organization_id: ctx.orgId } })
    const n = await db.query('select count(*)::int as n from public.expenses where recurrence_id = $1', [r.id])
    expect(n.rows[0]).toEqual({ n: 0 })
    await expect(
      rpc(db, finance, 'save_recurring_expense', { p: { id: r.id, end_date: '2025-01-01' } }),
    ).rejects.toThrow(/anterior a la próxima fecha/)
  })
})

describe('comisiones de cobro (D-031)', () => {
  it('la comisión es un gasto vinculado al cobro, en su moneda y con la categoría de comisiones', async () => {
    const inv = await rpc(db, ctx.owner, 'save_invoice_draft', {
      p: {
        business_id: ctx.businessA,
        client_id: client,
        items: [{ description: 'Reel', quantity: '1', unit_price: '100' }],
      },
    })
    await rpc(db, ctx.owner, 'issue_invoice', {
      p: { invoice_id: inv.id, version: inv.version, idempotency_key: randomUUID() },
    })
    const pay = await rpc(db, finance, 'record_payment', {
      p: {
        business_id: ctx.businessA,
        client_id: client,
        amount: '100',
        payment_date: '2026-12-12',
        idempotency_key: randomUUID(),
        allocations: [{ invoice_id: inv.id, amount: '100' }],
      },
    })
    const fee = await record(finance, {
      related_payment_id: pay.id,
      category_id: undefined,
      expense_date: undefined,
      description: 'Comisión PayPal',
      amount: '4.40',
      disbursement: { amount: '4.40', payment_date: '2026-12-12' },
    })
    const e = await getExpense(fee.id)
    expect(e).toMatchObject({
      category_name: 'Comisiones de cobro',
      currency: 'USD',
      expense_date: '2026-12-12',
      state: 'paid',
      related_payment_id: pay.id,
    })
    // La factura queda saldada por el bruto y el cobro muestra su comisión.
    expect((await rpc(db, finance, 'get_invoice_balance', { p_id: inv.id })).balance).toBe('0.00')
    const p = await rpc(db, finance, 'get_payment', { p_id: pay.id })
    expect(p.fees).toEqual([expect.objectContaining({ description: 'Comisión PayPal', amount: '4.40', state: 'paid' })])
    await expect(record(finance, { related_payment_id: pay.id, amount: '1', currency: 'HNL' })).rejects.toThrow(
      /moneda del cobro/,
    )
  })
})

describe('permisos y aislamiento', () => {
  it('el Team Member no ve gastos, proveedores ni recurrencias', async () => {
    for (const t of ['expenses', 'expense_disbursements', 'vendors', 'recurring_expenses']) {
      expect(await select(db, team, `select id from public.${t}`), t).toEqual([])
    }
    await expect(record(team, { amount: '5' })).rejects.toThrow(/permiso/)
    await expect(list({}, team)).rejects.toThrow(/permiso/)
  })

  it('el Finance Manager de otro negocio no ve los gastos del negocio A', async () => {
    const e = await record(finance, { amount: '5' })
    await expect(getExpense(e.id, financeB)).rejects.toThrow(/no tienes acceso/)
    await expect(list({}, financeB)).rejects.toThrow(/permiso/)
    expect(
      await select(db, financeB, 'select id from public.expenses where business_id = $1', [ctx.businessA]),
    ).toEqual([])
  })

  it('proveedores: nombre único por negocio y correo válido', async () => {
    await rpc(db, finance, 'save_vendor', { p: { business_id: ctx.businessA, name: 'Imprenta Central' } })
    await expect(
      rpc(db, finance, 'save_vendor', { p: { business_id: ctx.businessA, name: 'imprenta central' } }),
    ).rejects.toThrow(/Ya existe/)
    await expect(
      rpc(db, finance, 'save_vendor', { p: { business_id: ctx.businessA, name: 'Otro', email: 'no-es-correo' } }),
    ).rejects.toThrow(/correo/)
  })
})
