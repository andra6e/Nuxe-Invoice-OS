import { fileNameFrom, nativePlugins, shareFile } from '@/lib/native'

export type InvoiceFile = { name: string; blob: Blob }

/** Pide el documento. `sharing` solo lo prepara: no cuenta como descarga. */
export async function fetchInvoiceFile(
  invoiceId: string,
  format: 'pdf' | 'png',
  { sharing, signal }: { sharing?: boolean; signal?: AbortSignal } = {},
): Promise<InvoiceFile> {
  const url = `/invoices/${invoiceId}/document?format=${format}${sharing ? '&para=compartir' : ''}`
  const res = await fetch(url, { cache: 'no-store', signal })
  // Una sesión caducada responde con la página de acceso: eso no es el archivo.
  if (!res.ok || res.redirected)
    throw new Error(res.status === 429 ? await res.text() : 'No se pudo preparar el documento')
  return { name: fileNameFrom(res.headers.get('content-disposition'), `factura.${format}`), blob: await res.blob() }
}

/** Lo guarda en el dispositivo; en la app iOS, con la hoja «Compartir». false si se cerró sin elegir. */
export async function saveFile({ name, blob }: InvoiceFile): Promise<boolean> {
  const plugins = nativePlugins()
  if (plugins) return shareFile(plugins, name, blob)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}

/** Teléfono o tableta que puede entregar el archivo a otra aplicación. En escritorio la hoja no llega a WhatsApp Web. */
export function canShareFile({ name, blob }: InvoiceFile) {
  if (nativePlugins()) return true
  if (!matchMedia('(pointer: coarse)').matches || !navigator.canShare) return false
  return navigator.canShare({ files: [new File([blob], name, { type: blob.type })] })
}

/** Abre la hoja de compartir con el archivo. false si se cerró sin elegir; error si el dispositivo no lo permite. */
export async function openShareSheet({ name, blob }: InvoiceFile, text: string): Promise<boolean> {
  const plugins = nativePlugins()
  if (plugins) return shareFile(plugins, name, blob)
  try {
    await navigator.share({ files: [new File([blob], name, { type: blob.type })], text })
    return true
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return false
    throw e
  }
}
