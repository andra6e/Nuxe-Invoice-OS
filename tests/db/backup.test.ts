import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
// @ts-expect-error script sin tipos
import { orphanReceipts } from '../../scripts/lib/orphans.mjs'
// @ts-expect-error script sin tipos
import { restoreSql } from '../../scripts/lib/restore-sql.mjs'
import { ANON, createTestDb, rpc, seedOrganization, SERVICE, type TestDb } from './harness'

let db: TestDb
let s: Awaited<ReturnType<typeof seedOrganization>>
let raw: string

beforeAll(async () => {
  db = await createTestDb()
  s = await seedOrganization(db)
  const client = await rpc(db, s.owner, 'save_client', {
    p: { organization_id: s.orgId, name: `O'Brien "Ñandú" $1`, client_type: 'company', business_ids: [s.businessA] },
  })
  const draft = await rpc(db, s.owner, 'save_invoice_draft', {
    p: {
      business_id: s.businessA,
      client_id: client.id,
      currency: 'USD',
      issue_date: '2026-12-01',
      items: [{ description: 'Edición\ncon salto', quantity: '99999.999', unit_price: '999999999.99' }],
    },
  })
  await rpc(db, s.owner, 'issue_invoice', {
    p: { invoice_id: draft.id, version: draft.version, idempotency_key: randomUUID() },
  })
  await rpc(db, s.owner, 'record_payment', {
    p: {
      business_id: s.businessA,
      client_id: client.id,
      payment_date: '2026-12-05',
      currency: 'USD',
      amount: '0.01',
      idempotency_key: randomUUID(),
      allocations: [{ invoice_id: draft.id, amount: '0.01' }],
    },
  })
  raw = (await db.query<{ j: string }>('select public.export_data()::text as j')).rows[0]!.j
}, 90_000)

describe('copia y restauración', () => {
  it('se restaura idéntica en una base vacía y el sistema sigue funcionando', async () => {
    const target = await createTestDb()
    const users = JSON.parse(raw).users as { id: string; email: string }[]
    await expect(target.exec(restoreSql(raw))).rejects.toThrow('Crea antes los usuarios')
    await target.exec('rollback')
    for (const u of users) await target.query('insert into auth.users (id, email) values ($1, $2)', [u.id, u.email])
    await target.exec(restoreSql(raw))

    const diff = await target.query(
      `select a.key from jsonb_each($1::jsonb->'tables') a
       full join jsonb_each(public.export_data()->'tables') b on a.key = b.key where a.value is distinct from b.value`,
      [raw],
    )
    expect(diff.rows).toEqual([])

    // El importe grande no perdió precisión y la numeración continúa donde estaba.
    const list = await rpc(target, s.owner, 'list_invoices', { p: { organization_id: s.orgId } })
    const original = await rpc(db, s.owner, 'list_invoices', { p: { organization_id: s.orgId } })
    expect(list.items).toEqual(original.items)
    expect(list.items[0]).toMatchObject({ total: '99999998999000.00' })
    const next = await rpc(target, s.owner, 'save_invoice_draft', {
      p: {
        business_id: s.businessA,
        client_id: list.items[0].client_id,
        currency: 'USD',
        issue_date: '2026-12-02',
        items: [{ description: 'Otra', quantity: '1', unit_price: '5' }],
      },
    })
    const issued = await rpc(target, s.owner, 'issue_invoice', {
      p: { invoice_id: next.id, version: next.version, idempotency_key: randomUUID() },
    })
    expect(issued.number).toBe('AAA-002')
    await rpc(target, s.owner, 'save_client', {
      p: { organization_id: s.orgId, name: 'Después', client_type: 'company', business_ids: [s.businessA] },
    })

    await expect(target.exec(restoreSql(raw))).rejects.toThrow('ya tiene datos')
  }, 90_000)

  it('una copia anterior a una columna nueva se restaura con su valor por defecto', async () => {
    const old = JSON.parse(raw)
    for (const x of old.tables.services) delete x.is_default
    const target = await createTestDb()
    for (const u of old.users) await target.query('insert into auth.users (id, email) values ($1, $2)', [u.id, u.email])
    await target.exec(restoreSql(JSON.stringify(old)))
    const r = await target.query('select count(*)::int as n, bool_or(is_default) as d from public.services')
    expect(r.rows[0]).toEqual({ n: old.tables.services.length, d: false })
  }, 90_000)

  it('solo la exporta el servidor y no incluye contraseñas', async () => {
    await expect(rpc(db, ANON, 'export_data')).rejects.toThrow(/permission denied/)
    await expect(rpc(db, s.owner, 'export_data')).rejects.toThrow(/permission denied/)
    const data = await rpc(db, SERVICE, 'export_data')
    expect(Object.keys(data.users[0]).sort()).toEqual(['email', 'id'])
  })
})

describe('comprobantes huérfanos', () => {
  const now = Date.parse('2026-12-26T12:00:00Z')
  const file = (path: string, created_at: string, bucket = 'receipts') => ({ bucket, path, created_at, size: 1 })
  it('solo los de más de un día que no aparecen en ninguna fila, ni en la auditoría', () => {
    const data = {
      tables: {
        payments: [{ receipt_path: 'n/payments/usado.pdf' }],
        audit_logs: [{ old_values: { receipt_path: 'n/expenses/sustituido.pdf' } }],
      },
      files: [
        file('n/payments/usado.pdf', '2026-12-01T00:00:00Z'),
        file('n/expenses/sustituido.pdf', '2026-12-01T00:00:00Z'),
        file('n/expenses/reciente.pdf', '2026-12-26T11:00:00Z'),
        file('n/expenses/huerfano.pdf', '2026-12-20T00:00:00Z'),
        file('org/neg/fac.pdf', '2026-12-01T00:00:00Z', 'documents'),
      ],
    }
    expect(orphanReceipts(data, now).map((f: { path: string }) => f.path)).toEqual(['n/expenses/huerfano.pdf'])
  })
})
