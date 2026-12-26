import { z } from 'zod'
import { documentPayment } from '@/lib/invoice-document'
import { createClient } from '@/lib/supabase/server'
import { documentResponse, invoiceFile } from '@/server/invoice-files'
import { getInvoice } from '@/server/queries'
import { allowRequest, tooMany } from '@/server/rate-limit'

// Arrancar Chromium en frío tarda unos segundos.
export const maxDuration = 60

/** Descarga en PDF o PNG. El acceso lo decide get_invoice (RLS y permisos) con la sesión de quien pide. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const kind = new URL(request.url).searchParams.get('format') === 'png' ? 'png' : 'pdf'
  const invoice = z.uuid().safeParse(id).success ? await getInvoice(id) : null
  if (!invoice || !invoice.can.download) return new Response('No encontrado', { status: 404 })

  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  if (!(await allowRequest('document', claims?.claims?.sub ?? 'anónimo'))) return tooMany()
  const file = await invoiceFile(
    {
      organization_id: invoice.organization_id,
      business_id: invoice.business_id,
      invoice_id: invoice.id,
      snapshot_id: invoice.snapshot_id,
      state: invoice.status,
      document: invoice.document,
      payment: documentPayment(invoice),
      created_by: claims?.claims?.sub ?? null,
    },
    kind,
  )
  const name = `${invoice.number ?? 'Borrador'} - ${invoice.document.client.name}`
  return documentResponse(file, kind, name)
}
