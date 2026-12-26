// Fase 2: clientes compartidos entre negocios, agencias y clientes finales, catálogo de servicios.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let other: Awaited<ReturnType<typeof seedOrganization>>
let fmA: Actor
let fmB: Actor
let tmA: Actor

const newClient = (actor: Actor, p: Record<string, unknown>) =>
  rpc(db, actor, 'save_client', { p: { organization_id: ctx.orgId, ...p } })

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  other = await seedOrganization(db, 'Otra Org', 'owner@otra.test')
  fmA = (await addMember(db, ctx.owner, ctx.orgId, 'fm-a@demo.test', 'finance_manager', [ctx.businessA])).actor
  fmB = (await addMember(db, ctx.owner, ctx.orgId, 'fm-b@demo.test', 'finance_manager', [ctx.businessB])).actor
  tmA = (await addMember(db, ctx.owner, ctx.orgId, 'tm-a@demo.test', 'team_member', [ctx.businessA])).actor
})

describe('clientes compartidos (D-005)', () => {
  let acme: string
  let soloA: string

  beforeAll(async () => {
    acme = (
      await newClient(ctx.owner, {
        name: 'Acme Studio',
        client_type: 'company',
        email: 'Hola@Acme.test',
        tax_id: '08011999000001',
        business_ids: [ctx.businessA, ctx.businessB],
      })
    ).id
    soloA = (await newClient(fmA, { name: 'Solo A', business_ids: [ctx.businessA] })).id
  })

  it('un cliente de dos negocios es una sola ficha con dos vínculos', async () => {
    const rows = await db.query('select count(*)::int as n from public.clients where id = $1', [acme])
    expect(rows.rows[0]).toEqual({ n: 1 })
    const links = await db.query('select business_id from public.business_clients where client_id = $1', [acme])
    expect(links.rows).toHaveLength(2)
    const c = await rpc(db, ctx.owner, 'get_client', { p_id: acme })
    expect(c.email).toBe('hola@acme.test')
    expect(c.businesses.map((b: { id: string }) => b.id).sort()).toEqual([ctx.businessA, ctx.businessB].sort())
  })

  it('el nombre es único en la organización sin distinguir mayúsculas ni espacios', async () => {
    await expect(newClient(ctx.owner, { name: '  acme   STUDIO ', business_ids: [ctx.businessA] })).rejects.toThrow(
      /Ya existe un cliente llamado/,
    )
    // En otra organización el mismo nombre sí se puede usar.
    const x = await rpc(db, other.owner, 'save_client', {
      p: { organization_id: other.orgId, name: 'Acme Studio', business_ids: [other.businessA] },
    })
    expect(x.id).toBeTruthy()
  })

  it('cada negocio solo ve sus clientes', async () => {
    const b = await rpc(db, fmB, 'list_clients', { p: { organization_id: ctx.orgId } })
    const names = b.items.map((i: { name: string }) => i.name)
    expect(names).toContain('Acme Studio')
    expect(names).not.toContain('Solo A')
    await expect(rpc(db, fmB, 'get_client', { p_id: soloA })).rejects.toThrow(/no existe o no tienes acceso/)
    expect(await select(db, fmB, 'select id from public.clients where id = $1', [soloA])).toEqual([])
    // Un negocio fuera de su alcance no se puede pedir como filtro.
    await expect(
      rpc(db, fmB, 'list_clients', { p: { organization_id: ctx.orgId, business_id: ctx.businessA } }),
    ).rejects.toThrow(/No tienes permiso/)
  })

  it('el negocio compartido solo muestra los vínculos que el usuario puede ver', async () => {
    const c = await rpc(db, fmB, 'get_client', { p_id: acme })
    expect(c.businesses.map((b: { id: string }) => b.id)).toEqual([ctx.businessB])
  })

  it('no se crea un cliente en un negocio sin permiso de escritura', async () => {
    await expect(newClient(fmA, { name: 'Intruso', business_ids: [ctx.businessB] })).rejects.toThrow(
      /No tienes permiso/,
    )
    await expect(newClient(fmA, { name: 'Sin negocio', business_ids: [] })).rejects.toThrow(/al menos un negocio/)
    await expect(newClient(fmA, { name: 'Org ajena', business_ids: [other.businessA] })).rejects.toThrow(
      /No tienes permiso/,
    )
  })

  it('los vínculos solo cambian donde el usuario escribe y siempre queda uno', async () => {
    await expect(rpc(db, fmA, 'save_client', { p: { id: soloA, business_ids: [] } })).rejects.toThrow(
      /al menos a un negocio/,
    )
    await expect(
      rpc(db, fmA, 'save_client', { p: { id: soloA, business_ids: [ctx.businessA, ctx.businessB] } }),
    ).rejects.toThrow(/No tienes permiso/)
    // Quitar A de Acme deja el vínculo con B, que fmA no controla.
    await rpc(db, fmA, 'save_client', { p: { id: acme, business_ids: [] } })
    const links = await db.query('select business_id from public.business_clients where client_id = $1', [acme])
    expect(links.rows).toEqual([{ business_id: ctx.businessB }])
    await rpc(db, ctx.owner, 'save_client', { p: { id: acme, business_ids: [ctx.businessA, ctx.businessB] } })
  })

  it('otra organización no ve nada', async () => {
    const r = await rpc(db, other.owner, 'list_clients', { p: { organization_id: ctx.orgId } })
    expect(r).toMatchObject({ items: [], total: 0 })
    await expect(rpc(db, other.owner, 'get_client', { p_id: acme })).rejects.toThrow(/no existe o no tienes acceso/)
    await expect(rpc(db, other.owner, 'save_client', { p: { id: acme, name: 'Robado' } })).rejects.toThrow(
      /no tienes permiso/,
    )
  })

  it('valida correo y país', async () => {
    await expect(
      newClient(ctx.owner, { name: 'Mal correo', email: 'no-es-correo', business_ids: [ctx.businessA] }),
    ).rejects.toThrow(/correo no es válido/)
    await expect(
      newClient(ctx.owner, { name: 'Mal país', country: 'HON', business_ids: [ctx.businessA] }),
    ).rejects.toThrow(/dos letras/)
  })
})

