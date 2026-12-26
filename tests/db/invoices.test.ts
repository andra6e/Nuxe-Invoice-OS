// Fase 3: A01, A08, A15, A16, X04–X09 y las reglas de cálculo de FINANCIAL_RULES §1.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addMember,
  ANON,
  createTestDb,
  rpc,
  select,
  seedOrganization,
  SERVICE,
  type Actor,
  type TestDb,
} from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor
let otherFinance: Actor
let agency: string
let endA: string
let endB: string
let endC: string
let company: string
let reel: { id: string; name: string }

const save = (actor: Actor, p: Record<string, unknown>) => rpc(db, actor, 'save_invoice_draft', { p })
const getInvoice = (actor: Actor, id: string) => rpc(db, actor, 'get_invoice', { p_id: id })
const issue = (actor: Actor, id: string, version = 1, key = randomUUID()) =>
  rpc(db, actor, 'issue_invoice', { p: { invoice_id: id, version, idempotency_key: key } })

const line = (quantity: string, unit_price: string, extra: Record<string, unknown> = {}) => ({
  description: 'Video corto',
  quantity,
  unit_price,
  ...extra,
})

async function draft(items: unknown[], extra: Record<string, unknown> = {}, actor: Actor = finance) {
  return save(actor, { business_id: ctx.businessA, client_id: company, items, ...extra })
}

async function newClient(name: string, client_type: string, businesses: string[]) {
  const c = await rpc(db, ctx.owner, 'save_client', {
    p: { organization_id: ctx.orgId, name, client_type, business_ids: businesses },
  })
  return c.id as string
}

async function newEndClient(name: string) {
  await rpc(db, ctx.owner, 'set_agency_link', {
    p: { agency_id: agency, new_client: { name, client_type: 'company' } },
  })
  const r = await db.query<{ id: string }>('select id from public.clients where name = $1', [name])
  return r.rows[0]!.id
}

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  otherFinance = (await addMember(db, ctx.owner, ctx.orgId, 'finb@demo.test', 'finance_manager', [ctx.businessB])).actor
  company = await newClient('Empresa Uno', 'company', [ctx.businessA])
  agency = await newClient('Agencia Norte', 'agency', [ctx.businessA])
  endA = await newEndClient('Cliente A')
  endB = await newEndClient('Cliente B')
  endC = await newEndClient('Cliente C')
  const r = await db.query<{ id: string; name: string }>(
    "select id, name from public.services where business_id = $1 and name = 'Reel'",
    [ctx.businessA],
  )
  reel = r.rows[0]!
})

describe('cálculos (FINANCIAL_RULES §1)', () => {
  it('redondea por línea y por impuesto, y aplica descuentos antes del impuesto', async () => {
    const tax = await rpc(db, ctx.owner, 'save_tax_rate', {
      p: { business_id: ctx.businessA, name: 'ISV', rate: '15' },
    })
    const d = await draft([line('1', '100.10'), line('1.5', '10.01', { line_discount: '0.02' })], {
      invoice_discount: '15.00',
      tax_rate_ids: [tax.id],
    })
    const inv = await getInvoice(finance, d.id)
    // 100.10 + round(15.015 − 0.02) = 115.10 · base 100.10 · impuesto round(15.015) = 15.02
    expect(inv.document.subtotal).toBe('115.10')
    expect(inv.document.taxes).toEqual([{ name: 'ISV', rate: '15', base_amount: '100.10', amount: '15.02' }])
    expect(inv.total).toBe('115.12')
  })

  it('X08: ignora cualquier total que mande el navegador', async () => {
    const d = await draft([line('2', '10', { line_total: '1' })], {
      total: '1',
      subtotal: '1',
      tax_total: '99',
    })
    expect(d.total).toBe('20.00')
  })

  it('rechaza importes inválidos', async () => {
    await expect(draft([line('0', '10')])).rejects.toThrow(/mayor que cero/)
    await expect(draft([line('1', '10.001')])).rejects.toThrow(/como máximo 2 decimales/)
    await expect(draft([line('1', '-3')])).rejects.toThrow(/no es un número válido/)
    await expect(draft([line('1', '10', { line_discount: '11' })])).rejects.toThrow(/no puede superar el importe/)
    await expect(draft([line('1', '10')], { invoice_discount: '10.01' })).rejects.toThrow(/superar el subtotal/)
    await expect(draft([line('1', '10', { drive_url: 'javascript:alert(1)' })])).rejects.toThrow(/https/)
    await expect(draft([line('1', '10')], { issue_date: '2026-12-10', due_date: '2026-12-09' })).rejects.toThrow(
      /vencimiento/i,
    )
    await expect(draft([line('1', '10')], { service_period_start: '2026-12-01' })).rejects.toThrow(/período/)
  })
})

