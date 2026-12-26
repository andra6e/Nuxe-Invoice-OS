import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const TABLES = { payment: 'payments', expense: 'expenses', disbursement: 'expense_disbursements' } as const

const notFound = () => new Response('No encontrado', { status: 404, headers: { 'Cache-Control': 'no-store' } })

/**
 * Abre un comprobante con un enlace firmado de un minuto. Leer la fila (RLS) y firmar el archivo
 * (política del bucket) se hace con la sesión de quien lo pide: sin acceso responde igual que si no existiera.
 */
export async function GET(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params
  if (!(kind in TABLES) || !z.uuid().safeParse(id).success) return notFound()
  const supabase = await createClient()
  const { data } = await supabase
    .from(TABLES[kind as keyof typeof TABLES])
    .select('receipt_path')
    .eq('id', id)
    .maybeSingle()
  if (!data?.receipt_path) return notFound()
  const { data: signed } = await supabase.storage.from('receipts').createSignedUrl(data.receipt_path, 60)
  if (!signed?.signedUrl) return notFound()
  // La app iOS pide la dirección para abrirla fuera: su sesión no llega al navegador.
  if (request.headers.get('accept') === 'application/json') {
    return Response.json({ url: signed.signedUrl }, { headers: { 'Cache-Control': 'no-store' } })
  }
  return new Response(null, {
    status: 302,
    headers: { Location: signed.signedUrl, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  })
}
