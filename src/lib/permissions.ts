export type RoleKey = 'owner' | 'finance_manager' | 'team_member' | 'client_viewer'

export const ROLE_LABEL: Record<RoleKey, string> = {
  owner: 'Propietario',
  finance_manager: 'Finanzas',
  team_member: 'Equipo',
  client_viewer: 'Cliente',
}

export const ROLE_HINT: Record<'finance_manager' | 'team_member', string> = {
  finance_manager: 'Facturas, cobros, gastos, tasas y reportes de los negocios asignados',
  team_member: 'Entregables y datos básicos, sin importes',
}

export function roleLabel(role: string | null | undefined) {
  return ROLE_LABEL[(role ?? '') as RoleKey] ?? role ?? '—'
}

export type Permission =
  | 'org.manage'
  | 'members.manage'
  | 'business.create'
  | 'business.read'
  | 'business.settings'
  | 'invoice_sequence.manage'
  | 'audit.read'
  | 'import.run'
  | 'fx.read'
  | 'fx.override'
  | 'analytics.read'
  | (string & {})

/** La interfaz oculta lo que no se puede usar; la base de datos es quien decide de verdad (D-003). */
export function can(permissions: readonly string[] | undefined, permission: Permission) {
  return !!permissions?.includes(permission)
}
