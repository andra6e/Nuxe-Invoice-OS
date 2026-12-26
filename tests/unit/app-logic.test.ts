import { describe, expect, it } from 'vitest'
import { isActive, mobileItems, NAV, pageTitle } from '@/components/shell/nav'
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
  const activeFor = (path: string) => NAV.filter((i) => isActive(i, path)).map((i) => i.key)
  it('un solo módulo activo; servicios y negocios son parte de Configuración', () => {
    expect(activeFor('/overview')).toEqual(['overview'])
    expect(activeFor('/clients/3f1c1a3e-8a51-4a6b-9a55-2a8a1b0f1c2d')).toEqual(['clients'])
    expect(activeFor('/payments/reconcile')).toEqual(['movements'])
    expect(activeFor('/movements')).toEqual(['movements'])
    expect(activeFor('/expenses/vendors')).toEqual(['expenses'])
    for (const path of ['/settings', '/settings/members', '/services', '/businesses/demo/settings'])
      expect(activeFor(path)).toEqual(['settings'])
  })
  it('títulos de página', () => {
    expect(pageTitle('/businesses/demo/settings')).toBe('Configuración')
    expect(pageTitle('/settings/currencies')).toBe('Configuración')
    expect(pageTitle('/movements')).toBe('Movimientos')
    expect(pageTitle('/analytics/detail')).toBe('Reportes')
    expect(pageTitle('/clients')).toBe('Clientes')
    expect(pageTitle('/clients/abc')).toBe('Cliente')
    expect(pageTitle('/invoices')).toBe('Facturas')
    expect(pageTitle('/invoices/new')).toBe('Nueva factura')
    expect(pageTitle('/invoices/abc')).toBe('Factura')
    expect(pageTitle('/deliverables')).toBe('Entregables')
    expect(pageTitle('/payments')).toBe('Cobros')
    expect(pageTitle('/payments/new')).toBe('Registrar cobro')
    expect(pageTitle('/payments/reconcile')).toBe('Conciliación')
    expect(pageTitle('/payments/abc')).toBe('Cobro')
    expect(pageTitle('/expenses')).toBe('Gastos')
    expect(pageTitle('/expenses/new')).toBe('Nuevo gasto')
    expect(pageTitle('/expenses/vendors')).toBe('Proveedores')
    expect(pageTitle('/expenses/recurring')).toBe('Gastos recurrentes')
    expect(pageTitle('/expenses/abc')).toBe('Gasto')
  })
  it('la barra móvil lleva cuatro destinos y el resto queda en «Más», sin perder ninguno', () => {
    const all = NAV.map((i) => i.key).filter((k) => k !== 'deliverables')
    const { bar, more } = mobileItems(all)
    expect(bar.map((i) => i.key)).toEqual(['overview', 'invoices', 'movements', 'clients'])
    expect([...bar, ...more].map((i) => i.key).sort()).toEqual([...all].sort())
    // Equipo: sin Facturas, su lugar en la barra lo ocupa Entregables.
    const team = mobileItems(['overview', 'deliverables', 'clients', 'settings'])
    expect(team.bar.map((i) => i.key)).toContain('deliverables')
    expect(team.more.map((i) => i.key)).toEqual(['settings'])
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
