/** Comprobantes de cobros y gastos (bucket privado «receipts»). */

/** Vercel acepta hasta 4,5 MB por petición; el bucket admite 5 MB. */
export const RECEIPT_MAX_BYTES = 4 * 1024 * 1024
export const RECEIPT_ACCEPT = 'application/pdf,image/png,image/jpeg,image/webp'
export const RECEIPT_FOLDERS = ['payments', 'expenses'] as const
export type ReceiptFolder = (typeof RECEIPT_FOLDERS)[number]

export type ReceiptType = { ext: 'pdf' | 'png' | 'jpg' | 'webp'; mime: string }

/**
 * Tipo real del archivo por sus primeros bytes. No se confía en el nombre ni en el tipo que manda el navegador:
 * un archivo que no es PDF, PNG, JPEG o WebP se rechaza.
 */
export function detectReceiptType(bytes: Uint8Array): ReceiptType | null {
  const starts = (sig: number[], offset = 0) => sig.every((b, i) => bytes[offset + i] === b)
  if (starts([0x25, 0x50, 0x44, 0x46, 0x2d])) return { ext: 'pdf', mime: 'application/pdf' }
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: 'png', mime: 'image/png' }
  if (starts([0xff, 0xd8, 0xff])) return { ext: 'jpg', mime: 'image/jpeg' }
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8))
    return { ext: 'webp', mime: 'image/webp' }
  return null
}

/** Ruta en el bucket: <negocio>/<carpeta>/<uuid>.<ext>. La base exige exactamente esta forma. */
export function receiptPath(businessId: string, folder: ReceiptFolder, id: string, ext: ReceiptType['ext']) {
  return `${businessId}/${folder}/${id}.${ext}`
}
