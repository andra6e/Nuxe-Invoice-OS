// Fase 8: A12 y X18. Un cliente ve solo sus facturas, con una lista cerrada de campos, y nada más del sistema.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addMember,
  ANON,
  createTestDb,
  createUser,
  rpc,
  seedOrganization,
  select,
  user,
  type Actor,
  type TestDb,
} from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let acme: string
let agency: string
let endClient: string
let acmeUser: Actor & { userId: string }
let agencyUser: Actor
let endUser: Actor
const inv: Record<string, string> = {}
const SECRET = 'SECRETO-INTERNO'

async function draft(biz: string, client_id: string, price: string, extra = {}, currency = 'USD') {
  return rpc(db, ctx.owner, 'save_invoice_draft', {
    p: {
      business_id: biz,
      client_id,
      currency,
      issue_date: '2026-03-01',
      internal_notes: SECRET,
      items: [{ description: 'Servicio', quantity: '1', unit_price: price, ...extra }],
    },
  })
}
async function invoice(...args: Parameters<typeof draft>) {
  const d = await draft(...args)
  await rpc(db, ctx.owner, 'issue_invoice', {
    p: { invoice_id: d.id, version: d.version, idempotency_key: randomUUID() },
  })
  return d.id as string
}
const pay = (client_id: string, amount: string, allocations: [string, string][]) =>
  rpc(db, ctx.owner, 'record_payment', {
    p: {
      business_id: ctx.businessA,
      client_id,
      payment_date: '2026-03-10',
      amount,
      currency: 'USD',
      reference: SECRET,
      notes: SECRET,
      idempotency_key: randomUUID(),
      allocations: allocations.map(([invoice_id, a]) => ({ invoice_id, amount: a })),
    },
  })
const invite = (client_id: string, email: string, actor: Actor = ctx.owner) =>
  rpc(db, actor, 'invite_client_user', { p: { client_id, email } })
async function portalUser(client_id: string, email: string) {
  const { token } = await invite(client_id, email)
  const u = user(await createUser(db, email)) as Actor & { userId: string }
  await rpc(db, u, 'accept_invitation', { p_token: token })
  return u
}
const list = (actor: Actor, p = {}) => rpc(db, actor, 'portal_list_invoices', { p })
const ids = (r: { items: { id: string }[] }) => r.items.map((i) => i.id).sort()
const keys = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.flatMap(keys)
    : v && typeof v === 'object'
      ? Object.entries(v).flatMap(([k, x]) => [k, ...keys(x)])
      : []

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fm@demo.test', 'finance_manager', [ctx.businessA])).actor
  const client = async (name: string, client_type: string) =>
    (
      await rpc(db, ctx.owner, 'save_client', {
        p: { organization_id: ctx.orgId, name, client_type, business_ids: [ctx.businessA, ctx.businessB] },
      })
    ).id as string
  acme = await client('Acme', 'company')
  agency = await client('Agencia', 'agency')
  const link = await rpc(db, ctx.owner, 'set_agency_link', {
    p: {
      agency_id: agency,
      new_client: { name: 'Cliente Final', client_type: 'company' },
      idempotency_key: randomUUID(),
    },
  })
  endClient = link.end_clients[0].id

  inv.acmeA = await invoice(ctx.businessA, acme, '100')
  inv.acmeB = await invoice(ctx.businessB, acme, '250')
  inv.acmeHnl = await invoice(ctx.businessA, acme, '2600', {}, 'HNL')
  inv.acmeVoid = await invoice(ctx.businessA, acme, '40')
  await rpc(db, ctx.owner, 'void_invoice', {
    p: { invoice_id: inv.acmeVoid, reason: SECRET, idempotency_key: randomUUID() },
  })
  inv.acmeDraft = (await draft(ctx.businessA, acme, '999')).id
  inv.agency = await invoice(ctx.businessA, agency, '500', { end_client_id: endClient })
  inv.end = await invoice(ctx.businessA, endClient, '70')
  await pay(acme, '60', [[inv.acmeA!, '40']])

  acmeUser = await portalUser(acme, 'cliente@acme.test')
  agencyUser = await portalUser(agency, 'cliente@agencia.test')
  endUser = await portalUser(endClient, 'cliente@final.test')
})