describe('ciclo de la factura', () => {
  it('A01: factura de $300 sin abonos queda Pendiente con saldo $300', async () => {
    const d = await draft([line('3', '100')])
    await issue(finance, d.id)
    const inv = await getInvoice(finance, d.id)
    expect(inv).toMatchObject({ status: 'issued', total: '300.00', paid: '0.00', balance: '300.00', overdue: false })
    expect(inv.issue_date).not.toBeNull()
    expect(inv.due_date > inv.issue_date).toBe(true)
  })

  it('una emitida con vencimiento pasado y saldo se muestra vencida', async () => {
    const d = await draft([line('1', '50')], { issue_date: '2025-01-01', due_date: '2025-01-15' })
    await issue(finance, d.id)
    expect((await getInvoice(finance, d.id)).overdue).toBe(true)
    const list = await rpc(db, finance, 'list_invoices', { p: { organization_id: ctx.orgId, status: 'overdue' } })
    expect(list.items.map((x: { id: string }) => x.id)).toContain(d.id)
  })

  it('A08: agencia con varios clientes finales en una sola factura con un único saldo', async () => {
    const d = await draft(
      [
        line('5', '15', { end_client_id: endA }),
        line('3', '15', { end_client_id: endA, description: 'TikTok' }),
        line('8', '15', { end_client_id: endB }),
        line('7', '19.29', { end_client_id: endC, line_discount: '0.03', description: 'Podcast' }),
      ],
      { client_id: agency },
    )
    await issue(finance, d.id)
    const inv = await getInvoice(finance, d.id)
    expect(inv.balance).toBe('375.00')
    const byEnd = new Map<string, number>()
    for (const it of inv.document.items) {
      byEnd.set(it.end_client_name, (byEnd.get(it.end_client_name) ?? 0) + Number(it.line_total))
    }
    expect(Object.fromEntries(byEnd)).toEqual({ 'Cliente A': 120, 'Cliente B': 120, 'Cliente C': 135 })
    expect(inv.document.items.reduce((n: number, it: { quantity: string }) => n + Number(it.quantity), 0)).toBe(23)
  })

  it('no admite un cliente final ajeno a la agencia', async () => {
    await expect(draft([line('1', '10', { end_client_id: endA })])).rejects.toThrow(/cliente final/)
  })

  it('A16: cambiar el precio o el nombre del servicio no cambia facturas anteriores', async () => {
    const d = await draft([line('2', '15', { service_id: reel.id, description: '' })])
    await issue(finance, d.id)
    await rpc(db, ctx.owner, 'save_service', { p: { id: reel.id, name: 'Reel premium', default_price: '99' } })
    const inv = await getInvoice(finance, d.id)
    expect(inv.document.items[0]).toMatchObject({
      description: 'Reel',
      service_name: 'Reel',
      unit_price: '15.00',
      line_total: '30.00',
    })
    await rpc(db, ctx.owner, 'save_service', { p: { id: reel.id, name: 'Reel' } })
  })

  it('el snapshot conserva los datos del negocio y del cliente, sin notas internas', async () => {
    const d = await draft([line('1', '10')], { internal_notes: 'SECRETO-INTERNO', notes: 'Gracias' })
    await issue(finance, d.id)
    await rpc(db, ctx.owner, 'save_client', { p: { id: company, name: 'Empresa Renombrada' } })
    const inv = await getInvoice(finance, d.id)
    expect(inv.document.client.name).toBe('Empresa Uno')
    expect(inv.document.notes).toBe('Gracias')
    expect(JSON.stringify(inv.document)).not.toContain('SECRETO-INTERNO')
    await rpc(db, ctx.owner, 'save_client', { p: { id: company, name: 'Empresa Uno' } })
  })

  it('X07: una factura emitida no se edita ni se borra, ni saltándose las funciones', async () => {
    const d = await draft([line('1', '10')])
    await issue(finance, d.id)
    await expect(
      save(finance, { id: d.id, version: 1, client_id: company, items: [line('1', '999')] }),
    ).rejects.toThrow(/Solo se editan borradores/)
    await expect(rpc(db, finance, 'delete_invoice_draft', { p_id: d.id })).rejects.toThrow(/se anula/)
    await expect(select(db, SERVICE, 'update public.invoices set total = 1 where id = $1', [d.id])).rejects.toThrow(
      /no se puede modificar/,
    )
    await expect(select(db, SERVICE, 'delete from public.invoices where id = $1', [d.id])).rejects.toThrow(
      /no se elimina/,
    )
    await expect(
      select(db, SERVICE, 'update public.invoice_items set unit_price = 1 where invoice_id = $1', [d.id]),
    ).rejects.toThrow(/no se pueden modificar/)
    await expect(
      select(db, SERVICE, 'delete from public.invoice_snapshots where invoice_id = $1', [d.id]),
    ).rejects.toThrow(/histórico/)
  })

  it('A15: anular conserva número, historial, motivo y auditoría', async () => {
    const d = await draft([line('1', '40')])
    const { number } = await issue(finance, d.id)
    const voidIt = (actor: Actor, reason: string) =>
      rpc(db, actor, 'void_invoice', { p: { invoice_id: d.id, reason, idempotency_key: randomUUID() } })
    await expect(voidIt(finance, 'Error de precio')).rejects.toThrow(/permiso/)
    await expect(voidIt(ctx.owner, ' ')).rejects.toThrow(/motivo/)
    await voidIt(ctx.owner, 'Error de precio')
    const inv = await getInvoice(finance, d.id)
    expect(inv).toMatchObject({ status: 'void', number, balance: '0.00', void_reason: 'Error de precio' })
    expect(inv.document.total).toBe('40.00')
    await expect(voidIt(ctx.owner, 'Otra vez')).rejects.toThrow(/Solo se anula/)
    const audit = await db.query<{ action: string; reason: string }>(
      "select action, reason from public.audit_logs where entity_id = $1 and action = 'void'",
      [d.id],
    )
    expect(audit.rows).toEqual([{ action: 'void', reason: 'Error de precio' }])
  })
})

