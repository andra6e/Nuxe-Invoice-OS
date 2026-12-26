import { z } from 'zod'
import { detectReceiptType, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, receiptPath } from '@/lib/receipts'
import { createClient } from '@/lib/supabase/server'
import { allowRequest, TOO_MANY } from '@/server/rate-limit'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/**
 * Sube un comprobante con la sesión de quien lo envía: la política del bucket decide si puede
 * (payments.record o expenses.write en ese negocio). Devuelve la ruta para guardarla en el cobro o gasto.
 */
export async function POST(request: Request) {
  // Solo desde la propia aplicación.
  const site = request.headers.get('sec-fetch-site')
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if ((site && site !== 'same-origin') || (origin && host && new URL(origin).host !== host)) {
    return json({ error: 'Petición no permitida' }, 403)
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json({ error: 'No se recibió el archivo' }, 400)
  }
  const businessId = z.uuid().safeParse(form.get('business_id'))
  const folder = z.enum(RECEIPT_FOLDERS).safeParse(form.get('folder'))
  const file = form.get('file')
  if (!businessId.success || !folder.success || !(file instanceof File)) {
    return json({ error: 'Recarga la página e inténtalo de nuevo' }, 400)
  }
  if (file.size === 0) return json({ error: 'El archivo está vacío' }, 400)
  if (file.size > RECEIPT_MAX_BYTES) return json({ error: 'El comprobante pesa más de 4 MB' }, 413)

  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = detectReceiptType(bytes)
  if (!type) return json({ error: 'Sube un PDF o una imagen PNG, JPG o WebP' }, 415)

  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  if (!claims?.claims?.sub) return json({ error: 'Inicia sesión para continuar' }, 401)
  if (!(await allowRequest('receipt', claims.claims.sub))) return json({ error: TOO_MANY }, 429)

  const path = receiptPath(businessId.data, folder.data, crypto.randomUUID(), type.ext)
  const { error } = await supabase.storage
    .from('receipts')
    .upload(path, bytes, { contentType: type.mime, upsert: false, cacheControl: '0' })
  if (error) {
    const denied = /row-level security|unauthorized|not allowed/i.test(error.message)
    if (!denied) console.error('[receipts]', error.message)
    return json(
      {
        error: denied ? 'No tienes permiso para subir comprobantes en este negocio' : 'No se pudo subir el comprobante',
      },
      denied ? 403 : 500,
    )
  }
  return json({ path })
}
