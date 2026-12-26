import { documentResponse, invoiceFile } from '@/server/invoice-files'
import { clientIp } from '@/server/client-ip'
import { openPublicInvoice } from '@/server/public-invoice'
import { allowRequest, tooMany } from '@/server/rate-limit'

export const maxDuration = 60

/** PDF de una factura abierta por enlace público. Sin sesión: el token es la única llave. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const result = await openPublicInvoice(token)
  if (result.status === 'limited') return tooMany()
  if (result.status !== 'ok') return new Response('No encontrado', { status: 404 })
  if (!(await allowRequest('document', await clientIp()))) return tooMany()
  const { invoice } = result
  const file = await invoiceFile(
    {
      organization_id: invoice.organization_id,
      business_id: invoice.business_id,
      invoice_id: invoice.invoice_id,
      snapshot_id: invoice.snapshot_id,
      state: 'issued',
      document: invoice.document,
      payment: { paid: invoice.paid, balance: invoice.balance },
    },
    'pdf',
  )
  return documentResponse(file, 'pdf', `${invoice.document.number} - ${invoice.document.business.name}`)
}
