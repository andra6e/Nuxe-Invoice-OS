# Fase 01 · Foundation

**Estado:** In Progress (entregada el 2026-12-25; quedan verificaciones, ver criterios) · **Fecha:** 2026-12-25

## Objetivo
Base del sistema: autenticación por invitación, organizaciones, negocios, permisos, monedas, auditoría e interfaz principal.

## Funcionalidades implementadas
- Entrar, recuperar y restablecer contraseña, aceptar invitación, pantalla «Sin acceso».
- Resumen con estados vacíos y lista de puesta en marcha.
- Negocios: lista, alta con idempotencia y ajustes con métodos de pago.
- Ajustes: perfil y tema, organización, equipo (invitar, revocar, editar acceso, suspender), monedas y tasas.
- Shell: barra lateral, selector de negocio y vista consolidada, paleta Ctrl/⌘+K, navegación móvil, tema oscuro, claro y del sistema.

## Archivos creados
- Migraciones: `20261226000001_foundation.sql`, `..._000002_access.sql`, `..._000003_api.sql`.
- Aplicación: `src/proxy.ts`; en `src/app/`: `layout.tsx`, `page.tsx`, `not-found.tsx`, `globals.css`, `icon.svg`, `auth/callback/route.ts`, `(auth)/*`, `(app)/{layout,loading,error}.tsx`, `(app)/{overview,businesses,settings}/**`.
- Componentes: `auth/`, `businesses/`, `dashboard/`, `forms/`, `settings/`, `shell/` y `ui/` (salvo `pagination.tsx`).
- Servidor y librerías: `server/{session,queries,errors,types,invitations}.ts`, `server/actions/{auth,businesses,context,currencies,invitations,members,settings}.ts`, `lib/{action,env,format,permissions,schemas,utils}.ts`, `lib/supabase/{admin,proxy,server}.ts`, `types/database.ts`.
- Pruebas: `tests/db/{harness,business-audit-fx,invitations,isolation,security}`, `tests/unit/{app-logic,env-example,format,schemas}`, `tests/stubs/server-only.ts`.
- Calidad: `scripts/check-bundle.mjs`, `.github/workflows/ci.yml` y la configuración del proyecto.

## Archivos modificados
Varios de los anteriores se volvieron a modificar en la Fase 2 (ver [`PHASE_02.md`](PHASE_02.md)).

## Componentes y módulos afectados
Acceso, sesión y shell, Resumen, Negocios, Ajustes (ver [`../ARCHITECTURE_MAP.md`](../ARCHITECTURE_MAP.md) §2).

## Tablas y relaciones de base de datos
`currencies`, `organizations`, `profiles`, `roles`, `permissions`, `role_permissions`, `memberships`, `businesses`, `business_members`, `invitations`, `exchange_rates`, `audit_logs` (12 con RLS), y en `private`: `idempotency_keys`, `rate_limits`. Detalle en [`../../DATABASE.md`](../../DATABASE.md).

## APIs y servicios
RPC: `me`, `update_profile`, `update_organization`, `save_business`, `list_members`, `create_invitation`, `revoke_invitation`, `invitation_preview` (solo `service_role`), `accept_invitation`, `update_member_access`, `set_exchange_rate`.

## Dependencias con otros módulos
Todas las fases dependen de los ayudantes `private.*` de permisos, de la auditoría y de `requireAppContext`.

## Decisiones técnicas
D-003, D-004, D-009, D-015, D-021, D-022, D-026, D-033 a D-036.

## Problemas encontrados y soluciones
1. El alta de negocio no hacía nada: el servidor rechazaba los `null` del formulario. Los esquemas aceptan ahora su propia salida (con prueba).
2. `/loginx` contaba como ruta pública. Se compara la ruta exacta (con prueba).
3. Importes HNL con espacio duro. Formato unificado.
4. Contraste por debajo de WCAG AA en el tema claro. Colores ajustados.
5. Una clave secreta se pegó en `.env.example` (sin commits). Se movió a `.env.local` y una prueba lo impide.

## Pruebas realizadas y resultados (2026-12-25, al cierre de la fase)
- `lint`, `typecheck` y `build` correctos (17 rutas); `check:bundle` sin secretos.
- `npm test`: 76 de 76.
- Mutación de seguridad: 9 pruebas fallan al abrir permisos a propósito.
- Punta a punta en staging (Chrome sin interfaz): flujos de acceso, negocios, tasas e invitación; 390 px sin desbordamiento; sin errores de consola.

## Funcionalidades pendientes
- Recuperar contraseña por correo, de punta a punta.
- Playwright (se planeó aquí; no se instaló).
- Semilla de desarrollo en `supabase/seed/` (la carpeta está vacía).

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| Inicio de sesión e invitación funcionando en staging | ✅ (invitación con cuenta nueva, probada en la Fase 2) |
| A11, A13 (permisos), X01, X02, X03 | ✅ en pruebas de base de datos (PGlite) |
| Ninguna clave secreta en el bundle | ✅ |
| Interfaz revisada a 1440 y 360 px en los dos temas | ❌ No verificado así: la revisión móvil fue a 390 px y no consta el repaso completo en ambos temas |
| Capa de integración contra staging (`QA_PLAN.md` §1) | ❌ Sin suite automatizada |
| Aprobación del Owner | ❌ Pendiente |