describe('A12 · cada cliente ve solo lo suyo', () => {
  it('lista las facturas emitidas y anuladas propias, nunca los borradores', async () => {
    expect(ids(await list(acmeUser))).toEqual([inv.acmeA, inv.acmeB, inv.acmeHnl, inv.acmeVoid].sort())
  })

  it('una factura ajena, un borrador propio y una inexistente responden lo mismo', async () => {
    for (const id of [inv.agency!, inv.end!, inv.acmeDraft!, randomUUID()]) {
      await expect(rpc(db, acmeUser, 'portal_invoice', { p_id: id })).rejects.toThrow(
        'Esa factura no existe o no tienes acceso',
      )
    }
  })

  it('filtrar por un cliente ajeno no devuelve nada', async () => {
    const r = await list(acmeUser, { client_id: agency })
    expect([r.total, r.items, r.summary]).toEqual([0, [], []])
    expect((await rpc(db, acmeUser, 'portal_list_payments', { p: { client_id: agency } })).items).toEqual([])
    expect(r.clients.map((c: { name: string }) => c.name)).toEqual(['Acme'])
  })

  it('X18: el cliente final no ve la factura de la agencia, ni la agencia la del cliente final', async () => {
    expect(ids(await list(endUser))).toEqual([inv.end])
    expect(ids(await list(agencyUser))).toEqual([inv.agency])
    await expect(rpc(db, endUser, 'portal_invoice', { p_id: inv.agency })).rejects.toThrow(/no tienes acceso/)
    await expect(rpc(db, agencyUser, 'portal_invoice', { p_id: inv.end })).rejects.toThrow(/no tienes acceso/)
  })
})

describe('importes', () => {
  it('los saldos van por negocio y moneda, sin sumar monedas ni contar anuladas', async () => {
    const { summary } = await list(acmeUser)
    expect(summary.map((s: any) => [s.business, s.currency, s.billed, s.paid, s.balance, s.pending_count])).toEqual([
      ['Negocio A', 'HNL', '2600.00', '0.00', '2600.00', 1],
      ['Negocio A', 'USD', '100.00', '40.00', '60.00', 1],
      ['Negocio B', 'USD', '250.00', '0.00', '250.00', 1],
    ])
  })

  it('el detalle trae el documento emitido, el saldo y los pagos aplicados', async () => {
    const d = await rpc(db, acmeUser, 'portal_invoice', { p_id: inv.acmeA })
    const own = await rpc(db, ctx.owner, 'get_invoice', { p_id: inv.acmeA })
    expect(d.document).toEqual(own.document)
    expect([d.paid, d.balance]).toEqual(['40.00', '60.00'])
    expect(d.payments).toEqual([{ date: '2026-03-10', amount: '40.00' }])
  })

  it('el historial muestra lo aplicado, no el cobro completo, y desaparece si el cobro se anula', async () => {
    const r = await rpc(db, acmeUser, 'portal_list_payments', { p: {} })
    expect(r.items.map((x: any) => [x.invoice_id, x.amount, x.currency])).toEqual([[inv.acmeA, '40.00', 'USD']])
    const other = await pay(acme, '10', [[inv.acmeA!, '10']])
    expect((await rpc(db, acmeUser, 'portal_list_payments', { p: {} })).total).toBe(2)
    await rpc(db, ctx.owner, 'void_payment', {
      p: { payment_id: other.id, reason: 'Duplicado', idempotency_key: randomUUID() },
    })
    expect((await rpc(db, acmeUser, 'portal_list_payments', { p: {} })).total).toBe(1)
    expect((await rpc(db, acmeUser, 'portal_invoice', { p_id: inv.acmeA })).balance).toBe('60.00')
  })

  it('filtra por estado y rechaza un filtro inventado', async () => {
    expect((await list(acmeUser, { status: 'pending' })).total).toBe(3)
    expect((await list(acmeUser, { status: 'paid' })).total).toBe(0)
    await expect(list(acmeUser, { status: 'draft' })).rejects.toThrow(/filtro de estado/)
  })
})

