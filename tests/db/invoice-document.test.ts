// Migración 9: contrato, varios períodos por factura, condiciones por cliente y archivos por versión.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, SERVICE, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor
let otherFinance: Actor
let client: string

const line = (extra: Record<string, unknown> = {}) => ({
  description: 'Video corto',
  quantity: '1',
  unit_price: '100',
  ...extra,
})
const save = (items: unknown[], extra: Record<string, unknown> = {}) =>
  rpc(db, finance, 'save_invoice_draft', { p: { business_id: ctx.businessA, client_id: client, items, ...extra } })
const get = (id: string) => rpc(db, finance, 'get_invoice', { p_id: id })
const october = { service_period_start: '2026-10-01', service_period_end: '2026-10-31' }
const november = { service_period_start: '2026-11-01', service_period_end: '2026-11-30' }

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  otherFinance = (await addMember(db, ctx.owner, ctx.orgId, 'finb@demo.test', 'finance_manager', [ctx.businessB])).actor
  const c = await rpc(db, ctx.owner, 'save_client', {
    p: { organization_id: ctx.orgId, name: 'Empresa', business_ids: [ctx.businessA, ctx.businessB] },
  })
  client = c.id
})

describe('períodos de servicio', () => {
  it('una factura puede cubrir varios períodos: cada línea guarda el suyo', async () => {
    const d = await save([line(october), line(november), line()], { ...november })
    const { document, items } = await get(d.id)
    expect(document.schema).toBe(2)
    expect(document.items.map((i: any) => i.service_period_end)).toEqual(['2026-10-31', '2026-11-30', null])
    expect(items[0].service_period_start).toBe('2026-10-01')
    expect([document.service_period_start, document.service_period_end]).toEqual(['2026-11-01', '2026-11-30'])
  })

  it('si todas las líneas tienen período, el de la factura los cubre a todos', async () => {
    const d = await save([line(november), line(october)])
    const { document } = await get(d.id)
    expect([document.service_period_start, document.service_period_end]).toEqual(['2026-10-01', '2026-11-30'])
  })

  it('rechaza períodos incompletos o al revés', async () => {
    await expect(save([line({ service_period_start: '2026-10-01' })])).rejects.toThrow(/fecha de inicio y de fin/)
    await expect(
      save([line({ service_period_start: '2026-10-02', service_period_end: '2026-10-01' })]),
    ).rejects.toThrow(/termina antes/)
  })

  it('los entregables muestran el período de su línea', async () => {
    const page = await rpc(db, team, 'list_deliverables', {
      p: { organization_id: ctx.orgId, page_size: 50 },
    })
    expect(page.items.some((i: any) => i.service_period_end === '2026-10-31')).toBe(true)
  })
})

describe('contrato y condiciones por cliente', () => {
  it('se guardan por negocio, se proponen en el editor y quedan en la factura', async () => {
    await rpc(db, finance, 'save_client_billing', {
      p: {
        business_id: ctx.businessA,
        client_id: client,
        payment_terms: '50 % por adelantado',
        contract_number: 'C-1',
      },
    })
    const options = await rpc(db, finance, 'get_invoice_options', { p_business: ctx.businessA })
    expect(options.clients[0]).toMatchObject({ payment_terms: '50 % por adelantado', contract_number: 'C-1' })
    const other = await rpc(db, otherFinance, 'get_invoice_options', { p_business: ctx.businessB })
    expect(other.clients[0]).toMatchObject({ payment_terms: null, contract_number: null })

    const d = await save([line()], { contract_number: 'C-1' })
    expect((await get(d.id)).document.contract_number).toBe('C-1')
    await expect(save([line()], { contract_number: 'x'.repeat(61) })).rejects.toThrow(/60 caracteres/)
  })

  it('nadie lee ni cambia las condiciones de un negocio ajeno, y el equipo no las ve', async () => {
    const p = { business_id: ctx.businessA, client_id: client, payment_terms: 'Otra' }
    await expect(rpc(db, otherFinance, 'save_client_billing', { p })).rejects.toThrow(/permiso/)
    await expect(rpc(db, team, 'save_client_billing', { p })).rejects.toThrow(/permiso/)
    const seen = await rpc(db, otherFinance, 'get_client_billing', { p_client: client })
    expect(seen.map((r: any) => r.business_id)).toEqual([ctx.businessB])
    expect(await rpc(db, team, 'get_client_billing', { p_client: client })).toEqual([])
    await expect(select(db, team, 'select payment_terms from public.business_clients')).rejects.toThrow(/permission/)
    expect((await select(db, team, 'select client_id from public.business_clients')).length).toBe(1)
  })

  it('una factura emitida no cambia de contrato, ni cambia al editar las condiciones del cliente', async () => {
    const d = await save([line()], { contract_number: 'C-1', terms: 'Originales' })
    await rpc(db, finance, 'issue_invoice', { p: { invoice_id: d.id, version: 1, idempotency_key: randomUUID() } })
    await expect(db.query("update public.invoices set contract_number = 'C-2' where id = $1", [d.id])).rejects.toThrow(
      /no se puede modificar/,
    )
    await rpc(db, finance, 'save_client_billing', {
      p: { business_id: ctx.businessA, client_id: client, payment_terms: 'Nuevas', contract_number: 'C-9' },
    })
    expect((await get(d.id)).document).toMatchObject({ contract_number: 'C-1', terms: 'Originales' })
  })
})

describe('archivos guardados', () => {
  it('se conserva uno por plantilla e importe cobrado; el mismo no se repite', async () => {
    const d = await save([line()])
    await rpc(db, finance, 'issue_invoice', { p: { invoice_id: d.id, version: 1, idempotency_key: randomUUID() } })
    const { snapshot_id } = await get(d.id)
    const insert = (key: string) =>
      select(
        db,
        SERVICE,
        `insert into public.document_versions
           (organization_id, business_id, invoice_id, snapshot_id, kind, render_key, storage_path, sha256, size_bytes)
         values ($1, $2, $3, $4, 'pdf', $5, 'x', '\\x00', 1) returning id`,
        [ctx.orgId, ctx.businessA, d.id, snapshot_id, key],
      )
    expect(await insert('v2:0.00')).toHaveLength(1)
    expect(await insert('v2:50.00')).toHaveLength(1)
    await expect(insert('v2:50.00')).rejects.toThrow(/document_versions_render/)
    await expect(insert('../x')).rejects.toThrow(/render_key/)
  })
})
