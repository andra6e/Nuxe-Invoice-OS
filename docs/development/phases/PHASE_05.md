# Fase 05 · Gastos

**Estado:** Completed · **Fecha:** 2026-12-26

> Código, base de datos en staging y pruebas listos: todos los criterios técnicos verificados (base de datos y navegador). Queda **In Progress** solo por la revisión y aprobación del Owner.

## Objetivo
Registrar gastos, sus pagos (desembolsos) y proveedores, separando lo devengado de lo pagado.

## Funcionalidades implementadas
- **Nuevo gasto:** descripción, categoría, tipo de costo (directo o general, copiado de la categoría y editable), proveedor (con alta rápida sin salir del formulario), cliente (gasto directo), moneda, importe, fecha, vencimiento, notas y comprobante.
- **«Ya está pagado»:** registra el gasto y su pago en una sola operación; el importe vacío significa «todo».
- **Pagos del gasto:** registrar pagos parciales o totales en la moneda del gasto (D-030); nunca por encima del importe (X13: «Solo quedan … por pagar»).
- **Estados derivados:** Por revisar, Pendiente, Parcial, Pagado, Anulado.
- **Correcciones con motivo:** anular un pago del gasto; anular el gasto solo cuando ya no tiene pagos (D-046). Editar respeta lo pagado: la moneda se bloquea y el importe no baja de lo pagado; el comprobante existente se conserva.
- **Proveedores:** lista con búsqueda, alta y edición (RTN, teléfono, correo validado, notas, activo), uno por negocio.
- **Recurrencias:** semanal, mensual, trimestral o anual, con fin opcional; pausar o reanudar. «Generar» crea los gastos vencidos hasta hoy como «Por revisar», sin duplicar y **sin pagos**; «Confirmar» los pasa a Pendiente (D-047).
- **Lista de gastos:** por moneda, «Devengado» (por fecha del gasto), «Pendiente de pago» y «Pagado en el período» (caja, por fecha del pago); aviso de recurrencias por generar; filtros por estado, tipo, categoría (con un negocio elegido), fechas y búsqueda; paginación.
- **Ajustes del negocio:** categorías de gasto (alta, nombre, tipo, activar o desactivar; «Comisiones de cobro» es del sistema y no se desactiva).
- **Comisiones de cobro (D-031):** gasto vinculado al cobro, visible en el cobro y en Gastos.
- Menú: «Gastos» en el menú lateral; comandos «Nuevo gasto» y «Proveedores».

## Archivos creados
- `supabase/migrations/20261226000008_expenses.sql`
- `src/server/actions/expenses.ts`
- `src/app/(app)/expenses/` (`page.tsx`, `new/`, `[id]/page.tsx`, `[id]/edit/`, `vendors/`, `recurring/`)
- `src/components/expenses/` (`expense-form`, `expense-actions`, `expense-status`, `vendors-manager`, `recurring-manager`, `generate-button`)
- `tests/db/expenses.test.ts`

## Archivos modificados
`src/server/{queries,types}.ts`, `src/lib/schemas.ts`, `src/types/database.ts` (regenerado, D-049), `src/components/businesses/finance-settings.tsx` (categorías), `src/app/(app)/businesses/[slug]/settings/page.tsx`, `src/components/shell/{nav,command-palette}`, `src/app/(app)/layout.tsx`, `src/app/(app)/payments/[id]/page.tsx` (panel de comisiones), `tests/db/security.test.ts`, `tests/unit/{app-logic,payments-expenses}.test.ts`.

## Componentes y módulos afectados
- **Fase 1:** alta de negocio (siembra categorías), ajustes del negocio, navegación.
- **Fase 2:** no se puede desvincular de un negocio a un cliente con gastos (`guard_expenses`).
- **Fase 4:** las comisiones de un cobro son gastos (`related_payment_id`); los métodos de cobro sirven también para pagar gastos.

## Tablas y relaciones de base de datos
`expense_categories`, `vendors`, `recurring_expenses`, `expenses`, `expense_disbursements`. RLS de solo lectura; se escribe por funciones.
- `expenses` → `businesses`, `expense_categories`, `vendors` y `recurring_expenses` (mismo negocio), `clients` (misma organización), `payments` (comisión).
- `expense_disbursements` → `expenses` y `payment_methods` (mismo negocio).
- Índice único `(recurrence_id, expense_date)`: una recurrencia no genera dos gastos para la misma fecha.
- Triggers: `audit`, `guard`, `check_totals` diferido (X13).
- Detalle en [`../../DATABASE.md`](../../DATABASE.md) §5.

