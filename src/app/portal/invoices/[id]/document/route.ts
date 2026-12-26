import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin'
import { documentResponse, invoiceFile } from '@/server/invoice-files'
import { getPortalInvoice } from '@/server/portal'
import { allowRequest, tooMany } from '@/server/rate-limit'
import { getMe } from '@/server/session'

export const maxDuration = 60

/** PDF de una factura propia. El acceso lo decide portal_invoice con la sesión de quien pide, antes de nada. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const invoice = await getPortalInvoice(id)
  if (!invoice) return new Response('No encontrado', { status: 404 })
  if (!(await allowRequest('document', (await getMe())?.user_id ?? 'anónimo'))) return tooMany()

  // Los identificadores internos solo ubican el archivo ya guardado: se leen aquí y no salen en la respuesta.
  const { data: ids } = hasAdminKey()
    ? await createAdminClient()
        .from('invoices')
        .select('organization_id, business_id, current_snapshot_id')
        .eq('id', invoice.id)
        .single()
    : { data: null }
  const file = await invoiceFile(
    {
      organization_id: ids?.organization_id ?? '',
      business_id: ids?.business_id ?? '',
      invoice_id: invoice.id,
      snapshot_id: ids?.current_snapshot_id ?? null,
      state: invoice.status,
      document: invoice.document,
      payment: { paid: invoice.paid, balance: invoice.balance },
    },
    'pdf',
  )
  return documentResponse(file, 'pdf', `${invoice.document.number} - ${invoice.document.business.name}`)
}
