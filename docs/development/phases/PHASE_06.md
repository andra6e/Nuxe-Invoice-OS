# Fase 06 · Monedas

**Estado:** Completed · **Fecha:** 2026-12-26

## Objetivo
Convertir importes en USD, HNL, EUR y MXN con tasas históricas trazables, sin mezclar monedas ni alterar lo registrado.

## Funcionalidades implementadas
- Tasa aplicable a una fecha: directa, derivada del par inverso o cruzada por USD.
- Reporte **Consolidación por moneda** (`/analytics/currencies`): importes originales y convertidos por base (servicio, emisión, cobro, gasto, pago), operaciones sin tasa, tasas usadas con su antigüedad y diferencias de cambio.
- Pago de un gasto en una moneda distinta a la suya, con tasa registrada o escrita.
- El formulario de cobro propone la tasa vigente en la fecha del cobro (antes, siempre la última).
- Al registrar o corregir una tasa se muestra a cuántas operaciones de los reportes afecta.
- El peso mexicano se muestra como `MX$` para no confundirlo con el dólar.

## Archivos creados
- `supabase/migrations/20261226000010_currency.sql`
- `src/app/(app)/analytics/currencies/page.tsx`, `src/components/analytics/report-filters.tsx`, `src/components/forms/rate-field.tsx`
- `src/lib/{analytics,period,rates}.ts`
- `tests/db/currency.test.ts`, `tests/unit/period-rates.test.ts`

## Archivos modificados
`allocation-editor`, `payment-form`, `payment-actions` (usan `RateField`), `expense-actions`, `expense-form`, `expenses/[id]`, `rates-manager`, `settings/currencies`, `nav.ts`, `format.ts`, `schemas.ts`, `queries.ts`, `types.ts`, `actions/currencies.ts`, `types/database.ts`.

## Componentes y módulos afectados
- **Fase 4:** la resolución de la tasa de un reparto pasó a `private.explicit_rate`; mismas reglas y mensajes, pruebas de cobros sin cambios.
- **Fase 5:** `expense_disbursed` suma `amount_applied`. En los pagos ya registrados es igual a `amount`.

## Tablas y relaciones de base de datos
- `expense_disbursements`: `amount_applied`, `exchange_rate_id` → `exchange_rates`, `rate_used`.
- `exchange_rates`: índice único sobre `overrides_id` (cada tasa se corrige una vez).

## APIs y servicios
- Nuevas: `get_fx_report(p)` (`analytics.read`), `preview_rate_impact(p)` (`fx.override`).
- Cambian: `set_exchange_rate`, `get_payment_options`, `get_expense_options`, `get_expense`, `record_expense_disbursement`.
- Internas: `rate_on`, `rate_step`, `usable_rates`, `explicit_rate`, `rate_options`, `money_ops`, `report_scope`, `report_currency`.

## Dependencias con otros módulos
Facturas, cobros y gastos (Fases 3 a 5). `money_ops` es la base de la Fase 7.

## Decisiones técnicas
D-054 a D-057. D-030 queda sustituida.

## Problemas encontrados y soluciones
- El aviso de tasas mostraba «Todos los negocios» a quien solo tiene uno: ahora muestra su negocio.
- Al pagar en una moneda más gruesa que la del documento (HNL pagados en USD) pueden quedar centavos pendientes. Se salda con la tasa exacta escrita a mano (10 decimales).

## Pruebas realizadas y resultados
- 244/244 (13 nuevas de base y 6 unitarias). Tipos y lint limpios. Funciones de staging idénticas a las migraciones (hash).
- E2E en staging, organización de QA: gasto de 100 USD pagado con 2,650 HNL; aviso de una factura en MXN sin tasa; diferencia −18.87 USD en un cobro de 26,000 HNL; aviso de impacto; móvil 390 px sin desborde; equipo sin acceso (403); sin errores de consola.

## Funcionalidades pendientes
- Proveedor automático de tasas y su tarea diaria: lo elige el Owner (D-054). Mientras tanto, se registran a mano.
- Activar o desactivar monedas por organización: la tabla `currencies` es global; se cambia por migración.

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| A09 | ✅ `currency.test.ts` |
| A10 | ✅ Fecha y antigüedad de la tasa, aviso «no actualizada» (reporte, tasas y formularios). Sin proveedor automático que pueda caer |
| X14 | ✅ `currency.test.ts` y navegador |
| X15 | ✅ `currency.test.ts` |
| Las tasas históricas ya usadas no cambian | ✅ La asignación conserva la suya tras la corrección |

Los códigos (A.., X..) están definidos en [`../../QA_PLAN.md`](../../QA_PLAN.md) §2 y §3.
