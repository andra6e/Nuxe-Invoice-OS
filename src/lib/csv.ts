/**
 * Celda CSV. Un texto que empieza por = + - @ (o tabulador/retorno) se ejecutaría como fórmula al abrir el archivo:
 * se neutraliza con un apóstrofo (X17). Los números propios van como números.
 */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ''
  const isNumber = typeof value === 'number' || /^-?\d+(\.\d+)?$/.test(value)
  const text = !isNumber && /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Archivo completo, con BOM para que Excel reconozca los acentos. */
export const toCsv = (rows: (string | number | null | undefined)[][]) =>
  '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
