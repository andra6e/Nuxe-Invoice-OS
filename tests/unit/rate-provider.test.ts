import { describe, expect, it, vi } from 'vitest'
import { isPublicPath } from '@/lib/supabase/proxy'
import { fetchUsdRates } from '@/server/rate-provider'
import { GET } from '@/app/api/cron/rates/route'

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const D = '2026-12-26'

describe('proveedor de tasas', () => {
  it('devuelve solo las monedas pedidas y con valor válido', async () => {
    const get = vi.fn(async () => reply({ date: D, usd: { hnl: 26.84, eur: 0, mxn: '19', gbp: 0.8 } }))
    expect(await fetchUsdRates(D, ['HNL', 'EUR', 'MXN'], get as never)).toEqual({ HNL: 26.84 })
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('usa la segunda dirección si la primera falla o responde otra fecha', async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce(reply({ date: '2026-12-25', usd: { hnl: 1 } }))
      .mockResolvedValueOnce(reply({ date: D, usd: { hnl: 26.84 } }))
    expect(await fetchUsdRates(D, ['HNL'], get)).toEqual({ HNL: 26.84 })
  })

  it('sin datos no inventa nada', async () => {
    const down = vi.fn().mockRejectedValue(new Error('sin red'))
    expect(await fetchUsdRates(D, ['HNL'], down)).toBeNull()
    expect(await fetchUsdRates(D, ['HNL'], vi.fn(async () => reply({}, 404)) as never)).toBeNull()
  })
})

describe('tarea diaria', () => {
  it('no hace nada sin el secreto', async () => {
    const call = (auth?: string) =>
      GET(new Request('http://x/api/cron/rates', { headers: auth ? { authorization: auth } : {} }))
    vi.stubEnv('CRON_SECRET', '')
    expect((await call('Bearer ')).status).toBe(401)
    vi.stubEnv('CRON_SECRET', 'secreto-de-prueba')
    expect((await call()).status).toBe(401)
    expect((await call('Bearer otro')).status).toBe(401)
    vi.unstubAllEnvs()
    expect(isPublicPath('/api/cron/rates')).toBe(true)
    expect(isPublicPath('/api/otra')).toBe(false)
  })
})
