import 'server-only'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import chromium from '@sparticuz/chromium'
import puppeteer from 'puppeteer-core'
import {
  DOCUMENT_FONT_PATH,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  renderInvoiceHtml,
  type DocumentPayment,
  type DocumentState,
  type InvoiceDocument,
} from '@/lib/invoice-document'
import { paginateDocument } from '@/lib/paginate-document'

/** 297 mm a 96 ppp, sin redondear. */
const A4_HEIGHT = (297 / 25.4) * 96

export type DocumentKind = 'pdf' | 'png'

// En el equipo de desarrollo se usa el Chrome o Edge instalado; en Vercel (Linux), el Chromium del paquete.
export const LOCAL_BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
]

// Compartido por todo el proceso, aunque la ruta y las acciones carguen su propia copia de este módulo.
const shared = globalThis as { __chromiumPath?: Promise<string> }

/**
 * Chromium se descomprime en el primer uso. Una segunda petición a la vez vería el archivo a medio escribir y fallaría
 * con ETXTBSY: por eso todas esperan la misma descompresión. Si falla, la siguiente vuelve a intentarlo.
 */
function chromiumPath() {
  return (shared.__chromiumPath ??= chromium.executablePath().catch((error: unknown) => {
    shared.__chromiumPath = undefined
    throw error
  }))
}

async function launchBrowser() {
  const local = process.env.CHROME_PATH || LOCAL_BROWSERS.find((p) => existsSync(p))
  if (local) return puppeteer.launch({ executablePath: local, headless: true })
  chromium.setGraphicsMode = false
  return puppeteer.launch({
    executablePath: await chromiumPath(),
    args: await puppeteer.defaultArgs({ args: chromium.args, headless: 'shell' }),
    headless: 'shell',
  })
}

/** La fuente va incrustada: el PDF y el PNG se ven igual en cualquier servidor. */
async function fontDataUrl() {
  const font = await readFile(join(process.cwd(), 'public', DOCUMENT_FONT_PATH))
  return `data:font/woff2;base64,${font.toString('base64')}`
}

/** Genera el PDF (A4, texto seleccionable) o el PNG (al doble de resolución) con la plantilla y los cortes de la web. */
export async function renderDocumentFile(
  doc: InvoiceDocument,
  state: DocumentState,
  payment: DocumentPayment,
  kind: DocumentKind,
): Promise<Buffer> {
  const html = renderInvoiceHtml(doc, { state, payment, fontSrc: await fontDataUrl() })
  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    // La plantilla es autónoma: sin JavaScript y sin ninguna petición a la red.
    await page.setJavaScriptEnabled(false)
    await page.setRequestInterception(true)
    page.on('request', (request) => void (request.url().startsWith('data:') ? request.continue() : request.abort()))
    await page.setViewport({ width: PAGE_WIDTH, height: PAGE_HEIGHT, deviceScaleFactor: 2 })
    await page.setContent(html, { waitUntil: 'load' })
    if (kind === 'pdf') await page.emulateMediaType('print')
    await page.evaluate(() => document.fonts.ready.then(() => true))
    // `evaluate` corre en el mundo aislado de Puppeteer: no reactiva los scripts de la página.
    const pages = Number(await page.evaluate(`(${paginateDocument.toString()})(document)`))
    const file =
      kind === 'pdf'
        ? await page.pdf({ preferCSSPageSize: true, printBackground: true })
        : await page.screenshot({
            type: 'png',
            // Alto exacto: `fullPage` mide antes de paginar y deja un tramo vacío al final.
            clip: { x: 0, y: 0, width: PAGE_WIDTH, height: Math.floor(pages * A4_HEIGHT) },
            captureBeyondViewport: true,
          })
    return Buffer.from(file)
  } finally {
    await browser.close()
  }
}
