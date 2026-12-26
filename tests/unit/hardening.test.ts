import { describe, expect, it } from 'vitest'
import { describeChanges } from '@/lib/audit'
import { contentSecurityPolicy } from '@/lib/csp'

describe('política de contenido', () => {
  const csp = contentSecurityPolicy('abc123')
  const directive = (name: string, policy = csp) => policy.split('; ').find((d) => d.startsWith(`${name} `)) ?? ''

  it('solo ejecuta scripts con el nonce de la petición', () => {
    expect(directive('script-src')).toBe(`script-src 'self' 'nonce-abc123' 'strict-dynamic'`)
    expect(directive('script-src')).not.toMatch(/unsafe/)
  })
  it('impide incrustar la aplicación, cambiar la base y enviar datos fuera', () => {
    expect(directive('frame-ancestors')).toBe(`frame-ancestors 'none'`)
    expect(directive('base-uri')).toBe(`base-uri 'self'`)
    expect(directive('connect-src')).toBe(`connect-src 'self'`)
    expect(directive('form-action')).toBe(`form-action 'self'`)
  })
  it('eval solo en desarrollo; https forzado solo si la página ya va por https', () => {
    expect(contentSecurityPolicy('x', { dev: true })).toContain(`'unsafe-eval'`)
    expect(csp).toContain('upgrade-insecure-requests')
    expect(contentSecurityPolicy('x', { https: false })).not.toContain('upgrade-insecure-requests')
  })
})

describe('cambios de la auditoría', () => {
  it('muestra nombres e importes legibles y cuenta lo interno', () => {
    const r = describeChanges([
      { field: 'status', old: 'draft', new: 'issued' },
      { field: 'total', old: '100.0000', new: '150.5000' },
      { field: 'rate', old: '25.1234567800', new: '25.0000000000' },
      { field: 'current_snapshot_id', old: null, new: 'x' },
    ])
    expect(r.visible).toEqual([
      { label: 'Estado', from: 'Sin enviar', to: 'Emitida' },
      { label: 'Total', from: '100.00', to: '150.50' },
      { label: 'Tasa', from: '25.12345678', to: '25.00' },
    ])
    expect(r.hidden).toBe(1)
  })
  it('no muestra la ruta del comprobante', () => {
    expect(describeChanges([{ field: 'receipt_path', old: null, new: 'neg/pagos/x.pdf' }]).visible).toEqual([
      { label: 'Comprobante', from: null, to: null },
    ])
  })
})
