/** Copia un texto. Donde el navegador no da acceso al portapapeles, usa la copia clásica. Devuelve si lo consiguió. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return legacyCopy(text)
  }
}

function legacyCopy(text: string) {
  const back = document.activeElement
  // Dentro del diálogo abierto: fuera de él, el foco vuelve al diálogo y no se copia nada.
  const host = back?.closest('[role="dialog"]') ?? document.querySelector('[role="dialog"]') ?? document.body
  const area = document.createElement('textarea')
  area.value = text
  area.readOnly = true
  area.setAttribute('aria-hidden', 'true')
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'
  host.append(area)
  area.focus({ preventScroll: true })
  area.setSelectionRange(0, text.length)
  let copied = false
  try {
    copied = document.execCommand('copy')
  } catch {
    // Sin permiso: quien llama avisa.
  }
  area.remove()
  if (back instanceof HTMLElement) back.focus({ preventScroll: true })
  return copied
}