describe('numeración (D-006)', () => {
  const nextNumber = async () =>
    (await rpc(db, finance, 'get_invoice_options', { p_business: ctx.businessA })).next_number

  it('X05: dos emisiones a la vez dan números consecutivos sin duplicados', async () => {
    const [a, b] = await Promise.all([draft([line('1', '1')]), draft([line('1', '2')])])
    const [x, y] = await Promise.all([issue(finance, a.id), issue(finance, b.id)])
    const nums = [x.number, y.number].map((n: string) => Number(n.split('-')[1])).sort((p, q) => p - q)
    expect(nums[1]).toBe(nums[0]! + 1)
  })

  it('X06: eliminar un borrador no deja hueco ni reutiliza números', async () => {
    const before = await nextNumber()
    const gone = await draft([line('1', '5')])
    await rpc(db, finance, 'delete_invoice_draft', { p_id: gone.id })
    const d = await draft([line('1', '5')])
    expect((await issue(finance, d.id)).number).toBe(before)
  })

  it('repetir la emisión con la misma clave devuelve el mismo número', async () => {
    const d = await draft([line('1', '5')])
    const key = randomUUID()
    const first = await issue(finance, d.id, 1, key)
    const before = await nextNumber()
    expect(await issue(finance, d.id, 1, key)).toEqual(first)
    expect(await nextNumber()).toBe(before)
  })

  it('repetir la creación con la misma clave no duplica el borrador', async () => {
    const p = { business_id: ctx.businessA, client_id: company, items: [line('1', '5')], idempotency_key: randomUUID() }
    expect((await save(finance, p)).id).toBe((await save(finance, p)).id)
  })

  it('no emite con una versión vieja del borrador, sin líneas o con total cero', async () => {
    const d = await draft([line('1', '5')])
    await save(finance, { id: d.id, version: 1, client_id: company, items: [line('1', '6')] })
    await expect(issue(finance, d.id, 1)).rejects.toThrow(/cambió/)
    await expect(save(finance, { id: d.id, version: 1, client_id: company, items: [] })).rejects.toThrow(/cambió/)
    await expect(issue(finance, (await draft([])).id)).rejects.toThrow(/al menos una línea/)
    await expect(issue(finance, (await draft([line('1', '0')])).id)).rejects.toThrow(/mayor que cero/)
  })

  it('solo el Owner cambia la secuencia y nunca por debajo de lo emitido', async () => {
    const set = (actor: Actor, next: string) =>
      rpc(db, actor, 'set_invoice_sequence', {
        p: { business_id: ctx.businessA, next_number: next, reason: 'Continuar la numeración anterior' },
      })
    await expect(set(finance, '177')).rejects.toThrow(/permiso/)
    await expect(set(ctx.owner, '1')).rejects.toThrow(/mayor que el último emitido/)
    await set(ctx.owner, '177')
    const d = await draft([line('1', '5')])
    expect((await issue(finance, d.id)).number).toBe('AAA-177')
  })

  it('cada negocio lleva su propia secuencia', async () => {
    const client = await newClient('Solo B', 'company', [ctx.businessB])
    const d = await save(otherFinance, { business_id: ctx.businessB, client_id: client, items: [line('1', '5')] })
    expect((await issue(otherFinance, d.id)).number).toBe('BBB-001')
  })
})

