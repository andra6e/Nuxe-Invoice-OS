// Restauración de una copia de `npm run db:backup`.
//   npm run db:restore -- backups/<fecha>              comprueba la copia: la restaura en una base en memoria y compara
//   npm run db:restore -- backups/<fecha> --sql        además escribe restore.sql para el proyecto nuevo
//   npm run db:restore -- backups/<fecha> --prepare .env.restore
//        en el proyecto nuevo y vacío: crea los usuarios (sin contraseña) y sube los archivos
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { restoreSql } from './lib/restore-sql.mjs'
import { objectPath, readEnv, request } from './lib/server.mjs'

const [dir, ...flags] = process.argv.slice(2)
if (!dir) throw new Error('Indica la carpeta de la copia')
const raw = readFileSync(join(dir, 'data.json'), 'utf8')
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
const data = JSON.parse(raw)
const sha = (x) => createHash('sha256').update(x).digest('hex')
if (sha(raw) !== manifest.data_sha256) throw new Error('data.json no coincide con su hash: la copia está dañada')
for (const f of manifest.files) {
  if (sha(readFileSync(join(dir, 'files', f.bucket, f.path))) !== f.sha256)
    throw new Error(`Archivo dañado: ${f.bucket}/${f.path}`)
}
const sql = restoreSql(raw)

if (flags.includes('--prepare')) {
  const target = readEnv(flags[flags.indexOf('--prepare') + 1])
  if (target.url === readEnv().url) throw new Error('El destino es el proyecto actual: usa uno nuevo')
  const orgs = await (await request(target, '/rest/v1/organizations?select=id&limit=1')).json()
  if (orgs.length > 0) throw new Error('El destino ya tiene datos')
  for (const u of data.users) {
    await request(target, '/auth/v1/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id, email: u.email, email_confirm: true }),
    })
  }
  for (const f of manifest.files) {
    const ext = f.path.split('.').pop()
    const type = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }[ext]
    await request(target, objectPath(f.bucket, f.path), {
      method: 'POST',
      headers: { 'Content-Type': type ?? 'application/octet-stream' },
      body: readFileSync(join(dir, 'files', f.bucket, f.path)),
    })
  }
  console.log(
    `${data.users.length} usuarios y ${manifest.files.length} archivos en el destino. Falta ejecutar restore.sql.`,
  )
  process.exit(0)
}

// Ensayo: mismas migraciones y mismo SQL que en un proyecto real.
const stub = readFileSync('tests/db/harness.ts', 'utf8').match(/SUPABASE_STUB = `([\s\S]*?)`\n/)[1]
const db = await PGlite.create({ extensions: { pgcrypto } })
await db.exec(stub)
for (const f of readdirSync('supabase/migrations').sort())
  await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8').replaceAll('\r\n', '\n'))
for (const u of data.users) await db.query('insert into auth.users (id, email) values ($1, $2)', [u.id, u.email])
await db.exec(sql)

// 1. Cada tabla vuelve a exportarse idéntica.
// Se ordena aquí: el orden alfabético cambia de un servidor a otro.
const diff = await db.query(
  `with c as (select key, (select jsonb_agg(x order by x::text collate "C") from jsonb_array_elements(value) x) as v
              from jsonb_each($1::jsonb->'tables')),
        -- Sin las columnas que añadió una migración posterior a la copia.
        r as (select key, (select jsonb_agg(y order by y::text collate "C")
                           from (select x - array(select k from jsonb_object_keys(x) k
                                                  where not coalesce($1::jsonb->'tables'->key->0 ? k, true)) as y
                                 from jsonb_array_elements(value) x) z) as v
              from jsonb_each(public.export_data()->'tables'))
   select coalesce(c.key, r.key) as t, jsonb_array_length(c.v) as copia, jsonb_array_length(r.v) as restaurada
   from c full join r on c.key = r.key where c.v is distinct from r.v or c.key is null or r.key is null`,
  [raw],
)
// 2. Las claves foráneas, que la carga no comprobó, se cumplen todas.
const fks = await db.query(
  `select conrelid::regclass::text as t, quote_ident(conname) as c, pg_get_constraintdef(oid) as def
   from pg_constraint where contype = 'f' and connamespace = 'public'::regnamespace`,
)
const broken = []
for (const { t, c, def } of fks.rows) {
  await db.exec(`alter table ${t} drop constraint ${c}`)
  await db.exec(`alter table ${t} add constraint ${c} ${def}`).catch((e) => broken.push(`${t}.${c}: ${e.message}`))
}
// 3. Resumen para comparar a la vista.
const totals = await db.query(
  `select b.name as negocio, i.currency as moneda, count(*)::int as facturas, sum(i.total)::text as emitido,
          sum(private.invoice_applied(i.id))::text as cobrado
   from public.invoices i join public.businesses b on b.id = i.business_id where i.status = 'issued' group by 1, 2 order by 1, 2`,
)
if (diff.rows.length || broken.length) {
  console.error('LA COPIA NO SE RESTAURA BIEN', diff.rows, broken)
  process.exit(1)
}
console.log(
  `Copia del ${manifest.exported_at}: ${Object.keys(data.tables).length} tablas idénticas, ${fks.rows.length} claves foráneas comprobadas, ${manifest.files.length} archivos íntegros`,
)
console.table(totals.rows)
if (flags.includes('--sql')) {
  writeFileSync(join(dir, 'restore.sql'), sql)
  console.log(`Escrito ${join(dir, 'restore.sql')}`)
}
