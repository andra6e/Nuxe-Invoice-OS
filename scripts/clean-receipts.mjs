// Comprobantes huérfanos (D-045): se subieron en un formulario que no llegó a guardarse.
// Uso: npm run receipts:clean             lista los candidatos, no borra nada
//      npm run receipts:clean -- --apply  los borra
// Solo cuenta como huérfano un archivo de más de 24 horas cuya ruta no aparece en ninguna fila, tampoco en la
// auditoría: un comprobante que se sustituyó por otro forma parte del historial y se conserva.
import { orphanReceipts } from './lib/orphans.mjs'
import { exportData, readEnv, request } from './lib/server.mjs'

const project = readEnv()
const orphans = orphanReceipts(JSON.parse(await exportData(project)))
for (const f of orphans) console.log(`${f.created_at.slice(0, 16)}  ${f.size ?? '?'} bytes  ${f.path}`)
if (!process.argv.includes('--apply')) {
  console.log(`${orphans.length} huérfanos. Para borrarlos: npm run receipts:clean -- --apply`)
} else if (orphans.length > 0) {
  await request(project, '/storage/v1/object/receipts', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefixes: orphans.map((f) => f.path) }),
  })
  console.log(`${orphans.length} borrados`)
}
