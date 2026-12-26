// Negocios, auditoría, idempotencia, organización y tasas de cambio.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
})

describe('negocios', () => {
  it('se crean en USD por defecto, con slug derivado del nombre y permisos completos para el Owner', async () => {
    const b = await rpc(db, ctx.owner, 'save_business', {
      p: { organization_id: ctx.orgId, name: 'Estrategia de Contenido', invoice_prefix: 'ec' },
    })
    expect(b).toMatchObject({
      slug: 'estrategia-de-contenido',
      invoice_prefix: 'EC',
      base_currency: 'USD',
      default_due_days: 15,
      active: true,
    })
    expect(b.permissions).toContain('invoices.issue')
  })

  it('se pueden facturar en lempiras', async () => {
    const b = await rpc(db, ctx.owner, 'save_business', { p: { id: ctx.businessB, base_currency: 'HNL' } })
    expect(b.base_currency).toBe('HNL')
  })

  it('rechaza prefijos y slugs repetidos o inválidos con mensajes claros', async () => {
    const base = { organization_id: ctx.orgId, name: 'Otro' }
    await expect(rpc(db, ctx.owner, 'save_business', { p: { ...base, invoice_prefix: 'AAA' } })).rejects.toThrow(
      /ya lo usa otro negocio/,
    )
    await expect(rpc(db, ctx.owner, 'save_business', { p: { ...base, invoice_prefix: 'A1' } })).rejects.toThrow(
      /de 2 a 6 letras/,
    )
    await expect(
      rpc(db, ctx.owner, 'save_business', { p: { ...base, name: 'Negocio A', invoice_prefix: 'ZZ' } }),
    ).rejects.toThrow(/dirección "negocio-a"/)
    await expect(
      rpc(db, ctx.owner, 'save_business', { p: { ...base, invoice_prefix: 'ZZ', base_currency: 'XXX' } }),
    ).rejects.toThrow(/no está activa/)
    await expect(
      rpc(db, ctx.owner, 'save_business', {
        p: { ...base, invoice_prefix: 'ZZ', payment_instructions: [{ lines: [] }] },
      }),
    ).rejects.toThrow(/título/)
  })

  it('solo cambia los campos enviados', async () => {
    const antes = await rpc(db, ctx.owner, 'save_business', { p: { id: ctx.businessA, email: 'Hola@Negocio.test' } })
    expect(antes.email).toBe('hola@negocio.test')
    expect(antes.name).toBe('Negocio A')
  })
})

describe('idempotencia (D-021)', () => {
  it('reintentar con la misma clave no duplica y devuelve el mismo resultado', async () => {
    const key = randomUUID()
    const p = { organization_id: ctx.orgId, name: 'Doble Clic', invoice_prefix: 'DC', idempotency_key: key }
    const a = await rpc(db, ctx.owner, 'save_business', { p })
    const b = await rpc(db, ctx.owner, 'save_business', { p })
    expect(b.id).toBe(a.id)
    const n = await db.query<{ n: number }>(
      `select count(*)::int as n from public.businesses where invoice_prefix = 'DC'`,
    )
    expect(n.rows[0]!.n).toBe(1)
  })

  it('la misma clave con otros datos se rechaza', async () => {
    const key = randomUUID()
    await rpc(db, ctx.owner, 'save_business', {
      p: { organization_id: ctx.orgId, name: 'Uno', invoice_prefix: 'UNO', idempotency_key: key },
    })
    await expect(
      rpc(db, ctx.owner, 'save_business', {
        p: { organization_id: ctx.orgId, name: 'Dos', invoice_prefix: 'DOS', idempotency_key: key },
      }),
    ).rejects.toThrow(/otros datos/)
  })
})

describe('auditoría (D-022)', () => {
  it('registra actor, valores anteriores y nuevos', async () => {
    await rpc(db, ctx.owner, 'save_business', { p: { id: ctx.businessA, phone: '+504 0000-0000' } })
    const [log] = await select<{
      actor_user_id: string
      action: string
      old_values: { phone: string | null }
      new_values: { phone: string }
    }>(
      db,
      ctx.owner,
      `select * from public.audit_logs where entity_id = $1 and action = 'update' order by id desc limit 1`,
      [ctx.businessA],
    )
    expect(log).toMatchObject({ actor_user_id: ctx.ownerId, action: 'update' })
    expect(log!.old_values.phone).toBeNull()
    expect(log!.new_values.phone).toBe('+504 0000-0000')
  })

  it('nadie con sesión puede modificar ni borrar la auditoría', async () => {
    await expect(select(db, ctx.owner, 'update public.audit_logs set reason = $1', ['x'])).rejects.toThrow(
      /permission denied/,
    )
    await expect(select(db, ctx.owner, 'delete from public.audit_logs')).rejects.toThrow(/permission denied/)
  })

  it('Finanzas no ve la auditoría salvo que se le conceda', async () => {
    const fm = await addMember(db, ctx.owner, ctx.orgId, 'fm-audit@demo.test', 'finance_manager', [ctx.businessA])
    expect(await select(db, fm.actor, 'select * from public.audit_logs')).toEqual([])
    await rpc(db, ctx.owner, 'update_member_access', {
      p: {
        organization_id: ctx.orgId,
        user_id: fm.id,
        businesses: [{ business_id: ctx.businessA, role: 'finance_manager', extra_permissions: ['audit.read'] }],
      },
    })
    const rows = await select<{ business_id: string }>(db, fm.actor, 'select business_id from public.audit_logs')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.business_id === ctx.businessA)).toBe(true)
  })
})

