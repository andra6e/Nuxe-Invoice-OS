import 'server-only'
import { headers } from 'next/headers'

/** IP de quien pide. En Vercel la pone la plataforma, no el visitante. */
export async function clientIp() {
  const h = await headers()
  return h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
}
