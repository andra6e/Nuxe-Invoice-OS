// Falla si algún secreto del servidor aparece en lo que se envía al navegador (.next/static).
// Uso: npm run build && npm run check:bundle
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const STATIC_DIR = join(process.cwd(), '.next', 'static')
if (!existsSync(STATIC_DIR)) {
  console.error('No existe .next/static. Ejecuta primero `npm run build`.')
  process.exit(1)
}

// Valores reales de .env.local (si existen) más patrones de claves secretas de Supabase.
const secrets = []
for (const file of ['.env.local', '.env.production.local', '.env']) {
  if (!existsSync(file)) continue
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*(SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY)\s*=\s*(.+)\s*$/.exec(line)
    if (m && m[2].length > 10) secrets.push({ name: m[1], value: m[2].replace(/^["']|["']$/g, '') })
  }
}
const patterns = [
  { name: 'clave secreta de Supabase (sb_secret_)', re: /sb_secret_[A-Za-z0-9_-]{10,}/ },
  { name: 'nombre de variable SUPABASE_SECRET_KEY', re: /SUPABASE_SECRET_KEY/ },
  { name: 'JWT con rol service_role', re: /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]*c2VydmljZV9yb2xl/ },
]

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) yield* walk(p)
    else yield p
  }
}

let files = 0
const findings = []
for (const file of walk(STATIC_DIR)) {
  if (!/\.(js|mjs|css|html|json|map|txt)$/.test(file)) continue
  files++
  const text = readFileSync(file, 'utf8')
  for (const s of secrets) if (text.includes(s.value)) findings.push(`${file}: valor de ${s.name}`)
  for (const p of patterns) if (p.re.test(text)) findings.push(`${file}: ${p.name}`)
}

if (findings.length) {
  console.error(`✗ Secretos en el bundle del cliente (${findings.length}):`)
  for (const f of findings) console.error('  ' + f)
  process.exit(1)
}
console.log(`✓ Sin secretos en ${files} archivos de .next/static (${secrets.length} valores reales comprobados)`)
