# Fase 03 · Facturación

**Estado:** In Progress · **Fecha:** 2026-12-25 · **Actualizada:** 2026-12-26

> Migración aplicada en staging y flujo completo verificado en el navegador (2026-12-26). Falta el PDF/PNG en Vercel con `@sparticuz/chromium` (no hay despliegue todavía) y la aprobación del Owner.

## Objetivo
Crear, emitir, anular y compartir facturas con numeración segura y documentos fieles.

## Funcionalidades implementadas
- Borradores: crear, editar, eliminar (con auditoría). Aviso si otro cambió el borrador (`version`).
- Emisión con número correlativo por negocio, idempotente, con documento congelado (snapshot).
- Anulación con motivo; conserva número e historial y apaga los enlaces.
- Líneas con servicio del catálogo, cliente final (agencias), descuento por línea, enlace de entrega y nota.
- Descuento general, impuestos configurables por negocio (ninguno por defecto), período de servicio.
- Editor con vista previa en vivo, lista con filtros y resumen por moneda, detalle.
- Plantilla única para vista web, vista previa, enlace público, PDF y PNG (D-014).
- Enlace público `/f/[token]` con caducidad, revocación, contador de visitas y límite de intentos.
- Entregables sin importes para el Team Member.
- Ficha del cliente con sus facturas (y el trabajo facturado a través de agencias).
- Ajustes del negocio: impuestos y numeración (esta última solo Owner).

## Archivos creados
- `supabase/migrations/20261226000006_invoices.sql`
- `src/lib/invoice-calc.ts`, `src/lib/invoice-document.ts`
- `src/server/render-document.ts`, `src/server/invoice-files.ts`, `src/server/public-invoice.ts`, `src/server/actions/invoices.ts`
- `src/app/(app)/invoices/` (`page.tsx`, `new/`, `[id]/page.tsx`, `[id]/edit/`, `[id]/document/route.ts`)
- `src/app/(app)/deliverables/page.tsx`, `src/app/f/[token]/page.tsx`, `src/app/f/[token]/document/route.ts`
- `src/components/invoices/` (`invoice-editor`, `invoice-frame`, `invoice-actions`, `invoice-filters`, `invoice-status`)
- `src/components/businesses/billing-settings.tsx`, `src/components/clients/client-invoices.tsx`
- `public/fonts/geist-latin.woff2` y su licencia
- `tests/db/invoices.test.ts`, `tests/unit/invoice.test.ts`

## Archivos modificados
`package.json`, `next.config.ts`, `src/proxy.ts`, `src/lib/supabase/proxy.ts`, `src/lib/schemas.ts`, `src/server/{queries,types}.ts`, `src/types/database.ts` (entradas añadidas a mano), `src/components/shell/{nav,app-frame,command-palette}`, `src/app/(app)/layout.tsx`, `src/app/(app)/clients/[id]/page.tsx`, `src/app/(app)/businesses/[slug]/settings/page.tsx`, `tests/db/security.test.ts`, `tests/unit/app-logic.test.ts`.

## Componentes y módulos afectados
- **Corrección en la Fase 11:** el editor se colgaba en pantallas de menos de 1280 px con notas o condiciones de pago, porque repartía en páginas una vista previa oculta.
- **Impacto de la Fase 4:** `void_invoice` exige revertir antes los cobros aplicados; el detalle muestra «Cobros aplicados» y «Registrar cobro»; la cabecera baja las acciones de línea en móvil.
- **Fase 1:** navegación (dos destinos nuevos; «Negocios» sale de la barra móvil), proxy (`/f/` público), cabeceras de seguridad, ajustes del negocio.
- **Fase 2:** la ficha del cliente muestra facturas en lugar del aviso «Sin movimientos»; no se puede desvincular de un negocio a un cliente con facturas.

## Tablas y relaciones de base de datos
`tax_rates`, `invoices`, `invoice_items`, `invoice_taxes`, `invoice_sequences`, `invoice_snapshots`, `document_versions`, `public_invoice_links`. Todas con RLS de solo lectura; se escribe por funciones.
- `invoices` → `businesses`, `clients`; `current_snapshot_id` → `invoice_snapshots`.
- `invoice_items` → `invoices`, `clients` (cliente final), `services`.
- `invoice_taxes` → `invoices`, `tax_rates`. `document_versions` → `invoice_snapshots`.
- Bucket privado `documents` (PDF/PNG).

## APIs y servicios
- RPC: `get_invoice`, `list_invoices`, `list_deliverables`, `get_invoice_options`, `save_invoice_draft`, `delete_invoice_draft`, `issue_invoice`, `void_invoice`, `save_tax_rate`, `set_invoice_sequence`, `create_public_link`, `revoke_public_link`, `public_invoice_by_token` (solo `service_role`).
- Rutas: `GET /invoices/[id]/document?format=pdf|png`, `GET /f/[token]/document`.

## Dependencias
- Clientes, agencias y servicios (Fase 2); permisos, auditoría, idempotencia y negocios (Fase 1).
- Nuevas: `puppeteer-core`, `@sparticuz/chromium`. El enlace público y los archivos necesitan `SUPABASE_SECRET_KEY` en el servidor.

## Decisiones técnicas
D-006, D-010, D-011, D-014, D-018, D-023, D-027, D-041, D-042, D-043.

