// Copia de seguridad completa: datos, lista de usuarios (sin contraseñas) y archivos privados.
// Uso: npm run db:backup            → backups/<fecha>/{data.json, manifest.json, files/}
// Contiene datos financieros y bancarios reales: guárdala cifrada y fuera de este equipo. No entra en Git.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { exportData, objectPath, readEnv, request } from './lib/server.mjs'

const project = readEnv()
const raw = await exportData(project)
const data = JSON.parse(raw)
const dir = join('backups', data.exported_at.replace(/[:.+]/g, '-').slice(0, 19))
mkdirSync(join(dir, 'files'), { recursive: true })
const sha = (x) => createHash('sha256').update(x).digest('hex')
writeFileSync(join(dir, 'data.json'), raw)

const files = []
for (const f of data.files) {
  if (f.path.split('/').some((part) => part === '..' || part === '')) throw new Error('Ruta de archivo no válida')
  const bytes = Buffer.from(await (await request(project, objectPath(f.bucket, f.path))).arrayBuffer())
  const target = join(dir, 'files', f.bucket, f.path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, bytes)
  files.push({ bucket: f.bucket, path: f.path, size: bytes.length, sha256: sha(bytes) })
}
const rows = Object.fromEntries(Object.entries(data.tables).map(([t, r]) => [t, r.length]))
writeFileSync(
  join(dir, 'manifest.json'),
  JSON.stringify(
    { exported_at: data.exported_at, data_sha256: sha(raw), rows, users: data.users.length, files },
    null,
    2,
  ),
)
console.log(`Copia en ${dir}`)
console.log(
  `${Object.values(rows).reduce((a, b) => a + b, 0)} filas en ${Object.keys(rows).length} tablas · ${data.users.length} usuarios · ${files.length} archivos`,
)
console.log(`Compruébala: npm run db:restore -- ${dir.replaceAll('\\', '/')}`)
