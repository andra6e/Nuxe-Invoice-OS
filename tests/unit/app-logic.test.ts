import { describe, expect, it } from 'vitest'
import { isActive, mobileItems, NAV_MAIN, NAV_SETTINGS, pageTitle } from '@/components/shell/nav'
import { can, roleLabel } from '@/lib/permissions'
import { isPublicPath } from '@/lib/supabase/proxy'
import { dbErrorMessage, zodFieldErrors } from '@/server/errors'

describe('rutas públicas del proxy', () => {
  it('solo login, recuperación, callback e invitaciones', () => {
    for (const p of ['/login', '/recuperar', '/auth/callback', '/invitacion/abc', '/f/abc', '/f/abc/document']) {
      expect(isPublicPath(p)).toBe(true)
    }
    for (const p of [
      '/',
      '/overview',
      '/settings/members',
      '/restablecer',
      '/sin-acceso',
      '/loginx',
      '/invitacion',
      '/f',
      '/invoices',
      '/invoices/x/document',
    ]) {
      expect(isPublicPath(p)).toBe(false)
    }
  })
})

describe('navegación', () => {
  const all = [...NAV_MAIN, NAV_SETTINGS]
  const activeFor = (path: string) => all.filter((i) => isActive(i, path, all)).map((i) => i.key)
  it('un solo elemento activo, el de prefijo más largo', () => {
    expect(activeFor('/settings/members')).toEqual(['members'])
    expect(activeFor('/settings/profile')).toEqual(['settings'])
    expect(activeFor('/businesses/nuxe/settings')).toEqual(['businesses'])
    expect(activeFor('/overview')).toEqual(['overview'])
    expect(activeFor('/clients')).toEqual(['clients'])
    expect(activeFor('/clients/3f1c1a3e-8a51-4a6b-9a55-2a8a1b0f1c2d')).toEqual(['clients'])
    expect(activeFor('/services')).toEqual(['services'])
    expect(activeFor('/payments/reconcile')).toEqual(['payments'])
    expect(activeFor('/expenses/vendors')).toEqual(['expenses'])
  })
  it('títulos de página', () => {
    expect(pageTitle('/businesses')).toBe('Negocios')
    expect(pageTitle('/businesses/nuxe/settings')).toBe('Negocio')
    expect(pageTitle('/settings/currencies')).toBe('Monedas y tasas')
    expect(pageTitle('/clients')).toBe('Clientes')
    expect(pageTitle('/clients/abc')).toBe('Cliente')
    expect(pageTitle('/services')).toBe('Servicios')
    expect(pageTitle('/invoices')).toBe('Facturas')
    expect(pageTitle('/invoices/new')).toBe('Nueva factura')
    expect(pageTitle('/invoices/abc')).toBe('Factura')
    expect(pageTitle('/deliverables')).toBe('Entregables')
    expect(pageTitle('/payments')).toBe('Pagos')
    expect(pageTitle('/payments/new')).toBe('Registrar cobro')
    expect(pageTitle('/payments/reconcile')).toBe('Conciliación')
    expect(pageTitle('/payments/abc')).toBe('Pago')
    expect(pageTitle('/expenses')).toBe('Gastos')
    expect(pageTitle('/expenses/new')).toBe('Nuevo gasto')
    expect(pageTitle('/expenses/vendors')).toBe('Proveedores')
    expect(pageTitle('/expenses/recurring')).toBe('Gastos recurrentes')
    expect(pageTitle('/expenses/abc')).toBe('Gasto')
  })
  it('la barra móvil no pasa de cinco destinos', () => {
    const all = NAV_MAIN.map((i) => i.key)
    expect(mobileItems(all).length).toBeLessThanOrEqual(5)
    expect(mobileItems(all).map((i) => i.key)).toContain('invoices')
    expect(mobileItems(all).map((i) => i.key)).toContain('payments')
    // Equipo: sin Facturas, su lugar en la barra lo ocupa Entregables.
    const team = mobileItems(all.filter((k) => k !== 'invoices'))
    expect(team.length).toBeLessThanOrEqual(5)
    expect(team.map((i) => i.key)).toContain('deliverables')
  })
})

describe('permisos en la interfaz', () => {
  it('can y etiquetas de rol', () => {
    expect(can(['fx.read'], 'fx.read')).toBe(true)
    expect(can(undefined, 'fx.read')).toBe(false)
    expect(roleLabel('finance_manager')).toBe('Finanzas')
    expect(roleLabel('desconocido')).toBe('desconocido')
  })
})

describe('mensajes de error de la base', () => {
  it('muestra los mensajes redactados de las RPC y oculta el resto', () => {
    expect(dbErrorMessage({ code: 'P0001', message: 'El prefijo INV ya lo usa otro negocio' })).toBe(
      'El prefijo INV ya lo usa otro negocio',
    )
    expect(dbErrorMessage({ code: '42501', message: 'permission denied for table businesses' })).toBe(
      'No tienes permiso para esta acción',
    )
    expect(dbErrorMessage({ code: '42501', message: 'Inicia sesión para continuar' })).toBe(
      'Inicia sesión para continuar',
    )
    expect(dbErrorMessage({ code: '22P02', message: 'invalid input syntax for type uuid: "x"' })).toBe(
      'Revisa los datos: hay un valor que no es válido',
    )
    expect(dbErrorMessage({ code: 'XX000', message: 'internal detail' })).not.toContain('internal')
  })
  it('errores de Zod por campo', () => {
    expect(
      zodFieldErrors([
        { path: ['email'], message: 'a' },
        { path: ['email'], message: 'b' },
        { path: ['lines', 0], message: 'c' },
      ]),
    ).toEqual({
      email: 'a',
      'lines.0': 'c',
    })
  })
})
