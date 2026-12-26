// Compartir facturas (D-093): actividad, envío por correo y mensajes por negocio.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, SERVICE, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor
let financeB: Actor
let client: string

async function draft() {
  const d = await rpc(db, ctx.owner, 'save_invoice_draft', {
    p: {
      business_id: ctx.businessA,
      client_id: client,
      items: [{ description: 'Servicio', quantity: '1', unit_price: '300' }],
    },
  })
  return d as { id: string; version: number }
}
async function issued() {
  const d = await draft()
  await rpc(db, ctx.owner, 'issue_invoice', { p: { invoice_id: d.id, version: d.version } })
  return d.id
}
const start = (id: string, extra: Record<string, unknown> = {}, actor: Actor = ctx.owner) =>
  rpc(db, actor, 'start_invoice_email', {
    p: { invoice_id: id, to: 'cliente@example.test', subject: 'Factura', idempotency_key: randomUUID(), ...extra },
  })
const finish = (id: string, provider: string | null, error: string | null = null, actor: Actor = SERVICE) =>
  rpc(db, actor, 'finish_invoice_email', { p_id: id, p_provider_id: provider, p_error: error })
const log = (id: string, kind: string, extra: Record<string, unknown> = {}, actor: Actor = ctx.owner) =>
  rpc(db, actor, 'log_invoice_activity', { p: { invoice_id: id, kind, ...extra } })
const activity = (id: string, actor: Actor = ctx.owner) =>
  rpc<{ kind: string; status: string; recipient: string | null; error: string | null; by: string }[]>(
    db,
    actor,
    'list_invoice_activity',
    { p_invoice: id },
  )

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'team@demo.test', 'team_member', [ctx.businessA])).actor
  financeB = (await addMember(db, ctx.owner, ctx.orgId, 'finb@demo.test', 'finance_manager', [ctx.businessB])).actor
  client = (
    await rpc(db, ctx.owner, 'save_client', {
      p: { organization_id: ctx.orgId, name: 'Cliente', business_ids: [ctx.businessA] },
    })
  ).id
})

describe('actividad', () => {
  it('anota cada acción como lo que es, con quién la hizo', async () => {
    const id = await issued()
    await log(id, 'pdf_downloaded')
    await log(id, 'message_copied', { channel: 'whatsapp' })
    await log(id, 'whatsapp_opened', { channel: 'whatsapp', recipient: '+50400000000' }, finance)
    const rows = await activity(id)
    expect(rows.map((r) => [r.kind, r.status]).sort()).toEqual([
      ['message_copied', 'done'],
      ['pdf_downloaded', 'done'],
      ['whatsapp_opened', 'done'],
    ])
    expect(rows.find((r) => r.kind === 'whatsapp_opened')).toMatchObject({
      by: 'fin@demo.test',
      recipient: '+50400000000',
    })
  })

  it('por aquí no se puede anotar un correo, ni compartir lo que no está emitido', async () => {
    const id = await issued()
    await expect(log(id, 'email')).rejects.toThrow(/no es válida/)
    const d = await draft()
    await expect(log(d.id, 'whatsapp_opened')).rejects.toThrow(/Emite la factura/)
    await log(d.id, 'message_copied')
    await rpc(db, ctx.owner, 'delete_invoice_draft', { p_id: d.id })
  })

  it('ni el equipo ni otro negocio la ven o escriben', async () => {
    const id = await issued()
    await log(id, 'pdf_downloaded')
    for (const actor of [team, financeB]) {
      await expect(activity(id, actor)).rejects.toThrow(/no tienes acceso/)
      await expect(log(id, 'pdf_downloaded', {}, actor)).rejects.toThrow(/no tienes acceso/)
      await expect(start(id, {}, actor)).rejects.toThrow(/no tienes permiso/)
      expect(await select(db, actor, 'select id from public.invoice_activity')).toEqual([])
    }
  })
})