## Problemas encontrados y soluciones
| Problema | Solución |
|---|---|
| `get_invoice` marcaba como activos los enlaces de una anulada | Exige estado «emitida» |
| El PDF partía en dos páginas una factura corta y las siguientes salían sin margen ni marca de agua | Reglas de impresión y espaciado; una factura normal cabe en 1 página |
| La barra móvil llegó a seis destinos (lo detectó la prueba) | `mobileItems()`: Entregables solo entra para quien no ve Facturas |
| La confirmación para aplicar la migración caducó (10 min) | Aplicada después con el permiso del Owner |
| Error «Could not find the function public.list_invoices in the schema cache» en staging | Era la migración sin aplicar: aplicada y verificada con la huella de esquema |

## Pruebas realizadas y resultados
| Prueba | Resultado |
|---|---|
| `npm test` (PGlite + unitarias) | 146/146 |
| `npm run typecheck`, `lint`, `build`, `check:bundle` | Sin errores; sin secretos en el bundle |
| PDF/PNG en local (Chrome instalado) | 1 página la de ejemplo; 45 líneas en 4 páginas con encabezado repetido |
| Editor en 1440 y 390 px (datos de ejemplo, sin base) | Sin desbordes; totales y vista previa correctos |
| `/f/<token>` contra staging sin migrar | Mensaje «No se puede abrir ahora»; `no-referrer` y `noindex` presentes |

| Migración en staging (2026-12-26) | Aplicada; huella de esquema idéntica a la local |
| E2E en navegador real contra staging (2026-12-26) | Crear → emitir (número correlativo) → descargar PDF y PNG desde la app (200, `application/pdf` e `image/png`) → compartir → `/f/<token>` sin sesión (200, `noindex`) → anular → el enlace responde 404 |
| A08 en el navegador | Factura a una agencia con dos líneas de clientes finales distintos: vista previa y documento emitido muestran los dos, total correcto, PDF y PNG generados |
| X05 con concurrencia real | Dos `issue_invoice` simultáneos sobre el mismo borrador: uno emite, el otro recibe «Esta factura ya no es un borrador» |

**No verificado:** PDF/PNG en Vercel con `@sparticuz/chromium`; comparación visual del PDF descargado desde staging frente a la vista web (la plantilla es la misma; la comparación se hizo en local).

## Graphify
`graphify update .` aplicado (análisis local) y 12 enlaces app→RPC verificados contra el código. `openPublicInvoice` no tiene nodo de función (va envuelta en `cache()`): su enlace está solo en `ARCHITECTURE_MAP.md`. La extracción semántica de los documentos (`/graphify . --update`) queda para el cierre de la fase.

## Funcionalidades pendientes
- PDF/PNG en el primer despliegue en Vercel y comparación visual contra la vista web.
- Aprobación del Owner.
- Antes de emitir de verdad: fijar el próximo número de Nuxe para continuar la numeración de la v1 (Fase 10).

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| A01 saldo y «Pendiente» | ✅ Base (PGlite) |
| A08 agencia con varios clientes finales | ✅ Base y navegador |
| A15 anular conserva historial | ✅ Base |
| A16 snapshot frente a cambios de precio | ✅ Base |
| X04 el equipo no ve importes | ✅ Base (RPC y tablas) |
| X05 emisión simultánea | ✅ Base y concurrencia real en staging |
| X06 sin huecos ni reutilización | ✅ Base |
| X07 emitida inmutable | ✅ Base |
| X08 total falso ignorado | ✅ Base |
| X09 enlace caducado, revocado o anulado | ✅ Base; en staging el enlace de una anulada responde 404 |
| PDF y PNG coinciden con la vista web | 🟡 Misma plantilla; descargas desde la app comprobadas; falta comparar en Vercel |
| Drive en pestaña nueva con `rel="noopener noreferrer"` | ✅ Plantilla (prueba) y Entregables |

Los códigos (A.., X..) están definidos en [`../../QA_PLAN.md`](../../QA_PLAN.md) §2 y §3.

## Ampliación: rediseño del documento (2026-12-26)
**Qué cambió:** PDF A4 negro según el DOCX, paginación automática, vista previa con todas las páginas y navegación, botón Imprimir, pagado y saldo en el documento, contrato, períodos por línea y condiciones por cliente. Decisiones D-050 a D-053.

**Archivos:** `src/lib/invoice-document.ts` (plantilla), `src/lib/paginate-document.ts` (nuevo), `src/components/invoices/invoice-frame.tsx`, `src/server/render-document.ts`, `src/server/invoice-files.ts`, `src/components/clients/client-billing.tsx` (nuevo), editor, `scripts/function-hashes.mjs` (nuevo: compara las funciones de staging con las migraciones).

**Base (migración 9):** `invoices.contract_number`, `invoice_items.service_period_start/end`, `business_clients.payment_terms/contract_number`, `document_versions.render_key`; RPC `get_client_billing` y `save_client_billing`.

**Problemas resueltos:** el PNG medía de más (se recorta al alto de las páginas); al abrir una factura directamente el iframe cargaba antes que React y quedaba sin paginar; los subtotales de más de nueve cifras salían en cero.

| Prueba | Resultado |
|---|---|
| Barrido de 1 a 60 líneas en Chrome real (`tests/render`) | Ninguna línea perdida, repetida, partida o desbordada; totales siempre con alguna línea |
| Líneas más altas que la hoja, condiciones de 550 palabras, palabra de 4000 letras | Texto completo, sin páginas vacías |
| PDF frente a vista previa | Mismo número de páginas, A4 |
| E2E en staging: editor de 17 líneas → guardar → emitir → PDF → cobro parcial → enlace público en 390 px | Vista previa y borrador guardado idénticos; el PDF nuevo muestra pagado 1,000.00 y saldo 3,267.00; el archivo anterior se conserva; no aparecen medios de pago del otro negocio |

**Pendiente:** generar el PDF en Vercel (necesita un despliegue autorizado).
