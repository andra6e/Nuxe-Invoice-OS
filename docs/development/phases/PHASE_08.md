# Fase 08 · Portal

**Estado:** Completed · **Fecha:** 2026-12-26

## Objetivo
Portal de clientes con sus propios documentos.

## Funcionalidades implementadas
- **Acceso:** el propietario invita desde la ficha del cliente, ve quién entra, y quita o devuelve el acceso. Surte efecto en la siguiente petición.
- **Facturas:** saldo por negocio y moneda, sin sumar monedas; lista con estado, vencimiento y lo que falta; filtros por estado y, si la persona ve varios clientes, por cliente.
- **Factura:** el mismo documento del PDF, saldo, pagos aplicados, enlaces de entrega y descarga.
- **Historial de pagos** aplicados a sus facturas.
- **Cuenta:** nombre, tema y contraseña.
- Una cuenta de portal que abre una ruta interna vuelve al portal; una del equipo que abre el portal vuelve al Resumen.

## Archivos creados
- `supabase/migrations/20261226000012_portal.sql`
- `src/app/portal/**`, `src/components/portal/{portal-nav,filter-links}.tsx`, `src/components/clients/client-access.tsx`, `src/components/settings/invite-link.tsx` (extraído de `invite-dialog`)
- `src/server/portal.ts`, `src/lib/portal.ts`
- `tests/db/portal.test.ts`, `tests/unit/portal.test.ts`

## Archivos modificados
`session.ts`, `queries.ts`, `types.ts`, `actions/{members,invitations,auth}.ts`, `schemas.ts`, `format.ts`, `invoice-document.ts` (exporta `safeUrl`), `clients/[id]/page.tsx`, `invitacion/[token]`, `sin-acceso`, `user-menu`, `pagination`, `profile-forms`, `security.test.ts`.

## Componentes y módulos afectados
- **Invitaciones (Fase 1):** aceptan un cliente como destino. Las de cliente no aparecen en Equipo.
- **Tema (corrección, Fase 1):** se guardaba en el perfil pero no se aplicaba al entrar en otro dispositivo.
- **Fechas con hora (corrección):** el texto cambiaba entre el servidor y el navegador y React volvía a dibujar la página. Ahora es siempre «26 dic 2026, 2:05 p. m.».

## Tablas y relaciones de base de datos
`client_users` (cliente ↔ cuenta, con RLS y auditoría). `invitations.client_id`, con una restricción que separa invitaciones de equipo y de cliente.

## APIs y servicios
- `portal_list_invoices`, `portal_list_payments`, `portal_invoice`: solo lectura, sin tablas a la vista.
- `list_client_access`, `invite_client_user`, `set_client_access`: exigen `members.manage`.
- `me()` suma `portal`; `invitation_preview()` suma `client`.
- `GET /portal/invoices/[id]/document`: PDF.

## Dependencias con otros módulos
Clientes (Fase 2), facturas, documentos y `InvoiceFrame` (Fase 3), asignaciones de cobros (Fase 4).

## Decisiones técnicas
D-061.

## Problemas encontrados y soluciones
Los dos marcados como corrección arriba; los detectó la prueba en el navegador.

## Pruebas realizadas y resultados
- 284/284 (17 nuevas de base y 4 unitarias). Tipos y lint limpios. Funciones de staging idénticas a las migraciones (hash, 135).
- Base: con una cuenta de portal, todas las tablas salen vacías, 10 lecturas internas y 7 escrituras son rechazadas y las facturas no cambian.
- E2E en staging: invitar, aceptar, ver, descargar; factura ajena, borrador, inexistente y mal escrita dan 404 en página y PDF; 8 rutas internas devuelven al portal; quitar y devolver el acceso; 390 px sin desborde; sin errores de consola. Capturas revisadas en oscuro, claro y móvil.

## Funcionalidades pendientes
- La invitación se envía a mano: el sistema no manda correos (igual que en Equipo).
- Una persona que sea del equipo en una organización y cliente en otra entra al portal escribiendo `/portal`; no hay un enlace en el menú.
- El portal muestra el nombre y el color de cada negocio. Los negocios no tienen logotipo propio en el sistema.

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| A12 | ✅ `portal.test.ts` y E2E; el enlace público, en `invoices.test.ts` (Fase 3) |
| X18 | ✅ `portal.test.ts` y E2E |
| El portal no expone ningún campo interno | ✅ `portal.test.ts` y HTML revisado en E2E |

Los códigos (A.., X..) están definidos en [`../../QA_PLAN.md`](../../QA_PLAN.md) §2 y §3.