describe('Team Member: solo nombre y tipo', () => {
  let id: string
  beforeAll(async () => {
    id = (
      await newClient(ctx.owner, {
        name: 'Cliente Privado',
        email: 'privado@cliente.test',
        phone: '+504 9999-9999',
        notes: 'nota interna',
        business_ids: [ctx.businessA],
      })
    ).id
  })

  it('la lista y la ficha no traen datos de contacto', async () => {
    const r = await rpc(db, tmA, 'list_clients', { p: { organization_id: ctx.orgId, q: 'privado' } })
    expect(r.items).toHaveLength(1)
    expect(r.items[0]).toMatchObject({ name: 'Cliente Privado', full: false })
    for (const k of ['email', 'phone', 'notes', 'tax_id', 'address', 'country'])
      expect(r.items[0]).not.toHaveProperty(k)
    const c = await rpc(db, tmA, 'get_client', { p_id: id })
    expect(c).not.toHaveProperty('email')
    expect(c.can_edit).toBe(false)
  })

  it('no puede buscar por correo', async () => {
    const r = await rpc(db, tmA, 'list_clients', { p: { organization_id: ctx.orgId, q: 'privado@cliente' } })
    expect(r.total).toBe(0)
  })

  it('la lectura directa se limita a columnas básicas', async () => {
    expect(await select(db, tmA, 'select name, client_type from public.clients where id = $1', [id])).toHaveLength(1)
    await expect(select(db, tmA, 'select email from public.clients')).rejects.toThrow(/permission denied/)
    await expect(select(db, tmA, 'select notes from public.clients')).rejects.toThrow(/permission denied/)
  })

  it('no puede crear ni editar clientes', async () => {
    await expect(newClient(tmA, { name: 'Nuevo', business_ids: [ctx.businessA] })).rejects.toThrow(/No tienes permiso/)
    await expect(rpc(db, tmA, 'save_client', { p: { id, name: 'Otro' } })).rejects.toThrow(/no tienes permiso/)
  })
})

