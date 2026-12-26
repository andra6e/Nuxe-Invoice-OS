/**
 * Lo que cambia cuando la web se abre dentro de la app iOS (D-070). La app añade esta marca al
 * navegador (`mobile/prepare.mjs`) e inyecta `window.Capacitor`: la web no depende de Capacitor.
 * La marca solo ajusta la interfaz. Nunca decide permisos: cualquiera puede enviarla.
 */
const NATIVE_MARK = 'SistemaFinancieroApp/'

export const isNativeAgent = (userAgent: string | null | undefined) => !!userAgent?.includes(NATIVE_MARK)

type Listener = { remove: () => Promise<void> }
export type NativePlugins = {
  App: {
    addListener(event: 'appUrlOpen', handler: (e: { url: string }) => void): Promise<Listener> | Listener
  }
  Filesystem: {
    writeFile(o: { path: string; data: string; directory: 'CACHE'; recursive: boolean }): Promise<{ uri: string }>
    rmdir(o: { path: string; directory: 'CACHE'; recursive: boolean }): Promise<void>
  }
  Share: { share(o: { files: string[] }): Promise<unknown> }
  SystemBars: { setStyle(o: { style: 'DARK' | 'LIGHT' | 'DEFAULT' }): Promise<void> }
}

/** Los complementos de la app, o null en un navegador. */
export function nativePlugins(): NativePlugins | null {
  if (typeof window === 'undefined' || !isNativeAgent(navigator.userAgent)) return null
  return (window as { Capacitor?: { Plugins?: NativePlugins } }).Capacitor?.Plugins ?? null
}

/** Nombre del archivo según Content-Disposition; primero el que admite tildes. */
export function fileNameFrom(disposition: string | null, fallback: string) {
  const encoded = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  const plain = disposition?.match(/filename="([^"]+)"/i)?.[1]
  let name = plain
  try {
    if (encoded) name = decodeURIComponent(encoded)
  } catch {
    // Mal codificado: vale el nombre simple.
  }
  return safeFileName(name ?? fallback)
}

/** Sin separadores ni puntos iniciales: el nombre no puede salir de la carpeta temporal. */
const safeFileName = (name: string) =>
  name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/^[.\s]+/, '') || 'archivo'

/** Ruta interna de un enlace que abrió la app, o null si no es de esta web. */
export function deepLinkPath(link: string, origin: string) {
  try {
    const url = new URL(link)
    return url.origin === origin ? url.pathname + url.search : null
  } catch {
    return null
  }
}

const SHARE_DIR = 'compartir'

/** Borra lo que quede de un archivo compartido: las facturas no se guardan en el teléfono. */
export const clearShared = (plugins: NativePlugins) =>
  plugins.Filesystem.rmdir({ path: SHARE_DIR, directory: 'CACHE', recursive: true }).catch(() => {})

/** iOS no descarga desde una web incrustada: el archivo se entrega con la hoja «Compartir». false si se cerró sin elegir. */
export async function shareFile(plugins: NativePlugins, name: string, blob: Blob) {
  const data = await toBase64(blob)
  try {
    const { uri } = await plugins.Filesystem.writeFile({
      path: `${SHARE_DIR}/${safeFileName(name)}`,
      data,
      directory: 'CACHE',
      recursive: true,
    })
    await plugins.Share.share({ files: [uri] })
    return true
  } catch (e) {
    // Cerrar la hoja sin elegir nada también llega como error.
    if (!/cancel/i.test(e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e))) throw e
    return false
  } finally {
    await clearShared(plugins)
  }
}

function toBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
