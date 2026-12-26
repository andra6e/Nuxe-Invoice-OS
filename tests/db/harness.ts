// Base de datos de prueba: PGlite (Postgres en WASM) con las migraciones reales y los roles de Supabase
// simulados (anon, authenticated, service_role, auth.uid()). Cada archivo de prueba crea su propia base.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { PGlite, type Transaction } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

// Lo mínimo de Supabase que usan las migraciones.
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant execute on function auth.uid() to anon, authenticated, service_role;
`

export type Actor = { role: 'anon' | 'authenticated' | 'service_role'; userId?: string }
export const ANON: Actor = { role: 'anon' }
export const SERVICE: Actor = { role: 'service_role' }
export const user = (userId: string): Actor => ({ role: 'authenticated', userId })

export async function createTestDb() {
  const db = await PGlite.create({ extensions: { pgcrypto } })
  await db.exec(SUPABASE_STUB)
  const dir = join(process.cwd(), 'supabase/migrations')
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    try {
      await db.exec(readFileSync(join(dir, file), 'utf8'))
    } catch (e) {
      throw new Error(`Falló la migración ${file}: ${(e as Error).message}`)
    }
  }
  // Supabase concede esto por defecto al rol de servicio; aquí se hace explícito.
  await db.exec(`grant select, insert, update, delete on all tables in schema public to service_role;`)
  return db
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>

/** Ejecuta fn con el rol y el usuario indicados, como lo haría PostgREST. */
export async function as<T>(db: TestDb, actor: Actor, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${actor.role}`)
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [actor.userId ?? ''])
    return fn(tx)
  })
}

/** Llama una función RPC de public con argumentos con nombre, como supabase.rpc(). */
export async function rpc<T = any>(
  db: TestDb,
  actor: Actor,
  fn: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  if (!/^[a-z_]+$/.test(fn)) throw new Error('nombre de función no válido')
  const keys = Object.keys(args)
  const values = keys.map((k) => (args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]))
  return as(db, actor, async (tx) => {
    const r = await tx.query<{ r: T }>(
      `select to_jsonb(public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')})) as r`,
      values,
    )
    return r.rows[0]!.r
  })
}

/** Selecciona filas de una tabla con el rol indicado (para probar RLS). */
export async function select<T = any>(db: TestDb, actor: Actor, sql: string, params: unknown[] = []): Promise<T[]> {
  return as(db, actor, async (tx) => (await tx.query<T>(sql, params)).rows)
}

/** Crea una cuenta de Auth (el trigger crea su perfil). */
export async function createUser(db: TestDb, email: string): Promise<string> {
  const id = randomUUID()
  await db.query('insert into auth.users (id, email) values ($1, $2)', [id, email])
  return id
}

/** Escenario base: una organización con su Owner y dos negocios. */
export async function seedOrganization(db: TestDb, name = 'Org Demo', ownerEmail = 'owner@demo.test') {
  const ownerId = await createUser(db, ownerEmail)
  const r = await db.query<{ j: { organization_id: string } }>('select private.bootstrap_owner($1, $2) as j', [
    ownerEmail,
    name,
  ])
  const orgId = r.rows[0]!.j.organization_id
  const owner = user(ownerId)
  const a = await rpc(db, owner, 'save_business', {
    p: { organization_id: orgId, name: 'Negocio A', invoice_prefix: 'AAA' },
  })
  const b = await rpc(db, owner, 'save_business', {
    p: { organization_id: orgId, name: 'Negocio B', invoice_prefix: 'BBB' },
  })
  return { orgId, ownerId, owner, businessA: a.id as string, businessB: b.id as string }
}

/** Invita y hace aceptar a un usuario nuevo con un rol en los negocios indicados. */
export async function addMember(
  db: TestDb,
  owner: Actor,
  orgId: string,
  email: string,
  role: 'finance_manager' | 'team_member',
  businessIds: string[],
) {
  const inv = await rpc(db, owner, 'create_invitation', {
    p: { organization_id: orgId, email, role, business_ids: businessIds },
  })
  const id = await createUser(db, email)
  await rpc(db, user(id), 'accept_invitation', { p_token: inv.token })
  return { id, actor: user(id) }
}
