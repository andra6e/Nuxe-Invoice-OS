import 'server-only'
import { createHash } from 'node:crypto'
import {
  TEMPLATE_VERSION,
  type DocumentPayment,
  type DocumentState,
  type InvoiceDocument,
} from '@/lib/invoice-document'
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin'
import { renderDocumentFile, type DocumentKind } from './render-document'

const BUCKET = 'documents'

export type InvoiceFileSource = {
  organization_id: string
  business_id: string
  invoice_id: string
  /** Solo las facturas emitidas y vigentes tienen snapshot que conservar. */
  snapshot_id: string | null
  state: DocumentState
  document: InvoiceDocument
  /** Cobrado y saldo a la fecha: los da la base y salen impresos. */
  payment: DocumentPayment
  created_by?: string | null
}

/**
 * Archivo de una factura emitida. Se guarda en Storage privado con su hash, una vez por cada versión: plantilla
 * más importe cobrado a esa fecha (D-052). Un cobro nuevo genera un archivo nuevo y el anterior se conserva.
 * Borradores y anuladas se generan al momento, con su marca de agua.
 */
export async function invoiceFile(source: InvoiceFileSource, kind: DocumentKind): Promise<Buffer> {
  const keep = source.state === 'issued' && source.snapshot_id && hasAdminKey()
  if (!keep) return renderDocumentFile(source.document, source.state, source.payment, kind)

  const admin = createAdminClient()
  const snapshotId = source.snapshot_id!
  const renderKey = `${TEMPLATE_VERSION}:${source.payment.paid}`
  const { data: stored } = await admin
    .from('document_versions')
    .select('storage_path, sha256')
    .eq('snapshot_id', snapshotId)
    .eq('kind', kind)
    .eq('render_key', renderKey)
    .maybeSingle()
  if (stored) {
    const { data } = await admin.storage.from(BUCKET).download(stored.storage_path)
    if (data) {
      const file = Buffer.from(await data.arrayBuffer())
      if (hashHex(file) === stored.sha256) return file
    }
    // No se reemplaza el registro: se entrega una copia recién generada y queda el aviso en los registros.
    console.error('[documentos] el archivo guardado no está o no coincide con su hash', stored.storage_path)
    return renderDocumentFile(source.document, source.state, source.payment, kind)
  }

  const file = await renderDocumentFile(source.document, source.state, source.payment, kind)
  const path = `${source.organization_id}/${source.business_id}/${source.invoice_id}/${snapshotId}-${renderKey.replace(':', '-')}.${kind}`
  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(path, file, { contentType: kind === 'pdf' ? 'application/pdf' : 'image/png', upsert: true })
  if (uploadError) {
    console.error('[documentos] no se pudo guardar el archivo', uploadError.message)
    return file
  }
  const { error } = await admin.from('document_versions').insert({
    organization_id: source.organization_id,
    business_id: source.business_id,
    invoice_id: source.invoice_id,
    snapshot_id: snapshotId,
    kind,
    render_key: renderKey,
    storage_path: path,
    sha256: hashHex(file),
    size_bytes: file.byteLength,
    created_by: source.created_by ?? null,
  })
  // 23505: otra petición lo guardó a la vez; vale cualquiera de los dos.
  if (error && error.code !== '23505') console.error('[documentos] no se pudo registrar el archivo', error.message)
  return file
}

/** bytea de Postgres tal como lo lee y escribe PostgREST. */
const hashHex = (file: Buffer) => `\\x${createHash('sha256').update(file).digest('hex')}`

export function documentResponse(file: Buffer, kind: DocumentKind, name: string) {
  const safe = `${name.replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim() || 'factura'}.${kind}`
  return new Response(new Uint8Array(file), {
    headers: {
      'Content-Type': kind === 'pdf' ? 'application/pdf' : 'image/png',
      'Content-Disposition': `attachment; filename="factura.${kind}"; filename*=UTF-8''${encodeURIComponent(safe)}`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}
