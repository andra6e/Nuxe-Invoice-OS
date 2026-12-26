# Fase 04 · Pagos

**Estado:** In Progress · **Fecha:** 2026-12-26

> Código, base de datos en staging y pruebas listos: todos los criterios técnicos verificados (base de datos y navegador). Queda **In Progress** solo por la revisión y aprobación del Owner, igual que las Fases 1 a 3.

## Objetivo
Registrar cobros, repartirlos entre facturas y conciliar saldos.

## Funcionalidades implementadas
- **Registrar un cobro** desde Pagos o desde la factura («Registrar cobro» abre el formulario con negocio, cliente y factura ya elegidos). Datos: cliente, moneda, importe, fecha (no futura), método, referencia, notas y comprobante.
- **Reparto en el mismo formulario:** las facturas emitidas con saldo del cliente, con casilla e importe por factura, botón «Repartir de la más antigua a la más nueva» y resumen de lo aplicado y del saldo a favor.
- **Otra moneda:** por factura se elige una tasa registrada o «Escribir otra tasa…» (con `fx.override`); la vista previa muestra lo que se aplicará en la moneda de la factura y avisa si pasa del saldo.
- **Saldo a favor:** lo no asignado queda en el cobro; se aplica después con «Aplicar saldo» o desde **Pagos › Conciliación**, que lista los cobros con saldo y las facturas abiertas de ese cliente.
- **Correcciones con motivo:** revertir una asignación (queda en el historial), anular un cobro (revierte todas sus asignaciones). Una factura con cobros aplicados no se anula hasta revertirlos.
- **Comisiones (D-031):** «Registrar comisión» en el cobro crea un gasto de la categoría del sistema «Comisiones de cobro», en la moneda del cobro y, si se marca, ya pagado.
- **Comprobantes:** subida a un bucket privado y apertura con URL firmada de 60 s (D-045).
- **Lista de pagos:** resumen por moneda (cobrado y saldo a favor sin asignar), búsqueda, filtros por estado y por fecha del cobro, paginación.
- **Detalle del cobro:** asignaciones con su tasa, comisiones, resumen y acciones según permisos.
- **Factura:** panel «Cobros aplicados» con fecha de cobro, importe y botón de revertir.
- **Ajustes del negocio:** métodos de cobro y pago (alta, nombre, tipo, activar o desactivar). Cada negocio nuevo trae Transferencia bancaria, Efectivo, PayPal y Binance.
- Menú: «Pagos» en el menú lateral y en la barra móvil (D-048); comando «Registrar cobro» en la paleta.

## Archivos creados
- `supabase/migrations/20261226000007_payments.sql`
- `src/server/actions/payments.ts`, `src/lib/payment-calc.ts`, `src/lib/receipts.ts`
- `src/app/(app)/payments/` (`page.tsx`, `new/page.tsx`, `[id]/page.tsx`, `reconcile/page.tsx`)
- `src/app/receipts/route.ts`, `src/app/receipts/[kind]/[id]/route.ts`
- `src/components/payments/` (`payment-form`, `allocation-editor`, `payment-actions`, `payment-status`)
- `src/components/businesses/finance-settings.tsx` (métodos de cobro; categorías de gasto en la Fase 5)
- `src/components/forms/` (`use-run.ts`, `receipt-input.tsx`, `url-filters.tsx`), `src/components/ui/metric.tsx`
- `tests/db/payments.test.ts`, `tests/unit/payments-expenses.test.ts`

## Archivos modificados
`src/server/{queries,types}.ts`, `src/lib/schemas.ts`, `src/types/database.ts` (regenerado, D-049), `src/components/shell/{nav,command-palette}`, `src/app/(app)/layout.tsx`, `src/app/(app)/invoices/{page.tsx,[id]/page.tsx}`, `src/components/invoices/invoice-actions.tsx` (usa `use-run`), `src/app/(app)/businesses/[slug]/settings/page.tsx`, `src/components/ui/panel.tsx`, `tests/db/security.test.ts`, `tests/unit/app-logic.test.ts`.

## Componentes y módulos afectados
- **Fase 1:** navegación (Pagos entra en la barra móvil y Servicios sale, D-048), ajustes del negocio (métodos de cobro), trigger de alta de negocio (siembra métodos).
- **Fase 3:** la factura muestra «Cobros aplicados» y el botón «Registrar cobro»; `void_invoice` exige que no queden asignaciones activas; `private.invoice_applied` deja de devolver 0, así que «Parcial», «Pagada» y «Vencida · Parcial» ya salen de cobros reales. La lista de facturas usa el componente compartido `Metric`.
- **Compartido:** `PanelHeader` y las cabeceras de los detalles (factura, cobro, gasto) bajan las acciones de línea en pantallas estrechas en lugar de aplastar el título (encontrado en la prueba móvil).

