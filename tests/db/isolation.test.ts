// A11 y A13 (permisos): aislamiento entre negocios, organizaciones y roles.
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, type Actor, type TestDb } from './harness'

let db: TestDb
let org1: Awaited<ReturnType<typeof seedOrganization>>
let org2: Awaited<ReturnType<typeof seedOrganization>>
let financeA: Awaited<ReturnType<typeof addMember>>
let teamA: Awaited<ReturnType<typeof addMember>>

const can = async (actor: Actor, business: string, permission: string) =>
  (await select<{ ok: boolean }>(db, actor, 'select private.has_permission($1, $2) as ok', [business, permission]))[0]!
    .ok

beforeAll(async () => {
  db = await createTestDb()
  org1 = await seedOrganization(db, 'Org Uno', 'uno@demo.test')
  org2 = await seedOrganization(db, 'Org Dos', 'dos@demo.test')
  financeA = await addMember(db, org1.owner, org1.orgId, 'finanzas@demo.test', 'finance_manager', [org1.businessA])
  teamA = await addMember(db, org1.owner, org1.orgId, 'equipo@demo.test', 'team_member', [org1.businessA])
})

describe('A11: un usuario del negocio A no accede al negocio B', () => {
  it('Finanzas de A solo ve el negocio A', async () => {
    const rows = await select<{ id: string }>(db, financeA.actor, 'select id from public.businesses')
    expect(rows.map((r) => r.id)).toEqual([org1.businessA])
    const me = await rpc(db, financeA.actor, 'me')
    expect(me.businesses.map((b: { id: string }) => b.id)).toEqual([org1.businessA])
  })

  it('Finanzas de A no puede configurar B ni A (business.settings no está en su rol)', async () => {
    await expect(rpc(db, financeA.actor, 'save_business', { p: { id: org1.businessB, name: 'Hack' } })).rejects.toThrow(
      /No tienes permiso/,
    )
    await expect(rpc(db, financeA.actor, 'save_business', { p: { id: org1.businessA, name: 'Hack' } })).rejects.toThrow(
      /No tienes permiso/,
    )
  })

  it('Finanzas de A tiene permisos financieros en A y ninguno en B', async () => {
    expect(await can(financeA.actor, org1.businessA, 'payments.record')).toBe(true)
    expect(await can(financeA.actor, org1.businessB, 'payments.record')).toBe(false)
    expect(await can(financeA.actor, org1.businessB, 'business.read')).toBe(false)
  })

  it('el Owner de una organización no ve nada de otra', async () => {
    const rows = await select<{ id: string }>(db, org1.owner, 'select id from public.businesses order by name')
    expect(rows.map((r) => r.id).sort()).toEqual([org1.businessA, org1.businessB].sort())
    expect(await select(db, org1.owner, 'select * from public.organizations where id = $1', [org2.orgId])).toEqual([])
    await expect(rpc(db, org1.owner, 'save_business', { p: { id: org2.businessA, name: 'Hack' } })).rejects.toThrow(
      /No tienes permiso/,
    )
    await expect(rpc(db, org1.owner, 'list_members', { p_org: org2.orgId })).rejects.toThrow(/No tienes permiso/)
    await expect(
      rpc(db, org1.owner, 'create_invitation', {
        p: { organization_id: org1.orgId, email: 'x@y.co', role: 'team_member', business_ids: [org2.businessA] },
      }),
    ).rejects.toThrow(/no pertenece/)
  })

  it('las tasas y la auditoría de otra organización no son visibles', async () => {
    await rpc(db, org2.owner, 'set_exchange_rate', {
      p: { organization_id: org2.orgId, base: 'USD', quote: 'HNL', rate: 26.1, effective_date: '2026-12-01' },
    })
    expect(
      await select(db, org1.owner, 'select * from public.exchange_rates where organization_id = $1', [org2.orgId]),
    ).toEqual([])
    expect(
      await select(db, org1.owner, 'select * from public.audit_logs where organization_id = $1', [org2.orgId]),
    ).toEqual([])
  })
})

