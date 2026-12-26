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
  type DocumentState,
  type InvoiceDocument,
} from '@/lib/invoice-document'

export type DocumentKind = 'pdf' | 'png'

// En el equipo de desarrollo se usa el Chrome o Edge instalado; en Vercel (Linux), el Chromium del paquete.
const LOCAL_BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]

async function launchBrowser() {
  const local = process.env.CHROME_PATH || LOCAL_BROWSERS.find((p) => existsSync(p))
  if (local) return puppeteer.launch({ executablePath: local, headless: true })
  chromium.setGraphicsMode = false
  return puppeteer.launch({
    executablePath: await chromium.executablePath(),
    args: await puppeteer.defaultArgs({ args: chromium.args, headless: 'shell' }),
    headless: 'shell',
  })
}

/** La fuente va incrustada: el PDF y el PNG se ven igual en cualquier servidor. */
async function fontDataUrl() {
  const font = await readFile(join(process.cwd(), 'public', DOCUMENT_FONT_PATH))
  return `data:font/woff2;base64,${font.toString('base64')}`
}

/** Genera el PDF (tamaño carta) o el PNG (al doble de resolución) con la misma plantilla que la web. */
export async function renderDocumentFile(
  doc: InvoiceDocument,
  state: DocumentState,
  kind: DocumentKind,
): Promise<Buffer> {
  const html = renderInvoiceHtml(doc, { state, fontSrc: await fontDataUrl() })
  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    // La plantilla es autónoma: sin JavaScript y sin ninguna petición a la red.
    await page.setJavaScriptEnabled(false)
    await page.setRequestInterception(true)
    page.on('request', (request) => void (request.url().startsWith('data:') ? request.continue() : request.abort()))
    await page.setViewport({ width: PAGE_WIDTH, height: PAGE_HEIGHT, deviceScaleFactor: 2 })
    await page.setContent(html, { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const file =
      kind === 'pdf'
        ? await page.pdf({ preferCSSPageSize: true, printBackground: true })
        : await page.screenshot({ type: 'png', fullPage: true })
    return Buffer.from(file)
  } finally {
    await browser.close()
  }
}