describe('agencias y clientes finales', () => {
  let agency: string
  let agency2: string
  let shared: string

  beforeAll(async () => {
    agency = (await newClient(fmA, { name: 'Agencia Norte', client_type: 'agency', business_ids: [ctx.businessA] })).id
    agency2 = (
      await newClient(ctx.owner, { name: 'Agencia Sur', client_type: 'agency', business_ids: [ctx.businessA] })
    ).id
    shared = (await newClient(fmA, { name: 'Marca Compartida', client_type: 'company', business_ids: [ctx.businessA] }))
      .id
  })

  it('crea un cliente final desde la agencia con los negocios de la agencia', async () => {
    const key = randomUUID()
    const payload = {
      agency_id: agency,
      idempotency_key: key,
      new_client: { name: 'Café Final', client_type: 'company' },
    }
    const r = await rpc(db, fmA, 'set_agency_link', { p: payload })
    expect(r.end_clients.map((e: { name: string }) => e.name)).toEqual(['Café Final'])
    // Reintento con la misma clave: no duplica.
    await rpc(db, fmA, 'set_agency_link', { p: payload })
    const n = await db.query("select count(*)::int as n from public.clients where name = 'Café Final'")
    expect(n.rows[0]).toEqual({ n: 1 })
    const endId = r.end_clients[0].id
    const links = await db.query('select business_id from public.business_clients where client_id = $1', [endId])
    expect(links.rows).toEqual([{ business_id: ctx.businessA }])
  })

  it('un mismo cliente final sirve a dos agencias sin duplicar su ficha', async () => {
    await rpc(db, fmA, 'set_agency_link', { p: { agency_id: agency, end_client_id: shared } })
    await rpc(db, ctx.owner, 'set_agency_link', { p: { agency_id: agency2, end_client_id: shared } })
    const c = await rpc(db, fmA, 'get_client', { p_id: shared })
    expect(c.agencies.map((a: { name: string }) => a.name).sort()).toEqual(['Agencia Norte', 'Agencia Sur'])
    const f = await rpc(db, fmA, 'list_clients', { p: { organization_id: ctx.orgId, agency_id: agency } })
    expect(f.items.map((i: { name: string }) => i.name)).toEqual(['Café Final', 'Marca Compartida'])
  })

  it('reglas de tipo', async () => {
    await expect(rpc(db, fmA, 'set_agency_link', { p: { agency_id: agency, end_client_id: agency2 } })).rejects.toThrow(
      /no puede ser de tipo agencia/,
    )
    await expect(rpc(db, fmA, 'set_agency_link', { p: { agency_id: agency, end_client_id: agency } })).rejects.toThrow(
      /no puede ser de tipo agencia|propio cliente final/,
    )
    await expect(rpc(db, fmA, 'set_agency_link', { p: { agency_id: shared, end_client_id: agency } })).rejects.toThrow(
      /Solo un cliente de tipo agencia/,
    )
    await expect(
      rpc(db, fmA, 'set_agency_link', {
        p: { agency_id: agency, new_client: { name: 'Sub agencia', client_type: 'agency' } },
      }),
    ).rejects.toThrow(/no puede ser de tipo agencia/)
    await expect(rpc(db, fmA, 'save_client', { p: { id: agency, client_type: 'company' } })).rejects.toThrow(
      /no puede dejar de ser agencia/,
    )
    await expect(rpc(db, fmA, 'save_client', { p: { id: shared, client_type: 'agency' } })).rejects.toThrow(
      /no puede ser agencia/,
    )
  })

  it('el trigger protege las reglas aunque se escriba sin la función', async () => {
    await expect(db.query(`update public.clients set client_type = 'person' where id = $1`, [agency])).rejects.toThrow(
      /no puede dejar de ser agencia/,
    )
    await expect(
      db.query(`insert into public.agency_clients (organization_id, agency_id, end_client_id) values ($1, $2, $3)`, [
        ctx.orgId,
        shared,
        agency,
      ]),
    ).rejects.toThrow(/Solo un cliente de tipo agencia/)
  })

  it('desactivar el vínculo lo conserva en el historial', async () => {
    const r = await rpc(db, fmA, 'set_agency_link', {
      p: { agency_id: agency2, end_client_id: shared, status: 'inactive' },
    })
    expect(r.end_clients).toEqual([expect.objectContaining({ name: 'Marca Compartida', link_status: 'inactive' })])
    expect(r.end_client_count).toBe(0)
  })

  it('un usuario de otro negocio no puede vincular ni ver la agencia', async () => {
    await expect(rpc(db, fmB, 'set_agency_link', { p: { agency_id: agency, end_client_id: shared } })).rejects.toThrow(
      /no tienes permiso/,
    )
    expect(await select(db, fmB, 'select * from public.agency_clients')).toEqual([])
  })
})