describe('organización', () => {
  it('el Owner cambia nombre, moneda de consolidación y zona; valida los valores', async () => {
    const o = await rpc(db, ctx.owner, 'update_organization', {
      p_org: ctx.orgId,
      p: { name: 'Nuxe', reporting_currency: 'usd' },
    })
    expect(o).toMatchObject({ name: 'Nuxe', reporting_currency: 'USD', timezone: 'America/Tegucigalpa' })
    await expect(
      rpc(db, ctx.owner, 'update_organization', { p_org: ctx.orgId, p: { timezone: 'Marte/Base' } }),
    ).rejects.toThrow(/zona horaria/)
    await expect(
      rpc(db, ctx.owner, 'update_organization', { p_org: ctx.orgId, p: { reporting_currency: 'JPY' } }),
    ).rejects.toThrow(/no está activa/)
  })
})

describe('tasas de cambio (D-009)', () => {
  it('se insertan como manuales y sobrescribir crea otra fila sin tocar la original', async () => {
    const a = await rpc(db, ctx.owner, 'set_exchange_rate', {
      p: { organization_id: ctx.orgId, base: 'usd', quote: 'hnl', rate: '26.4500', effective_date: '2026-12-20' },
    })
    expect(a).toMatchObject({ base: 'USD', quote: 'HNL', source: 'manual', created_by: ctx.ownerId })
    const b = await rpc(db, ctx.owner, 'set_exchange_rate', {
      p: {
        organization_id: ctx.orgId,
        base: 'USD',
        quote: 'HNL',
        rate: 26.5,
        effective_date: '2026-12-20',
        overrides_id: a.id,
        note: 'Tasa del banco',
      },
    })
    expect(b.overrides_id).toBe(a.id)
    const orig = await db.query<{ rate: string }>('select rate::text from public.exchange_rates where id = $1', [a.id])
    expect(orig.rows[0]!.rate).toBe('26.4500000000')
  })

  it('valida monedas, tasa positiva y fecha no futura', async () => {
    const p = { organization_id: ctx.orgId, base: 'USD', quote: 'HNL', rate: 26, effective_date: '2026-12-01' }
    await expect(rpc(db, ctx.owner, 'set_exchange_rate', { p: { ...p, quote: 'USD' } })).rejects.toThrow(
      /dos monedas distintas/,
    )
    await expect(rpc(db, ctx.owner, 'set_exchange_rate', { p: { ...p, rate: 0 } })).rejects.toThrow(/mayor que cero/)
    await expect(
      rpc(db, ctx.owner, 'set_exchange_rate', { p: { ...p, effective_date: '2999-01-01' } }),
    ).rejects.toThrow(/futuro/)
    await expect(
      rpc(db, ctx.owner, 'set_exchange_rate', { p: { ...p, quote: 'EUR', overrides_id: randomUUID() } }),
    ).rejects.toThrow(/no corresponde/)
  })

  it('las tasas no se pueden modificar ni borrar', async () => {
    await expect(select(db, ctx.owner, 'update public.exchange_rates set rate = 1')).rejects.toThrow(
      /permission denied/,
    )
    await expect(select(db, ctx.owner, 'delete from public.exchange_rates')).rejects.toThrow(/permission denied/)
  })
})

describe('perfil', () => {
  it('cada usuario edita solo su perfil', async () => {
    const r = await rpc(db, ctx.owner, 'update_profile', { p: { full_name: 'Diego', theme: 'light' } })
    expect(r).toMatchObject({ full_name: 'Diego', theme: 'light', locale: 'es-HN' })
    await expect(rpc(db, ctx.owner, 'update_profile', { p: { timezone: 'Nada/Nada' } })).rejects.toThrow(/zona horaria/)
  })
})