describe('el portal no expone campos internos', () => {
  it('ninguna respuesta contiene claves internas ni notas del equipo', async () => {
    const all = [
      await list(acmeUser),
      await rpc(db, acmeUser, 'portal_list_payments', { p: {} }),
      ...(await Promise.all(
        [inv.acmeA, inv.acmeB, inv.acmeHnl, inv.acmeVoid].map((id) =>
          rpc(db, acmeUser, 'portal_invoice', { p_id: id }),
        ),
      )),
      await rpc(db, agencyUser, 'portal_invoice', { p_id: inv.agency }),
    ]
    const forbidden =
      /^(internal_|organization_id|business_id|snapshot_id|payment_id|end_client_id|service_id|created_by|issued_by|void_reason|token|history|audit|reference|method|fee|cost|margin|expense|exchange_rate|version|links?$)/
    expect([...new Set(keys(all))].filter((k) => forbidden.test(k))).toEqual([])
    expect(JSON.stringify(all)).not.toContain(SECRET)
  })

  it('una cuenta de portal no lee ninguna tabla ni usa las demás funciones', async () => {
    const tables = await db.query<{ t: string }>(
      `select relname as t from pg_class c where relnamespace = 'public'::regnamespace and relkind = 'r'
        and has_table_privilege('authenticated', c.oid, 'select') and relname not in ('profiles', 'currencies', 'roles', 'permissions', 'role_permissions')`,
    )
    expect(tables.rows.length).toBeGreaterThan(20)
    for (const { t } of tables.rows) expect(await select(db, acmeUser, `select * from public.${t}`), t).toEqual([])

    const reads: [string, Record<string, unknown>][] = [
      ['get_invoice', { p_id: inv.acmeA }],
      ['get_invoice_balance', { p_id: inv.acmeA }],
      ['get_client', { p_id: acme }],
      ['list_client_access', { p_client: acme }],
      ['list_members', { p_org: ctx.orgId }],
      ['get_analytics', { p: { organization_id: ctx.orgId, from: '2026-01-01', to: '2026-12-31' } }],
      ['get_fx_report', { p: { organization_id: ctx.orgId, from: '2026-01-01', to: '2026-12-31' } }],
      ['get_expense_options', { p_business: ctx.businessA }],
      ['get_payment_options', { p_business: ctx.businessA }],
      ['list_open_invoices', { p: { business_id: ctx.businessA, client_id: acme } }],
    ]
    for (const [fn, args] of reads) await expect(rpc(db, acmeUser, fn, args), fn).rejects.toThrow()
    // Filtra por negocio en vez de fallar: sin permiso, la lista sale vacía.
    expect(await rpc(db, acmeUser, 'get_client_billing', { p_client: acme })).toEqual([])
    for (const fn of ['list_invoices', 'list_payments', 'list_expenses', 'list_clients', 'list_services']) {
      const r = await rpc(db, acmeUser, fn, { p: { organization_id: ctx.orgId } }).catch(() => ({ items: [] }))
      expect(r.items, fn).toEqual([])
    }
  })

  it('tampoco puede modificar nada, ni su propia factura', async () => {
    const before = await db.query('select status, total from public.invoices order by id')
    const key = { idempotency_key: randomUUID() }
    const writes: [string, Record<string, unknown>][] = [
      ['save_invoice_draft', { p: { business_id: ctx.businessA, client_id: acme, currency: 'USD', items: [] } }],
      ['void_invoice', { p: { invoice_id: inv.acmeA, reason: 'x', ...key } }],
      [
        'record_payment',
        {
          p: {
            business_id: ctx.businessA,
            client_id: acme,
            payment_date: '2026-03-01',
            amount: '60',
            currency: 'USD',
            ...key,
          },
        },
      ],
      ['create_public_link', { p: { invoice_id: inv.acmeA } }],
      ['save_client', { p: { id: acme, name: 'Otro' } }],
      ['invite_client_user', { p: { client_id: acme, email: 'amigo@acme.test' } }],
      ['set_client_access', { p: { client_id: acme, user_id: acmeUser.userId, status: 'active' } }],
    ]
    for (const [fn, args] of writes) await expect(rpc(db, acmeUser, fn, args), fn).rejects.toThrow(/permiso/)
    expect((await db.query('select status, total from public.invoices order by id')).rows).toEqual(before.rows)
  })
})