describe('lista paginada y filtros', () => {
  beforeAll(async () => {
    for (let i = 1; i <= 23; i++) {
      await newClient(ctx.owner, {
        name: `Lote ${String(i).padStart(2, '0')}`,
        client_type: i % 3 === 0 ? 'person' : 'company',
        business_ids: [ctx.businessB],
      })
    }
    const archived = await newClient(ctx.owner, { name: 'Lote archivado', business_ids: [ctx.businessB] })
    await rpc(db, ctx.owner, 'save_client', { p: { id: archived.id, status: 'archived' } })
  })

  const list = (p: Record<string, unknown>) =>
    rpc(db, ctx.owner, 'list_clients', {
      p: { organization_id: ctx.orgId, business_id: ctx.businessB, q: 'lote', ...p },
    })

  it('pagina en el servidor', async () => {
    const p1 = await list({ page_size: 10 })
    expect(p1.total).toBe(23)
    expect(p1.items.map((i: { name: string }) => i.name).slice(0, 2)).toEqual(['Lote 01', 'Lote 02'])
    const p3 = await list({ page_size: 10, page: 3 })
    expect(p3.items.map((i: { name: string }) => i.name)).toEqual(['Lote 21', 'Lote 22', 'Lote 23'])
    const odd = await list({ page_size: 7 })
    expect(odd.page_size).toBe(25)
  })

  it('filtra por tipo y estado', async () => {
    expect((await list({ client_type: 'person' })).total).toBe(7)
    const arch = await list({ status: 'archived' })
    expect(arch.items.map((i: { name: string }) => i.name)).toEqual(['Lote archivado'])
    expect((await list({ status: 'all' })).total).toBe(24)
  })

  it('el texto se busca literal, sin comodines', async () => {
    expect((await list({ q: '%' })).total).toBe(0)
    expect((await list({ q: '_' })).total).toBe(0)
    expect((await list({ q: 'LOTE 1' })).total).toBe(10)
  })

  it('ordena por recientes', async () => {
    const r = await list({ sort: 'recent', page_size: 10 })
    expect(r.items[0].name).toBe('Lote 23')
  })
})