## Tablas y relaciones de base de datos
`payment_methods`, `payments`, `payment_allocations`; bucket privado `receipts`. RLS de solo lectura; se escribe por funciones.
- `payments` → `businesses`, `clients` (FK compuesta por organización), `payment_methods` (mismo negocio).
- `payment_allocations` → `payments` e `invoices` con FK compuestas `(business_id, …)`: no se puede cruzar de negocio (X10); → `exchange_rates` cuando las monedas difieren.
- Triggers: `audit`, `guard` (sin borrar ni editar fuera de las funciones) y `check_totals` diferido (lo asignado no supera el cobro ni la factura).
- Detalle en [`../../DATABASE.md`](../../DATABASE.md) §5.

## APIs y servicios
- RPC: `record_payment`, `allocate_payment`, `reverse_allocation`, `void_payment`, `save_payment_method`, `get_payment_options`, `list_open_invoices`, `list_payments`, `get_payment`, `get_invoice_balance`. Cambia `void_invoice` (bloqueo con asignaciones) y `get_invoice` (asignaciones y permisos de cobro).
- Rutas: `POST /receipts`, `GET /receipts/[kind]/[id]`.
- Server Actions: `recordPayment`, `allocatePayment`, `reverseAllocation`, `voidPayment`, `recordPaymentFee`, `loadOpenInvoices`, `savePaymentMethod`.

## Dependencias
Facturas (Fase 3); tasas de cambio y permisos (Fase 1); clientes (Fase 2); `record_expense` (Fase 5) para las comisiones. Sin paquetes nuevos.

## Decisiones técnicas
D-009, D-017, D-021, D-031 (adoptada), D-044, D-045, D-048, D-049.

## Problemas encontrados y soluciones
| Problema | Solución |
|---|---|
| Las Server Actions aceptan 1 MB y un comprobante puede pesar más | Ruta `POST /receipts` con límite de 4 MB y tipo por contenido (D-045) |
| Al marcar una segunda factura se proponía todo el importe del cobro | Propone lo que queda del cobro tras las demás filas marcadas |
| Error de tipos en `payments.test.ts` (auditoría) | Consulta tipada con genérico |
| En móvil, la cabecera del cobro y la de «Gastos recurrentes» aplastaban el título contra los botones | `basis` mínima en el bloque del título: las acciones bajan de línea (también en factura y gasto) |
| `database.ts` tenía entradas añadidas a mano | Regenerado entero con el generador oficial (D-049) |

## Pruebas realizadas y resultados
| Prueba | Resultado |
|---|---|
| `npm test` (PGlite + unitarias) | 202/202 en total; 24 de base de datos de cobros y 13 unitarias de cobros y gastos |
| `npm run lint`, `typecheck`, `build`, `check:bundle`, `prettier --check` | Sin errores; sin secretos en el bundle |
| Migración en staging | Aplicada; huella de esquema idéntica a la local; asesor de seguridad solo con los avisos aceptados (D-033) |
| E2E en navegador real contra staging (organización de QA aislada) | Cobro desde la factura con reparto en dos facturas y comprobante; revertir y volver a aplicar; comisión; USD → factura HNL con tasa registrada (100 USD → L 2,645.00) y con tasa manual (10 USD a 26.5 → L 265.00); anular cobro (revierte); lista, filtros y Conciliación; métodos de cobro; tres abonos hasta Pagada; «Vencida · Parcial» tras revertir; doble clic = un solo cobro |
| Finance Manager en el navegador | Solo ve su negocio; sin «Anular»; `void_payment` por RPC → 403 |
| Móvil 390 px | Sin desbordes en Pagos, Nuevo cobro, Conciliación y detalle; barra: Resumen, Facturas, Pagos, Clientes, Ajustes |
| Consola del navegador | Sin errores |

Los datos de QA (organizaciones, usuarios, comprobantes y documentos) se borraron de staging al terminar; la organización real no se tocó (mismas filas antes y después).

## Graphify
`graphify update .` sin proveedores externos y aristas `shares_data_with` verificadas para cada par app → RPC nuevo. Ver el registro en `DEVELOPMENT_LOG.md`.

## Funcionalidades pendientes
- Revisión y aprobación del Owner.
- Limpieza periódica de comprobantes huérfanos (Fase 9, D-045).
- Cobros en otra moneda en los reportes consolidados (Fases 6 y 7).

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| A02 tres abonos suman el total | ✅ Base y navegador |
| A03 abono parcial | ✅ Base y navegador |
| A04 vencida y parcial | ✅ Base y navegador |
| A06 un cobro cubre dos facturas | ✅ Base y navegador |
| A07 asignar de más se rechaza entero | ✅ Base; el editor avisa antes de enviar |
| A14 doble clic | ✅ Base (secuencial y simultáneo) y navegador |
| X10 negocio A → factura del B | ✅ Base (FK compuesta y función) |
| X11 otra moneda sin tasa | ✅ Base; el formulario exige elegir tasa |
| X12 anular revierte y restaura saldos | ✅ Base y navegador |
| Saldo = total − asignaciones activas (prueba de propiedad) | ✅ Base (secuencias aleatorias) y unitaria del reparto |

Los códigos (A.., X..) están definidos en [`../../QA_PLAN.md`](../../QA_PLAN.md) §2 y §3.
