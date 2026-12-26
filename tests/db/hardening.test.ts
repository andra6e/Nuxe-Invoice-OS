import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, ANON, createTestDb, createUser, rpc, seedOrganization, SERVICE, user, type TestDb } from './harness'

let db: TestDb
let s: Awaited<ReturnType<typeof seedOrganization>>
let team: Awaited<ReturnType<typeof addMember>>

beforeAll(async () => {
  db = await createTestDb()
  s = await seedOrganization(db)
  team = await addMember(db, s.owner, s.orgId, 'equipo@demo.test', 'team_member', [s.businessA])
}, 60_000)

describe('límites de peticiones', () => {
  it('corta al superar el máximo y no mezcla sujetos ni operaciones', async () => {
    const hit = (kind: string, subject: string) =>
      rpc<boolean>(db, SERVICE, 'allow_request', { p_kind: kind, p_subject: subject })
    for (let i = 0; i < 3; i++) expect(await hit('reset', 'a@demo.test')).toBe(true)
    expect(await hit('reset', 'a@demo.test')).toBe(false)
    expect(await hit('reset', 'a@demo.test')).toBe(false)
    expect(await hit('reset', 'b@demo.test')).toBe(true)
    expect(await hit('login', 'a@demo.test')).toBe(true)
    await expect(hit('otra', 'x')).rejects.toThrow('Operación desconocida')
  })

  it('no guarda correos ni IP, y borra lo viejo', async () => {
    await db.exec(
      `insert into private.rate_limits (bucket, window_start, hits) values ('viejo', now() - interval '3 days', 1)`,
    )
    await rpc(db, SERVICE, 'allow_request', { p_kind: 'login', p_subject: 'persona@demo.test' })
    const rows = (await db.query<{ bucket: string }>('select bucket from private.rate_limits')).rows.map(
      (r) => r.bucket,
    )
    expect(rows).not.toContain('viejo')
    expect(rows.join()).not.toContain('@demo.test')
  })

  it('solo la llama el servidor', async () => {
    for (const actor of [ANON, s.owner])
      await expect(rpc(db, actor, 'allow_request', { p_kind: 'login', p_subject: 'x' })).rejects.toThrow(
        /permission denied/,
      )
  })
})

describe('auditoría', () => {
  const list = (actor = s.owner, extra: object = {}) =>
    rpc(db, actor, 'list_audit_logs', { p: { organization_id: s.orgId, ...extra } })

  it('el Owner ve quién cambió qué, con el valor anterior y el nuevo', async () => {
    const b = await rpc(db, s.owner, 'me')
    const current = b.businesses.find((x: { id: string }) => x.id === s.businessA)
    await rpc(db, s.owner, 'save_business', {
      p: {
        ...current,
        name: 'Negocio A2',
        payment_instructions: [{ title: 'Banco', lines: ['Cuenta 000-PRUEBA'] }],
        updated_at: undefined,
      },
    })
    const r = await list(s.owner, { entity_type: 'businesses', action: 'update' })
    expect(r.total).toBeGreaterThan(0)
    const row = r.items[0]
    expect(row).toMatchObject({ label: 'Negocio A2', actor: 'owner@demo.test', business_id: s.businessA })
    expect(row.changes).toContainEqual({ field: 'name', old: 'Negocio A', new: 'Negocio A2' })
    expect(row.changes).toContainEqual({ field: 'payment_instructions', old: null, new: null })
    expect(JSON.stringify(r)).not.toContain('000-PRUEBA')
  })

  it('filtra y pagina sin repetir', async () => {
    const p1 = await list(s.owner, { page_size: 10 })
    const p2 = await list(s.owner, { page_size: 10, page: 2 })
    expect(p1.items).toHaveLength(10)
    const ids = [...p1.items, ...p2.items].map((x: { id: number }) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect((await list(s.owner, { from: '2001-01-01', to: '2001-01-31' })).total).toBe(0)
  })

  it('sin audit.read no se ve, y con él solo el negocio propio', async () => {
    await expect(list(team.actor)).rejects.toThrow('No tienes permiso')
    const stranger = user(await createUser(db, 'ajeno@demo.test'))
    await expect(list(stranger)).rejects.toThrow('No tienes permiso')
    await rpc(db, s.owner, 'update_member_access', {
      p: {
        organization_id: s.orgId,
        user_id: team.id,
        businesses: [{ business_id: s.businessA, role: 'team_member', extra_permissions: ['audit.read'] }],
      },
    })
    const own = await list(team.actor)
    expect(own.total).toBeGreaterThan(0)
    expect(own.items.every((x: { business_id: string }) => x.business_id === s.businessA)).toBe(true)
    expect((await list(team.actor, { business_id: s.businessB })).total).toBe(0)
  })
})