describe('administrar el acceso', () => {
  it('solo el Owner invita y ve quién tiene acceso', async () => {
    await expect(invite(acme, 'otro@acme.test', finance)).rejects.toThrow(/No tienes permiso/)
    await expect(rpc(db, finance, 'list_client_access', { p_client: acme })).rejects.toThrow(/No tienes permiso/)
    const r = await rpc(db, ctx.owner, 'list_client_access', { p_client: acme })
    expect(r.users.map((u: any) => [u.email, u.status])).toEqual([['cliente@acme.test', 'active']])
  })

  it('me() marca la cuenta como portal, sin organizaciones', async () => {
    const me = await rpc(db, acmeUser, 'me')
    expect([me.portal, me.organizations, me.businesses]).toEqual([true, [], []])
    expect((await rpc(db, ctx.owner, 'me')).portal).toBe(false)
  })

  it('el equipo y los extraños no entran al portal', async () => {
    const stranger = user(await createUser(db, 'nadie@demo.test'))
    for (const a of [ctx.owner, finance, stranger]) await expect(list(a)).rejects.toThrow(/No tienes permiso/)
    await expect(list(ANON)).rejects.toThrow(/permission denied/)
  })

  it('no invita a alguien del equipo, a quien ya entró ni a un cliente archivado', async () => {
    await expect(invite(acme, 'fm@demo.test')).rejects.toThrow(/es de tu equipo/)
    await expect(invite(acme, 'cliente@acme.test')).rejects.toThrow(/ya tiene acceso/)
    const c = await rpc(db, ctx.owner, 'save_client', {
      p: { organization_id: ctx.orgId, name: 'Archivado', client_type: 'company', business_ids: [ctx.businessA] },
    })
    await rpc(db, ctx.owner, 'save_client', { p: { id: c.id, status: 'archived' } })
    await expect(invite(c.id, 'a@archivado.test')).rejects.toThrow(/archivado/)
  })

  it('la invitación sirve una vez, para ese correo, y no aparece en Equipo ni crea membresía', async () => {
    const first = await invite(acme, 'nuevo@acme.test')
    const second = await invite(acme, 'nuevo@acme.test')
    expect((await rpc(db, ctx.owner, 'list_client_access', { p_client: acme })).invitations).toHaveLength(1)
    expect(JSON.stringify(await rpc(db, ctx.owner, 'list_members', { p_org: ctx.orgId }))).not.toContain('nuevo@acme')
    const u = user(await createUser(db, 'nuevo@acme.test'))
    await expect(rpc(db, u, 'accept_invitation', { p_token: first.token })).rejects.toThrow()
    await expect(rpc(db, endUser, 'accept_invitation', { p_token: second.token })).rejects.toThrow()
    await rpc(db, u, 'accept_invitation', { p_token: second.token })
    await expect(rpc(db, u, 'accept_invitation', { p_token: second.token })).rejects.toThrow()
    const m = await db.query('select 1 from public.memberships where user_id = $1', [u.userId])
    expect(m.rows).toEqual([])
    expect((await list(u)).total).toBe(4)
  })

  it('quitar el acceso corta la siguiente petición, y se puede devolver', async () => {
    const set = (status: string) =>
      rpc(db, ctx.owner, 'set_client_access', { p: { client_id: acme, user_id: acmeUser.userId, status } })
    await set('revoked')
    await expect(list(acmeUser)).rejects.toThrow(/No tienes permiso/)
    await expect(rpc(db, acmeUser, 'portal_invoice', { p_id: inv.acmeA })).rejects.toThrow(/No tienes permiso/)
    expect((await rpc(db, acmeUser, 'me')).portal).toBe(false)
    await set('active')
    expect((await list(acmeUser)).total).toBe(4)
    const log = await db.query("select 1 from public.audit_logs where entity_type = 'client_users'")
    expect(log.rows.length).toBeGreaterThanOrEqual(5)
  })
})
