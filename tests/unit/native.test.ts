import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as association } from '@/app/.well-known/apple-app-site-association/route'
import { deepLinkPath, fileNameFrom, isNativeAgent, shareFile, type NativePlugins } from '@/lib/native'
import { isPublicPath } from '@/lib/supabase/proxy'

const ORIGIN = 'https://finanzas.ejemplo.com'

function prepare(appUrl: string | undefined) {
  const dir = mkdtempSync(join(tmpdir(), 'ios-'))
  const env = { ...process.env }
  delete env.APP_URL
  if (appUrl !== undefined) env.APP_URL = appUrl
  try {
    execFileSync('node', ['mobile/prepare.mjs', dir], { env, stdio: 'pipe' })
    return {
      config: JSON.parse(readFileSync(join(dir, 'capacitor.config.json'), 'utf8')),
      offline: readFileSync(join(dir, 'www', 'offline.html'), 'utf8'),
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe('app iOS: preparación', () => {
  it('escribe la configuración y la web la reconoce por su marca', () => {
    const { config, offline } = prepare(`${ORIGIN}/`)
    expect(config.server).toEqual({ url: ORIGIN, errorPath: 'offline.html' })
    expect(isNativeAgent(`Mozilla/5.0 (iPhone) ${config.ios.appendUserAgent}`)).toBe(true)
    expect(config.loggingBehavior).toBe('debug')
    expect(config.server.cleartext).toBeUndefined()
    expect(offline).toContain(`href="${ORIGIN}/"`)
  })
  it('rechaza una dirección ausente, sin HTTPS o con ruta', () => {
    for (const bad of [undefined, 'finanzas', 'http://finanzas.ejemplo.com', `${ORIGIN}/login`, `${ORIGIN}/?a=1`])
      expect(() => prepare(bad)).toThrow()
  })
  it('un navegador normal no se confunde con la app', () => {
    expect(isNativeAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1')).toBe(false)
    expect(isNativeAgent(null)).toBe(false)
  })
})

describe('app iOS: archivos', () => {
  beforeEach(() => {
    // Node no trae FileReader.
    vi.stubGlobal(
      'FileReader',
      class {
        result = ''
        onload?: () => void
        async readAsDataURL(blob: Blob) {
          this.result = `data:x;base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`
          this.onload?.()
        }
      },
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  const plugins = (share: () => Promise<unknown>) => {
    const calls: string[] = []
    const files: { path: string; data: string }[] = []
    const api = {
      Filesystem: {
        writeFile: async (o: { path: string; data: string }) => {
          calls.push('write')
          files.push(o)
          return { uri: `file:///cache/${o.path}` }
        },
        rmdir: async () => void calls.push('clean'),
      },
      Share: {
        share: async () => {
          calls.push('share')
          return share()
        },
      },
    } as unknown as NativePlugins
    return { api, calls, files }
  }

  it('comparte el contenido exacto y no deja copia', async () => {
    const { api, calls, files } = plugins(async () => ({}))
    await shareFile(api, '../INV-1 · Año.pdf', new Blob(['%PDF-ñ']))
    expect(calls).toEqual(['write', 'share', 'clean'])
    expect(files[0]!.path).toBe('compartir/INV-1 · Año.pdf')
    expect(Buffer.from(files[0]!.data, 'base64').toString()).toBe('%PDF-ñ')
  })
  it('cerrar la hoja no es un error; un fallo real sí, y en los dos casos se limpia', async () => {
    const cancelled = plugins(() => Promise.reject({ message: 'Share canceled' }))
    await shareFile(cancelled.api, 'a.csv', new Blob(['a']))
    expect(cancelled.calls.at(-1)).toBe('clean')
    const failed = plugins(() => Promise.reject(new Error('Error sharing item')))
    await expect(shareFile(failed.api, 'a.csv', new Blob(['a']))).rejects.toThrow('sharing')
    expect(failed.calls.at(-1)).toBe('clean')
  })
  it('lee el nombre de la cabecera', () => {
    const header = `attachment; filename="factura.pdf"; filename*=UTF-8''INV-001%20%C2%B7%20Mu%C3%B1oz.pdf`
    expect(fileNameFrom(header, 'x')).toBe('INV-001 · Muñoz.pdf')
    expect(fileNameFrom('attachment; filename="caja.csv"', 'x')).toBe('caja.csv')
    expect(fileNameFrom(`attachment; filename="b.pdf"; filename*=UTF-8''%E0%A4%A`, 'x')).toBe('b.pdf')
    expect(fileNameFrom(null, 'archivo')).toBe('archivo')
  })
})

describe('app iOS: enlaces', () => {
  it('solo abre rutas de esta web', () => {
    expect(deepLinkPath(`${ORIGIN}/invitacion/abc?x=1`, ORIGIN)).toBe('/invitacion/abc?x=1')
    for (const bad of ['https://finanzas.ejemplo.com.evil.com/a', 'javascript:alert(1)', 'otra://a', 'no es url'])
      expect(deepLinkPath(bad, ORIGIN)).toBeNull()
  })
  it('publica la asociación solo con un identificador válido', async () => {
    expect(isPublicPath('/.well-known/apple-app-site-association')).toBe(true)
    vi.stubEnv('IOS_APP_ID', '')
    expect(association().status).toBe(404)
    vi.stubEnv('IOS_APP_ID', 'com.empresa.app')
    expect(association().status).toBe(404)
    vi.stubEnv('IOS_APP_ID', 'ABCDE12345.com.empresa.app')
    const res = association()
    expect(res.headers.get('content-type')).toContain('application/json')
    const body = await res.json()
    expect(body.applinks.details[0].appIDs).toEqual(['ABCDE12345.com.empresa.app'])
    // Las facturas compartidas se abren en el navegador de quien las recibe.
    expect(JSON.stringify(body)).not.toContain('/f/')
    vi.unstubAllEnvs()
  })
})
