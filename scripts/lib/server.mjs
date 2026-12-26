// Acceso al proyecto de Supabase con la clave secreta, solo para los scripts de mantenimiento.
import { existsSync, readFileSync } from 'node:fs'

export function readEnv(file = '.env.local') {
  if (!existsSync(file)) throw new Error(`Falta ${file}`)
  const env = {}
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line)
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error(`${file} necesita NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY`)
  return { url, key }
}

/** Petición con la clave secreta. El error nunca incluye la clave. */
export async function request({ url, key }, path, init = {}) {
  const res = await fetch(url + path, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, ...init.headers },
  })
  if (!res.ok)
    throw new Error(`${init.method ?? 'GET'} ${path.split('?')[0]}: ${res.status} ${(await res.text()).slice(0, 200)}`)
  return res
}

/** Texto sin interpretar: así los importes no pasan por los números de JavaScript. */
export const exportData = async (project) =>
  (
    await request(project, '/rest/v1/rpc/export_data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    })
  ).text()

export const objectPath = (bucket, path) =>
  `/storage/v1/object/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`