describe('aislamiento y permisos', () => {
  it('X04: el Team Member no obtiene importes por ninguna vía', async () => {
    for (const t of [
      'invoices',
      'invoice_items',
      'invoice_taxes',
      'invoice_snapshots',
      'document_versions',
      'tax_rates',
      'invoice_sequences',
    ]) {
      expect(await select(db, team, `select * from public.${t}`), t).toEqual([])
    }
    const any = (await db.query<{ id: string }>("select id from public.invoices where status = 'issued' limit 1"))
      .rows[0]!.id
    await expect(getInvoice(team, any)).rejects.toThrow(/no existe o no tienes acceso/)
    await expect(rpc(db, team, 'list_invoices', { p: { organization_id: ctx.orgId } })).rejects.toThrow(/permiso/)
    await expect(rpc(db, team, 'get_invoice_options', { p_business: ctx.businessA })).rejects.toThrow(/permiso/)
    await expect(draft([line('1', '5')], {}, team)).rejects.toThrow(/permiso/)

    const work = await rpc(db, team, 'list_deliverables', { p: { organization_id: ctx.orgId, page_size: 50 } })
    expect(work.total).toBeGreaterThan(0)
    for (const row of work.items) {
      expect(Object.keys(row).sort()).toEqual([
        'business_id',
        'client_name',
        'description',
        'drive_url',
        'end_client_name',
        'id',
        'invoice_id',
        'invoice_number',
        'quantity',
        'service_name',
        'service_period_end',
        'service_period_start',
        'status',
        'unit',
      ])
      expect(row.business_id).toBe(ctx.businessA)
    }
  })

  it('quien lleva finanzas de otro negocio no ve ni toca las facturas de este', async () => {
    const d = await draft([line('1', '5')])
    await expect(getInvoice(otherFinance, d.id)).rejects.toThrow(/no existe o no tienes acceso/)
    await expect(rpc(db, otherFinance, 'delete_invoice_draft', { p_id: d.id })).rejects.toThrow(/permiso/)
    await expect(issue(otherFinance, d.id)).rejects.toThrow(/permiso/)
    expect(
      await select(db, otherFinance, 'select * from public.invoices where business_id = $1', [ctx.businessA]),
    ).toEqual([])
    await expect(
      rpc(db, otherFinance, 'list_invoices', { p: { organization_id: ctx.orgId, business_id: ctx.businessA } }),
    ).rejects.toThrow(/permiso/)
  })

  it('no se desvincula de un negocio a un cliente con facturas, ni como cliente final', async () => {
    for (const id of [company, endA]) {
      await db.query(
        'insert into public.business_clients (organization_id, business_id, client_id) values ($1, $2, $3) on conflict do nothing',
        [ctx.orgId, ctx.businessB, id],
      )
      await expect(rpc(db, ctx.owner, 'save_client', { p: { id, business_ids: [ctx.businessB] } })).rejects.toThrow(
        /tiene facturas/,
      )
    }
  })
})

