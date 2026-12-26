/**
 * Reparte el documento de factura en páginas A4 (D-051). Es UNA función de DOM sin dependencias externas:
 * la vista previa la llama sobre su iframe y el servidor la ejecuta dentro de Chromium antes de imprimir,
 * así las dos cortan las páginas en el mismo sitio.
 *
 * Reglas: una línea de factura no se parte (salvo que no quepa en una página entera, y entonces solo entre
 * renglones); el encabezado de la tabla se repite; los totales van siempre con al menos una línea; ningún
 * título queda solo al pie de una página.
 *
 * ¡Ojo! Puppeteer la envía como texto: no puede usar nada declarado fuera de ella.
 */
export function paginateDocument(document: Document): number {
  const flow = document.getElementById('flow')!
  const pages = document.getElementById('pages')!
  const template = document.getElementById('page-template') as HTMLTemplateElement
  const tableTemplate = document.getElementById('table-template') as HTMLTemplateElement

  pages.textContent = ''
  let body!: HTMLElement
  let table: HTMLTableSectionElement | null = null

  const newPage = () => {
    const page = template.content.firstElementChild!.cloneNode(true) as HTMLElement
    if (pages.childElementCount > 0) page.classList.add('next')
    pages.append(page)
    body = page.querySelector<HTMLElement>('.body')!
    table = null
  }
  // Un píxel de margen: el motor de impresión puede redondear distinto que la pantalla.
  const fits = () => {
    const last = body.lastElementChild
    return !last || last.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom - 1
  }
  const isFresh = () => body.childElementCount === 0
  const bodyHeight = () => body.getBoundingClientRect().height
  const heightOf = (el: Element) => el.getBoundingClientRect().height

  /** Deja en `el` el texto que cabe, cortado en un espacio, y devuelve el resto. */
  const splitText = (el: HTMLElement): string => {
    const text = el.textContent ?? ''
    const stops: number[] = []
    for (const m of text.matchAll(/\s+/g)) stops.push(m.index)
    let low = 0
    let high = stops.length
    while (low < high) {
      const mid = (low + high + 1) >> 1
      el.textContent = text.slice(0, stops[mid - 1])
      if (fits()) low = mid
      else high = mid - 1
    }
    // Una palabra más larga que la página: se corta por caracteres para no quedar en un bucle.
    let cut = low > 0 ? stops[low - 1]! : 0
    if (cut === 0 && stops.length === 0) {
      let a = 0
      let b = text.length
      while (a < b) {
        const mid = (a + b + 1) >> 1
        el.textContent = text.slice(0, mid)
        if (fits()) a = mid
        else b = mid - 1
      }
      cut = a
    }
    el.textContent = text.slice(0, cut)
    return text.slice(cut).replace(/^[^\S\n]*\n?/, '')
  }

  // ── tabla de líneas
  const openTable = () => {
    const el = tableTemplate.content.firstElementChild!.cloneNode(true) as HTMLTableElement
    body.append(el)
    table = el.tBodies[0]!
  }
  const continuedGroup = (group: HTMLElement) => {
    const copy = group.cloneNode(true) as HTMLElement
    const name = copy.querySelector('.name')!
    if (!name.textContent!.endsWith(' (continuación)')) name.append(' (continuación)')
    copy.querySelector('.n')!.textContent = ''
    return copy
  }

  /** Línea más alta que una página: sus textos siguen en la siguiente, cortados entre renglones. */
  const placeOversized = (row: HTMLElement) => {
    const parts = [...row.querySelectorAll<HTMLElement>('.part')]
    let current = row
    parts.forEach((p) => p.remove())
    table!.append(current)
    const nextRow = () => {
      const copy = row.cloneNode(true) as HTMLElement
      copy.querySelectorAll('.part').forEach((p) => p.remove())
      copy.querySelectorAll('.n').forEach((c) => (c.textContent = ''))
      newPage()
      openTable()
      table!.append(copy)
      current = copy
    }
    for (let part of parts) {
      for (;;) {
        current.querySelector('td')!.append(part)
        if (fits()) break
        const rest = part.classList.contains('text') ? part.cloneNode(true) : null
        const remaining = rest ? splitText(part) : ''
        if (rest && part.textContent && remaining) {
          rest.textContent = remaining
          part = rest as HTMLElement
        } else {
          part.remove()
          if (rest) part.textContent = rest.textContent
          // Ni en una página vacía cabe: se deja y no se insiste.
          if (!current.querySelector('.part')) {
            current.querySelector('td')!.append(part)
            break
          }
        }
        nextRow()
      }
    }
  }

  const placeTable = (source: HTMLElement) => {
    let group: HTMLElement | null = null
    openTable()
    for (const row of [...source.querySelectorAll<HTMLElement>('tr')]) {
      if (row.classList.contains('group')) {
        group = row
        continue
      }
      // El nombre del cliente final va pegado a su primera línea.
      const lead = group && !group.isConnected ? group : null
      const unit = lead ? [lead, row] : [row]
      table!.append(...unit)
      if (fits()) continue

      unit.forEach((r) => r.remove())
      const tableElement = table!.parentElement!
      if (!table!.childElementCount) tableElement.remove()
      if (!isFresh()) newPage()
      openTable()
      const head = lead ?? (group ? continuedGroup(group) : null)
      if (head) table!.append(head)
      table!.append(row)
      if (!fits()) {
        row.remove()
        placeOversized(row)
      }
    }
  }

  // ── totales: si no caben, se llevan la última línea con ellos
  const placeTotals = (totals: HTMLElement) => {
    body.append(totals)
    if (fits()) return
    const rows = table
    const last = rows?.lastElementChild as HTMLElement | null
    const movable =
      last && !last.classList.contains('group') && heightOf(last) + heightOf(totals) < bodyHeight() * 0.8 ? last : null
    totals.remove()
    if (!movable || !rows || rows.childElementCount < 2) {
      newPage()
      body.append(totals)
      return
    }
    let group = movable.previousElementSibling as HTMLElement | null
    if (group?.classList.contains('group')) group.remove()
    else {
      while (group && !group.classList.contains('group')) group = group.previousElementSibling as HTMLElement | null
      if (group) group = continuedGroup(group)
    }
    movable.remove()
    if (!rows.childElementCount) rows.parentElement!.remove()
    newPage()
    openTable()
    if (group) table!.append(group)
    table!.append(movable)
    body.append(totals)
  }

  // ── textos largos (notas y condiciones): se mantienen enteros si es razonable; si no, siguen en otra página
  const placeText = (section: HTMLElement) => {
    body.append(section)
    if (fits()) return
    const height = heightOf(section)
    if (height < bodyHeight() * 0.3 && !isFresh()) {
      section.remove()
      newPage()
      body.append(section)
      return
    }
    for (;;) {
      const text = section.querySelector<HTMLElement>('.text')!
      const full = text.textContent!
      const line = parseFloat(document.defaultView!.getComputedStyle(text).lineHeight)
      const rest = splitText(text)
      const alone = body.childElementCount === 1
      if ((!text.textContent || heightOf(text) < line * 1.5) && !alone) {
        // Quedaría el título con un solo renglón: la sección entera empieza en la página siguiente.
        text.textContent = full
        section.remove()
        newPage()
        body.append(section)
        if (fits()) return
        continue
      }
      if (!rest) return
      // Ni un renglón cabe en una página entera: se deja y no se insiste.
      if (!text.textContent) {
        text.textContent = full
        return
      }
      const next = section.cloneNode(true) as HTMLElement
      next.querySelector('h2')?.remove()
      next.querySelector('.text')!.textContent = rest
      newPage()
      body.append(next)
      if (fits()) return
      section = next
    }
  }

  // ── medios de pago: juntos si caben en una página; si no, cada fila va entera
  const placeMethods = (section: HTMLElement) => {
    body.append(section)
    if (fits()) return
    const height = heightOf(section)
    section.remove()
    // Si caben juntos en una página, no se separan.
    if (!isFresh() && height < bodyHeight()) {
      newPage()
      body.append(section)
      if (fits()) return
      section.remove()
    }
    const rows = [...section.querySelectorAll<HTMLElement>('.methods-row')]
    rows.forEach((r) => r.remove())
    body.append(section)
    rows.forEach((row, i) => {
      section.append(row)
      if (fits()) return
      row.remove()
      if (i === 0) {
        section.remove()
        if (!isFresh()) newPage()
      } else {
        section = section.cloneNode(false) as HTMLElement
        newPage()
      }
      if (!section.isConnected) body.append(section)
      section.append(row)
    })
  }

  newPage()
  // Se trabaja sobre una copia: el original queda intacto y se puede repaginar.
  for (const block of [...flow.children].map((c) => c.cloneNode(true) as HTMLElement)) {
    const kind = block.dataset.kind
    if (kind === 'table') placeTable(block)
    else if (kind === 'totals') placeTotals(block)
    else if (kind === 'text') placeText(block)
    else if (kind === 'methods') placeMethods(block)
    else {
      body.append(block)
      if (!fits() && body.childElementCount > 1) {
        block.remove()
        newPage()
        body.append(block)
      }
    }
  }

  const all = [...pages.children]
  all.forEach((page, i) => {
    page.querySelector('.foot')!.textContent = all.length > 1 ? `Página ${i + 1} de ${all.length}` : ''
  })
  flow.hidden = true
  return all.length
}