describe('catálogo de servicios', () => {
  it('cada negocio nace con los 11 servicios del §4.2, sin precio', async () => {
    const r = await rpc(db, ctx.owner, 'list_services', { p: { business_id: ctx.businessA } })
    expect(r.items.map((s: { name: string }) => s.name)).toEqual([
      'Reel',
      'TikTok',
      'Short',
      'Podcast',
      'Video largo',
      'Anuncio',
      'Auditoría',
      'Estrategia mensual',
      'Consultoría',
      'Planificación',
      'Asesoría',
    ])
    expect(
      r.items.every(
        (s: { default_price: unknown; currency: string }) => s.default_price === null && s.currency === 'USD',
      ),
    ).toBe(true)
  })

  it('el precio sugerido solo lo ven quienes tienen services.read', async () => {
    const reel = (await rpc(db, ctx.owner, 'list_services', { p: { business_id: ctx.businessA, q: 'reel' } })).items[0]
    await rpc(db, ctx.owner, 'save_service', { p: { id: reel.id, default_price: '150.00' } })
    const fm = await rpc(db, fmA, 'list_services', { p: { business_id: ctx.businessA, q: 'reel' } })
    expect(fm.items[0]).toMatchObject({ default_price: 150, currency: 'USD' })
    const tm = await rpc(db, tmA, 'list_services', { p: { business_id: ctx.businessA, q: 'reel' } })
    expect(tm.prices).toBe(false)
    expect(tm.items[0]).not.toHaveProperty('default_price')
    expect(tm.items[0]).not.toHaveProperty('currency')
    await expect(select(db, tmA, 'select default_price from public.services')).rejects.toThrow(/permission denied/)
    expect(
      (await select(db, tmA, 'select name from public.services where business_id = $1', [ctx.businessA])).length,
    ).toBe(11)
  })

  it('crea, valida y edita según el permiso del negocio del servicio', async () => {
    const key = randomUUID()
    const p = { business_id: ctx.businessA, idempotency_key: key, name: 'Carrusel', category: 'other', unit: 'piece' }
    const s = await rpc(db, fmA, 'save_service', { p })
    expect(await rpc(db, fmA, 'save_service', { p })).toEqual(s)
    await expect(rpc(db, fmA, 'save_service', { p: { ...p, name: 'Otro nombre' } })).rejects.toThrow(/otros datos/)
    await expect(
      rpc(db, fmA, 'save_service', { p: { business_id: ctx.businessA, name: ' carrusel ' } }),
    ).rejects.toThrow(/Ya existe un servicio/)
    await expect(rpc(db, fmA, 'save_service', { p: { id: s.id, default_price: '10.555' } })).rejects.toThrow(
      /hasta 2 decimales/,
    )
    await expect(rpc(db, fmA, 'save_service', { p: { id: s.id, default_price: '-5' } })).rejects.toThrow(
      /número positivo/,
    )
    await expect(rpc(db, fmA, 'save_service', { p: { id: s.id, currency: 'XXX' } })).rejects.toThrow(/no está activa/)
    const hnl = await rpc(db, fmA, 'save_service', {
      p: { id: s.id, default_price: '2500', currency: 'HNL', active: false },
    })
    expect(hnl).toMatchObject({ default_price: 2500, currency: 'HNL', active: false })
    await expect(rpc(db, tmA, 'save_service', { p: { id: s.id, name: 'x' } })).rejects.toThrow(/No tienes permiso/)
    await expect(rpc(db, fmB, 'save_service', { p: { id: s.id, name: 'x' } })).rejects.toThrow(/No tienes permiso/)
    await expect(rpc(db, fmB, 'list_services', { p: { business_id: ctx.businessA } })).rejects.toThrow(
      /No tienes permiso/,
    )
  })

  it('quien escribe servicios sin ver precios no puede cambiarlos', async () => {
    await db.query(`update public.business_members set extra_permissions = '{services.write}' where user_id = $1`, [
      tmA.userId,
    ])
    try {
      const reel = (await rpc(db, tmA, 'list_services', { p: { business_id: ctx.businessA, q: 'reel' } })).items[0]
      const r = await rpc(db, tmA, 'save_service', { p: { id: reel.id, description: 'Vertical 9:16' } })
      expect(r).not.toHaveProperty('default_price')
      await expect(rpc(db, tmA, 'save_service', { p: { id: reel.id, default_price: '1' } })).rejects.toThrow(
        /cambiar precios/,
      )
      await expect(rpc(db, tmA, 'save_service', { p: { id: reel.id, currency: 'HNL' } })).rejects.toThrow(
        /cambiar precios/,
      )
      const price = await db.query('select default_price::text as p from public.services where id = $1', [reel.id])
      expect(price.rows[0]).toEqual({ p: '150.0000' })
    } finally {
      await db.query(`update public.business_members set extra_permissions = '{}' where user_id = $1`, [tmA.userId])
    }
  })

  it('filtra por estado y categoría', async () => {
    const act = await rpc(db, fmA, 'list_services', { p: { business_id: ctx.businessA, status: 'inactive' } })
    expect(act.items.map((s: { name: string }) => s.name)).toEqual(['Carrusel'])
    const shorts = await rpc(db, fmA, 'list_services', { p: { business_id: ctx.businessA, category: 'short_video' } })
    expect(shorts.items).toHaveLength(3)
  })
})

describe('auditoría e idempotencia de clientes', () => {
  it('cada alta y cambio queda en audit_logs con su autor', async () => {
    const key = randomUUID()
    const p = { organization_id: ctx.orgId, name: 'Auditado', business_ids: [ctx.businessA], idempotency_key: key }
    const a = await rpc(db, fmA, 'save_client', { p })
    const b = await rpc(db, fmA, 'save_client', { p })
    expect(b.id).toBe(a.id)
    await rpc(db, fmA, 'save_client', { p: { id: a.id, phone: '+504 2222-2222' } })
    const r = await db.query<{ action: string; actor_user_id: string }>(
      `select action, actor_user_id from public.audit_logs where entity_type = 'clients' and entity_id = $1 order by id`,
      [a.id],
    )
    expect(r.rows.map((x) => x.action)).toEqual(['insert', 'update'])
    expect(new Set(r.rows.map((x) => x.actor_user_id))).toEqual(new Set([fmA.userId]))
    const link = await db.query(
      `select count(*)::int as n from public.audit_logs where entity_type = 'business_clients' and new_values->>'client_id' = $1`,
      [a.id],
    )
    expect(link.rows[0]).toEqual({ n: 1 })
  })
})
