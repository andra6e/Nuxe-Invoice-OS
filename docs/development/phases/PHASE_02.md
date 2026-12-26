# Fase 02 · Clientes y servicios

**Estado:** In Progress (entregada el 2026-12-25; falta revisión visual completa y aprobación) · **Fecha:** 2026-12-25

## Objetivo
Clientes (incluidas agencias y sus clientes finales) y catálogo de servicios por negocio, con permisos por columna.

## Funcionalidades implementadas
- `/clients`: búsqueda, filtros, orden y paginación en la base; alta con aviso de nombres parecidos; filtro por negocio.
- `/clients/[id]`: ficha completa o básica según el rol, edición, archivo, clientes finales y agencias. El historial está vacío hasta la Fase 3.
- `/services`: catálogo por negocio, precio sugerido opcional, alta, edición y activación.
- 11 servicios iniciales sin precio para cada negocio.

## Archivos creados
`supabase/migrations/20261226000004_clients_services.sql`, `20261226000005_service_price_guard.sql`, `src/lib/catalog.ts`, `src/server/actions/{clients,services}.ts`, `src/components/clients/{agency-links,client-filters,client-form-dialog,client-type-badge}.tsx`, `src/components/services/services-manager.tsx`, `src/components/ui/pagination.tsx`, `src/app/(app)/{clients/page,clients/[id]/page,services/page}.tsx`, `tests/db/clients-services.test.ts`.

## Archivos modificados
`src/lib/schemas.ts`, `src/server/{queries,types}.ts`, `src/types/database.ts`, `src/components/shell/{nav.ts,app-frame.tsx}`, `src/app/(app)/layout.tsx`, `tests/db/security.test.ts`, `tests/unit/{app-logic,schemas}.test.ts`, `docs/{DATABASE,DECISIONS,IMPLEMENTATION_PLAN,PROGRESS}.md`.

## Componentes y módulos afectados
Nuevos: Clientes y Servicios. Afectados de la Fase 1: shell (menú y móvil), esquemas, consultas, pruebas de superficie.

## Tablas y relaciones de base de datos
- `clients` (por organización) ← `business_clients` → `businesses`.
- `agency_clients`: agencia → cliente final (ambos en `clients`).
- `services` → `businesses`.
- Triggers: `check_link`, `check_type`, `seed_services` (sobre `businesses`), `audit`, `touch`.

**Impacto sobre la Fase 1:** dar de alta un negocio ahora también escribe en `services`.

## APIs y servicios
RPC nuevas: `list_clients`, `get_client`, `save_client`, `set_agency_link`, `list_services`, `save_service`.

## Dependencias con otros módulos
Permisos y auditoría (Fase 1). La Fase 3 dependerá de `clients`, `agency_clients` y `services` (snapshot de precios).

## Decisiones técnicas
D-005, D-037, D-038, D-039.

## Problemas encontrados y soluciones
1. El país se convertía a `char(2)` antes de validarse. Se valida primero.
2. Quien editaba servicios sin ver precios podía borrarlos. El formulario no los envía y la base lo rechaza (migración 5).
3. Filtros móviles desparejos y una etiqueta cortada. Corregido.

## Pruebas realizadas y resultados (2026-12-25)
- `lint`, `typecheck`, `build` (20 rutas) y `check:bundle` correctos.
- `npm test`: 112 de 112.
- Asesor de Supabase: solo avisos ya aceptados (D-033).
- Punta a punta en staging: duplicados, agencias, 33 clientes paginados, filtros, 404, precios USD y HNL, invitación con cuenta nueva, vista de Team Member, móvil 390 px, sin errores de consola. Los datos de QA se borraron.

## Funcionalidades pendientes
- Bloquear que se quite un cliente de un negocio que ya le facturó (Fase 3).
- Enlace «ver en la lista» para clientes finales de una agencia.

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| Agencia y cliente final sin perfiles duplicados | ✅ |
| Cliente compartido por dos negocios sin duplicarse | ✅ |
| Filtros funcionando | ✅ |
| Team Member sin acceso a precios | ✅ |
| Aislamiento por negocio | ✅ |
| Revisión manual a 1440 y 360 px, temas oscuro y claro (`QA_PLAN.md` §4.3) | ❌ No consta completa (móvil probado a 390 px) |
| Aprobación del Owner | ❌ Pendiente |
