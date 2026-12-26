// Huella de cada función de public y private según las migraciones del repositorio.
// Sirve para comprobar que una base remota tiene exactamente las mismas: `npm run db:hashes`
// y comparar con la consulta que imprime al final.
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

const stub = readFileSync('tests/db/harness.ts', 'utf8').match(/SUPABASE_STUB = `([\s\S]*?)`\n/)[1]
const db = await PGlite.create({ extensions: { pgcrypto } })
await db.exec(stub)
for (const f of readdirSync('supabase/migrations').sort()) {
  await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8').replaceAll('\r\n', '\n'))
}
const sql = `select md5(string_agg(n.nspname || '.' || p.proname || ':' || md5(p.prosrc), ',' order by n.nspname, p.proname, p.oid::regprocedure::text)) as total, count(*)::int as n
from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'private') and p.prolang in (select oid from pg_language where lanname in ('sql', 'plpgsql'))`
const each = `select n.nspname || '.' || p.proname as fn, left(md5(p.prosrc), 8) as h from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'private') and p.prolang in (select oid from pg_language where lanname in ('sql', 'plpgsql')) order by 1`
console.log((await db.query(sql)).rows[0])
if (process.argv.includes('--each')) for (const r of (await db.query(each)).rows) console.log(r.h, r.fn)
console.log(sql)