describe('correo', () => {
  it('solo el servidor lo da por enviado, y una sola vez', async () => {
    const id = await issued()
    const mail = await start(id)
    expect(mail).toMatchObject({ status: 'sending', fresh: true })
    await expect(finish(mail.id, 'falso', null, ctx.owner)).rejects.toThrow(/permission denied/)
    await finish(mail.id, 'prov-1')
    expect(await activity(id)).toMatchObject([{ kind: 'email', status: 'sent', recipient: 'cliente@example.test' }])
    await expect(finish(mail.id, null, 'tarde')).rejects.toThrow(/no está en proceso/)
    await expect(
      select(db, SERVICE, "update public.invoice_activity set recipient = 'otro@example.test' where id = $1", [
        mail.id,
      ]),
    ).rejects.toThrow(/no se modifica/)
  })

  it('sin respuesta del proveedor queda como fallido, con su motivo', async () => {
    const id = await issued()
    await finish((await start(id)).id, null, 'Dominio sin verificar')
    expect(await activity(id)).toMatchObject([{ status: 'failed', error: 'Dominio sin verificar' }])
    // Tras un fallo se puede volver a intentar sin confirmar nada.
    expect(await start(id)).toMatchObject({ fresh: true })
  })

  it('no se duplica: misma clave, envío en curso y dirección ya usada', async () => {
    const id = await issued()
    const key = randomUUID()
    const first = await start(id, { idempotency_key: key })
    expect(await start(id, { idempotency_key: key })).toMatchObject({ id: first.id, fresh: false })
    await expect(start(id, { idempotency_key: key, to: 'otro@example.test' })).rejects.toThrow(/otros datos/)
    await expect(start(id)).rejects.toThrow(/Ya se está enviando/)
    await finish(first.id, 'prov-2')
    await expect(start(id)).rejects.toThrow(/ya se envió a esa dirección/)
    expect(await start(id, { again: true })).toMatchObject({ fresh: true })
  })

  it('un envío que nadie resolvió no se da por enviado', async () => {
    const id = await issued()
    const mail = await start(id)
    await db.exec(`alter table public.invoice_activity disable trigger guard;
      update public.invoice_activity set created_at = now() - interval '6 minutes' where id = '${mail.id}';
      alter table public.invoice_activity enable trigger guard;`)
    expect(await activity(id)).toMatchObject([{ status: 'unknown' }])
    expect(await start(id)).toMatchObject({ fresh: true })
  })

  it('valida destinatario y exige que esté emitida', async () => {
    const id = await issued()
    for (const to of ['', 'sin-arroba', 'a@b.test, c@d.test'])
      await expect(start(id, { to })).rejects.toThrow(/no es válido/)
    await expect(start((await draft()).id)).rejects.toThrow(/Emite la factura/)
  })

  it('no toca la factura', async () => {
    const id = await issued()
    const before = await rpc(db, ctx.owner, 'get_invoice', { p_id: id })
    await finish((await start(id)).id, 'prov-3')
    expect(await rpc(db, ctx.owner, 'get_invoice', { p_id: id })).toEqual(before)
  })
})

describe('mensajes', () => {
  const save = (business: string, p: Record<string, unknown>, actor: Actor = ctx.owner) =>
    rpc(db, actor, 'save_invoice_messages', { p: { business_id: business, ...p } })
  const messages = async () => {
    const me = await rpc(db, ctx.owner, 'me')
    return Object.fromEntries(me.businesses.map((b: { id: string; messages: unknown }) => [b.id, b.messages]))
  }

  it('cada negocio tiene los suyos y vacío vuelve al original', async () => {
    await save(ctx.businessA, { whatsapp: 'Hola {{client_name}}', email_subject: 'Factura' })
    expect(await messages()).toEqual({
      [ctx.businessA]: { whatsapp: 'Hola {{client_name}}', email_subject: 'Factura' },
      [ctx.businessB]: {},
    })
    await save(ctx.businessA, { whatsapp: '' })
    expect((await messages())[ctx.businessA]).toEqual({})
  })

  it('pide permiso de configuración y limita el texto', async () => {
    for (const actor of [team, financeB])
      await expect(save(ctx.businessA, { whatsapp: 'x' }, actor)).rejects.toThrow(/permiso/)
    await expect(save(ctx.businessA, { whatsapp: 'x'.repeat(1501) })).rejects.toThrow(/1500/)
    await expect(save(ctx.businessA, { email_subject: 'a\nb' })).rejects.toThrow(/una sola línea/)
  })
})