describe('X09: enlace público', () => {
  const open = (token: string, ip = '10.0.0.1') =>
    rpc(db, SERVICE, 'public_invoice_by_token', { p_token: token, p_ip: ip })

  async function shared() {
    const d = await draft([line('2', '25')], { internal_notes: 'SECRETO-INTERNO' })
    await issue(finance, d.id)
    const link = await rpc(db, finance, 'create_public_link', { p: { invoice_id: d.id } })
    return { invoiceId: d.id as string, ...(link as { id: string; token: string }) }
  }

  it('abre una factura emitida sin notas internas y registra el acceso', async () => {
    const link = await shared()
    const r = await open(link.token)
    expect(r.document.total).toBe('50.00')
    expect(r.balance).toBe('50.00')
    expect(JSON.stringify(r)).not.toContain('SECRETO-INTERNO')
    const inv = await getInvoice(finance, link.invoiceId)
    expect(inv.links[0]).toMatchObject({ access_count: 1, active: true })
    expect(JSON.stringify(inv)).not.toContain(link.token)
    const stored = await db.query<{ ok: boolean }>(
      "select token_hash = sha256(convert_to($1, 'UTF8')) as ok from public.public_invoice_links where id = $2",
      [link.token, link.id],
    )
    expect(stored.rows[0]!.ok).toBe(true)
  })

  it('caducado, revocado, anulado o inventado responden igual: nada', async () => {
    const expired = await shared()
    await db.query("update public.public_invoice_links set expires_at = now() - interval '1 minute' where id = $1", [
      expired.id,
    ])
    const revoked = await shared()
    await rpc(db, finance, 'revoke_public_link', { p_id: revoked.id })
    const voided = await shared()
    await rpc(db, ctx.owner, 'void_invoice', { p: { invoice_id: voided.invoiceId, reason: 'Duplicada' } })
    for (const token of [expired.token, revoked.token, voided.token, 'x'.repeat(43), 'corto']) {
      expect(await open(token)).toBeNull()
    }
  })

  it('solo el servidor puede abrirlo y nadie puede leer el hash', async () => {
    const link = await shared()
    await expect(rpc(db, ANON, 'public_invoice_by_token', { p_token: link.token, p_ip: '1' })).rejects.toThrow(
      /permission denied/,
    )
    await expect(rpc(db, finance, 'public_invoice_by_token', { p_token: link.token, p_ip: '1' })).rejects.toThrow(
      /permission denied/,
    )
    await expect(select(db, finance, 'select token_hash from public.public_invoice_links')).rejects.toThrow(
      /permission denied/,
    )
    await expect(rpc(db, team, 'create_public_link', { p: { invoice_id: link.invoiceId } })).rejects.toThrow(/permiso/)
  })

  it('no comparte borradores y limita los intentos por IP', async () => {
    const d = await draft([line('1', '5')])
    await expect(rpc(db, finance, 'create_public_link', { p: { invoice_id: d.id } })).rejects.toThrow(/emitidas/)
    for (let n = 0; n < 60; n++) await open('x'.repeat(43), '203.0.113.9')
    await expect(open('x'.repeat(43), '203.0.113.9')).rejects.toThrow(/Demasiados intentos/)
  })
})