## APIs y servicios
- RPC: `record_expense`, `update_expense`, `confirm_expense`, `void_expense`, `record_expense_disbursement`, `void_disbursement`, `save_vendor`, `save_expense_category`, `save_recurring_expense`, `generate_recurring_expenses`, `list_expenses`, `get_expense`, `get_expense_options`, `list_recurring_expenses`.
- Comprobantes por las rutas de la Fase 4 (`kind` = `expense` o `disbursement`).
- Server Actions: `recordExpense`, `updateExpense`, `confirmExpense`, `voidExpense`, `recordDisbursement`, `voidDisbursement`, `saveVendor`, `saveExpenseCategory`, `saveRecurringExpense`, `generateRecurringExpenses`.

## Dependencias
Negocios, permisos y auditoría (Fase 1); clientes (Fase 2) para el gasto directo; métodos de cobro y comprobantes (Fase 4). Sin paquetes nuevos.

## Decisiones técnicas
D-030, D-031, D-045, D-046, D-047, D-049.

## Problemas encontrados y soluciones
| Problema | Solución |
|---|---|
| `optionalEmail` declarado dos veces en `schemas.ts` | Se reutiliza el existente con un límite de 200 caracteres |
| La etiqueta del período mostraba «—» sin fechas | «Desde el inicio» y «hoy» |
| Una recurrencia y su último gasto se referencian mutuamente (afecta a la limpieza de datos de prueba) | Documentado; el borrado de QA anula `last_generated_id` antes |
| Cabecera de «Gastos recurrentes» aplastada en móvil | Mismo arreglo de `PanelHeader` que en la Fase 4 |

## Pruebas realizadas y resultados
| Prueba | Resultado |
|---|---|
| `npm test` | 202/202 en total; 18 de base de datos de gastos |
| `npm run lint`, `typecheck`, `build`, `check:bundle`, `prettier --check` | Sin errores; sin secretos en el bundle |
| Migración en staging | Aplicada; huella idéntica a la local |
| E2E en navegador real contra staging | Gasto ya pagado con proveedor creado al vuelo y comprobante (abre como PDF); gasto 200 → pago 80 (Parcial) → intento de 150 rechazado («Solo quedan 120.00 USD») → pago 120 (Pagado); anular los dos pagos y luego el gasto; editar conservando el comprobante con la moneda bloqueada; proveedor con correo inválido rechazado, alta y edición; recurrencia mensual desde el 26-11: «Generar» crea 2 gastos (nov y dic), un segundo «Generar» no duplica, confirmados sin pagos |
| Cifras de la lista tras el E2E | Devengado 138.50 = 120 + 3.50 (comisión) + 15 (recurrente confirmado); el anulado y el «Por revisar» no cuentan. Pagado en el período 123.50 = 120 + 3.50. Pendiente 15 |
| Finance Manager | Solo su negocio; sin «Anular» en gastos |
| Móvil 390 px | Sin desbordes en Gastos, Nuevo gasto, Recurrentes, Proveedores y detalle |
| Consola del navegador | Sin errores |

## Graphify
Actualizado junto con la Fase 4 (ver `DEVELOPMENT_LOG.md`).

## Funcionalidades pendientes
- Revisión y aprobación del Owner.
- Pagar un gasto en otra moneda (Fase 6, D-030).
- Generación automática programada de recurrencias (fuera del plan gratuito; hoy es manual, D-047).
- Gastos en reportes y márgenes (Fase 7).

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| X13 desembolsos por encima del gasto | ✅ Base (función y trigger) y navegador |
| Devengado frente a pagado conciliado con su detalle | ✅ Base y cifras del navegador |
| Estados derivados correctos | ✅ Base y navegador (Por revisar, Pendiente, Parcial, Pagado, Anulado) |
| La recurrencia nunca crea desembolsos | ✅ Base y navegador |

Los códigos (A.., X..) están definidos en [`../../QA_PLAN.md`](../../QA_PLAN.md) §2 y §3.

## Revisión del 2026-12-26
La lista no tenía filtro por proveedor en pantalla, aunque la base ya lo admitía: añadido, con prueba de lista, devengado y caja, y comprobado en el navegador.
