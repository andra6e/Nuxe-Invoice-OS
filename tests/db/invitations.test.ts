// Invitaciones: token de un solo uso con hash, caducidad, revocación y correo coincidente.
import { beforeAll, describe, expect, it } from 'vitest'
import { SERVICE, createTestDb, createUser, rpc, seedOrganization, user, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
const invite = (email: string, extra: Record<string, unknown> = {}) =>
  rpc(db, ctx.owner, 'create_invitation', {
    p: { organization_id: ctx.orgId, email, role: 'finance_manager', business_ids: [ctx.businessA], ...extra },
  })

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
})

describe('invitaciones', () => {
  it('devuelve el token una vez y en la base solo guarda su hash', async () => {
    const inv = await invite('Ana@Demo.test')
    expect(inv.email).toBe('ana@demo.test')
    expect(inv.token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    const r = await db.query<{ hex: string; plain: boolean }>(
      `select encode(token_hash, 'hex') as hex, token_hash = convert_to($1, 'UTF8') as plain from public.invitations where id = $2`,
      [inv.token, inv.id],
    )
    expect(r.rows[0]!.plain).toBe(false)
    expect(r.rows[0]!.hex).toHaveLength(64)
    const audit = await db.query<{ n: string }>(
      `select new_values::text as n from public.audit_logs where entity_id = $1`,
      [inv.id],
    )
    expect(audit.rows.every((a) => !a.n.includes('token_hash') && !a.n.includes(inv.token))).toBe(true)
  })

  it('la vista previa solo la puede pedir el servidor (service_role)', async () => {
    const inv = await invite('vista@demo.test')
    const prev = await rpc(db, SERVICE, 'invitation_preview', { p_token: inv.token })
    expect(prev).toMatchObject({
      organization: 'Org Demo',
      email: 'vista@demo.test',
      status: 'pending',
      businesses: ['Negocio A'],
      user_exists: false,
    })
    expect(await rpc(db, SERVICE, 'invitation_preview', { p_token: 'x'.repeat(43) })).toBeNull()
    await expect(rpc(db, ctx.owner, 'invitation_preview', { p_token: inv.token })).rejects.toThrow(/permission denied/)
  })

  it('aceptarla con el mismo correo crea la membresía y el acceso al negocio', async () => {
    const inv = await invite('bea@demo.test')
    const id = await createUser(db, 'bea@demo.test')
    await rpc(db, user(id), 'accept_invitation', { p_token: inv.token })
    const me = await rpc(db, user(id), 'me')
    expect(me.organizations[0]).toMatchObject({ id: ctx.orgId, role: 'finance_manager' })
    expect(me.businesses.map((b: { id: string }) => b.id)).toEqual([ctx.businessA])
    await expect(rpc(db, user(id), 'accept_invitation', { p_token: inv.token })).rejects.toThrow(/ya fue aceptada/)
  })

  it('con otro correo se rechaza', async () => {
    const inv = await invite('carla@demo.test')
    const intruso = await createUser(db, 'intruso@demo.test')
    await expect(rpc(db, user(intruso), 'accept_invitation', { p_token: inv.token })).rejects.toThrow(
      /para otro correo/,
    )
  })

  it('una invitación caducada o revocada no sirve', async () => {
    const vieja = await invite('dani@demo.test')
    await db.query(`update public.invitations set expires_at = now() - interval '1 minute' where id = $1`, [vieja.id])
    const dani = await createUser(db, 'dani@demo.test')
    await expect(rpc(db, user(dani), 'accept_invitation', { p_token: vieja.token })).rejects.toThrow(/caducó/)

    const otra = await invite('dani@demo.test')
    await rpc(db, ctx.owner, 'revoke_invitation', { p_id: otra.id })
    await expect(rpc(db, user(dani), 'accept_invitation', { p_token: otra.token })).rejects.toThrow(/revocada/)
  })

  it('invitar de nuevo al mismo correo revoca la invitación anterior', async () => {
    const primera = await invite('eva@demo.test')
    const segunda = await invite('eva@demo.test')
    const eva = await createUser(db, 'eva@demo.test')
    await expect(rpc(db, user(eva), 'accept_invitation', { p_token: primera.token })).rejects.toThrow(/revocada/)
    await rpc(db, user(eva), 'accept_invitation', { p_token: segunda.token })
  })

  it('no se invita a quien ya es miembro ni con datos inválidos', async () => {
    await expect(invite('owner@demo.test')).rejects.toThrow(/ya es miembro/)
    await expect(invite('no-es-correo')).rejects.toThrow(/correo no es válido/)
    await expect(invite('f@demo.test', { role: 'owner' })).rejects.toThrow(/Finanzas o Equipo/)
    await expect(invite('f@demo.test', { business_ids: [] })).rejects.toThrow(/al menos un negocio/)
    await expect(invite('f@demo.test', { expires_in_hours: 1000 })).rejects.toThrow(/caduca entre/)
  })

  it('un token inexistente no revela nada', async () => {
    const x = await createUser(db, 'x@demo.test')
    await expect(rpc(db, user(x), 'accept_invitation', { p_token: 'A'.repeat(43) })).rejects.toThrow(/no existe/)
  })

  it('list_members muestra miembros e invitaciones sin tokens', async () => {
    const r = await rpc(db, ctx.owner, 'list_members', { p_org: ctx.orgId })
    expect(r.members.length).toBeGreaterThanOrEqual(3)
    expect(JSON.stringify(r)).not.toMatch(/token/)
    expect(r.invitations.find((i: { email: string }) => i.email === 'carla@demo.test').status).toBe('pending')
  })
})
