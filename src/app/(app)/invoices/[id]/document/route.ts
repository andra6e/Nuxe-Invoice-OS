import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { documentResponse, invoiceDetailFile } from '@/server/invoice-files'
import { getInvoice } from '@/server/queries'
import { allowRequest, tooMany } from '@/server/rate-limit'

// Arrancar Chromium en frío tarda unos segundos.
export const maxDuration = 60

/**
 * Descarga en PDF o PNG. El acceso lo decide get_invoice (RLS y permisos) con la sesión de quien pide.
 * Con `para=compartir` solo se prepara el archivo: la descarga se anota cuando la persona la hace de verdad.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const query = new URL(request.url).searchParams
  const kind = query.get('format') === 'png' ? 'png' : 'pdf'
  const invoice = z.uuid().safeParse(id).success ? await getInvoice(id) : null
  if (!invoice || !invoice.can.download) return new Response('No encontrado', { status: 404 })

  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub ?? null
  if (!(await allowRequest('document', userId ?? 'anónimo'))) return tooMany()
  const file = await invoiceDetailFile(invoice, kind, userId)
  if (query.get('para') !== 'compartir') {
    const { error } = await supabase.rpc('log_invoice_activity', { p: { invoice_id: id, kind: `${kind}_downloaded` } })
    // La descarga no se pierde porque falle su anotación.
    if (error) console.error('[actividad]', error.code, error.message)
  }
  return documentResponse(file, kind, `${invoice.number ?? 'Factura'} - ${invoice.document.client.name}`)
}