describe('cobros y gastos entre organizaciones (Fases 4 y 5)', () => {
  it('el Owner de otra organización no ve ni toca cobros, gastos ni sus catálogos', async () => {
    const c = await rpc(db, org2.owner, 'save_client', {
      p: {
        organization_id: org2.orgId,
        name: 'Cliente Org Dos',
        client_type: 'company',
        business_ids: [org2.businessA],
      },
    })
    const pay = await rpc(db, org2.owner, 'record_payment', {
      p: {
        business_id: org2.businessA,
        client_id: c.id,
        amount: '50',
        payment_date: '2026-12-01',
        idempotency_key: crypto.randomUUID(),
      },
    })
    const options = await rpc(db, org2.owner, 'get_expense_options', { p_business: org2.businessA })
    const exp = await rpc(db, org2.owner, 'record_expense', {
      p: {
        business_id: org2.businessA,
        category_id: options.categories[0].id,
        description: 'Gasto ajeno',
        amount: '10',
        expense_date: '2026-12-01',
        idempotency_key: crypto.randomUUID(),
      },
    })
    for (const t of ['payments', 'payment_methods', 'expenses', 'expense_categories', 'vendors']) {
      expect(
        await select(db, org1.owner, `select id from public.${t} where organization_id = $1`, [org2.orgId]),
        t,
      ).toEqual([])
    }
    await expect(rpc(db, org1.owner, 'get_payment', { p_id: pay.id })).rejects.toThrow(/no tienes acceso/)
    await expect(rpc(db, org1.owner, 'get_expense', { p_id: exp.id })).rejects.toThrow(/no tienes acceso/)
    await expect(
      rpc(db, org1.owner, 'void_payment', { p: { payment_id: pay.id, reason: 'Intento ajeno' } }),
    ).rejects.toThrow(/no tienes permiso/)
    await expect(
      rpc(db, org1.owner, 'record_expense_disbursement', {
        p: { expense_id: exp.id, amount: '10', payment_date: '2026-12-01', idempotency_key: crypto.randomUUID() },
      }),
    ).rejects.toThrow(/no tienes permiso/)
    await expect(rpc(db, org1.owner, 'list_payments', { p: { organization_id: org2.orgId } })).rejects.toThrow(
      /No tienes permiso/,
    )
    await expect(rpc(db, org1.owner, 'list_expenses', { p: { organization_id: org2.orgId } })).rejects.toThrow(
      /No tienes permiso/,
    )
  })
})

describe('A13: Team Member sin acceso financiero', () => {
  it('no tiene analítica, importes, pagos, gastos ni tasas', async () => {
    for (const p of [
      'analytics.read',
      'invoices.read_amounts',
      'payments.read',
      'expenses.read',
      'fx.read',
      'clients.read',
    ])
      expect(await can(teamA.actor, org1.businessA, p), p).toBe(false)
  })

  it('sí tiene lo operativo mínimo', async () => {
    for (const p of ['business.read', 'clients.read_basic', 'services.read_basic', 'invoices.read_deliverables'])
      expect(await can(teamA.actor, org1.businessA, p), p).toBe(true)
  })

  it('no ve tasas de cambio', async () => {
    await rpc(db, org1.owner, 'set_exchange_rate', {
      p: { organization_id: org1.orgId, base: 'USD', quote: 'HNL', rate: 26.5, effective_date: '2026-12-01' },
    })
    expect(await select(db, teamA.actor, 'select * from public.exchange_rates')).toEqual([])
    expect((await select(db, financeA.actor, 'select * from public.exchange_rates')).length).toBe(1)
  })

  it('un permiso concedido suelto se aplica solo en ese negocio', async () => {
    await rpc(db, org1.owner, 'update_member_access', {
      p: {
        organization_id: org1.orgId,
        user_id: financeA.id,
        businesses: [{ business_id: org1.businessA, role: 'finance_manager', extra_permissions: ['invoices.void'] }],
      },
    })
    expect(await can(financeA.actor, org1.businessA, 'invoices.void')).toBe(true)
    expect(await can(financeA.actor, org1.businessB, 'invoices.void')).toBe(false)
  })

  it('no se pueden conceder permisos no concedibles', async () => {
    await expect(
      rpc(db, org1.owner, 'update_member_access', {
        p: {
          organization_id: org1.orgId,
          user_id: teamA.id,
          businesses: [{ business_id: org1.businessA, role: 'team_member', extra_permissions: ['members.manage'] }],
        },
      }),
    ).rejects.toThrow(/no se puede conceder/)
  })
})

describe('suspensión y cambios de acceso', () => {
  it('suspender a un miembro le quita el acceso en la siguiente petición', async () => {
    await rpc(db, org1.owner, 'update_member_access', {
      p: { organization_id: org1.orgId, user_id: teamA.id, status: 'suspended' },
    })
    expect(await select(db, teamA.actor, 'select id from public.businesses')).toEqual([])
    expect(await can(teamA.actor, org1.businessA, 'business.read')).toBe(false)
    await rpc(db, org1.owner, 'update_member_access', {
      p: { organization_id: org1.orgId, user_id: teamA.id, status: 'active' },
    })
    expect((await select(db, teamA.actor, 'select id from public.businesses')).length).toBe(1)
  })

  it('quitar un negocio de la lista retira ese acceso', async () => {
    await rpc(db, org1.owner, 'update_member_access', {
      p: {
        organization_id: org1.orgId,
        user_id: teamA.id,
        businesses: [{ business_id: org1.businessB, role: 'team_member' }],
      },
    })
    const rows = await select<{ id: string }>(db, teamA.actor, 'select id from public.businesses')
    expect(rows.map((r) => r.id)).toEqual([org1.businessB])
  })

  it('el acceso del Owner no se cambia desde la API', async () => {
    await expect(
      rpc(db, org1.owner, 'update_member_access', {
        p: { organization_id: org1.orgId, user_id: org1.ownerId, status: 'suspended' },
      }),
    ).rejects.toThrow(/propietario/)
  })

  it('un miembro no ve las membresías de los demás; el Owner sí', async () => {
    const mine = await select<{ user_id: string }>(db, financeA.actor, 'select user_id from public.memberships')
    expect(mine.map((m) => m.user_id)).toEqual([financeA.id])
    expect((await select(db, org1.owner, 'select * from public.memberships')).length).toBe(3)
  })
})
