# Fase 07 · Analytics

**Estado:** Completed · **Fecha:** 2026-12-26

## Objetivo
Métricas y reportes por período de servicio, facturación emitida y flujo de caja, sin mezclarlos.

## Funcionalidades implementadas
- **Resumen** con datos reales: ingresos, gastos, resultado y margen de la base elegida, con su comparación; las otras bases, lo pendiente de cobro y de pago, siempre con su nombre; evolución mensual, desglose de gastos y movimientos de caja.
- **Analítica › Rendimiento:** resultados por negocio, cliente o agencia, categoría y servicio. Filtro por cliente al pulsar su nombre.
- **Analítica › Cuentas por cobrar y pagar:** saldos a una fecha, vencido, antigüedad (0–30, 31–60, 61–90, más de 90 días) y días promedio de cobro.
- **Analítica › Detalle:** las operaciones que forman cada cifra, con su importe original, su tasa y la fecha de la tasa.
- Filtros de base, período, moneda y negocio en la URL; pasan al detalle y a las exportaciones.
- CSV del resumen y del detalle; PDF con la impresión del navegador.
- Avisos de operaciones sin tasa y de facturas sin período de servicio.

## Archivos creados
- `supabase/migrations/20261226000011_analytics.sql`
- `src/app/(app)/analytics/{layout,page}.tsx`, `analytics/{receivables,detail}/page.tsx`, `analytics/export/route.ts`
- `src/components/charts/{trend-chart,expense-donut}.tsx`, `src/components/analytics/{report-parts,tabs,print-button}.tsx`
- `src/lib/{chart,csv}.ts`, `src/server/report-params.ts`
- `tests/db/analytics.test.ts`, `tests/unit/analytics.test.ts`

## Archivos modificados
`overview/page.tsx`, `analytics/currencies/page.tsx`, `dashboard/{kpi-card,empty-charts}`, `analytics/report-filters`, `nav.ts`, `(app)/layout.tsx`, `globals.css`, `lib/analytics.ts`, `queries.ts`, `types.ts`, `types/database.ts`, `security.test.ts`.

## Componentes y módulos afectados
- **Fases 3 y 6 (corrección):** en móvil, el detalle de factura y Monedas ensanchaban la página. La comprobación anterior comparaba con `innerWidth`, que crece con el contenido, y no lo detectó. Ahora se compara con el ancho del dispositivo en las 27 pantallas.
- **Toda la app (corrección):** los desplegables no mostraban su flecha.
- `getSetupSteps` pasó de la página a `queries.ts` (H-2).

## Tablas y relaciones de base de datos
Ninguna nueva: solo lectura de facturas, cobros, gastos y tasas.

## APIs y servicios
- `get_analytics(p)`: secciones a pedido. Exige `analytics.read`.
- `get_report_rows(p)`: detalle paginado; con `export` exige `analytics.export`.
- `GET /analytics/export`: CSV.

## Dependencias con otros módulos
Fases 3 a 6. Todo sale de `private.money_ops` y `private.open_items`.

## Decisiones técnicas
D-027, D-036, D-058, D-059, D-060.

## Problemas encontrados y soluciones
- Con «Todo el historial», la evolución omitía períodos de servicio futuros que la tarjeta sí sumaba: ahora termina en el último mes con operaciones.
- Al imprimir se cortaba la última columna de importes: las tablas se ajustan al papel.

## Pruebas realizadas y resultados
- 263/263 (13 nuevas de base y 6 unitarias). Tipos y lint limpios. Funciones de staging idénticas a las migraciones (hash, 126).
- E2E en staging con datos de QA de once meses: en las tres bases, tarjeta = detalle = CSV = suma de filas; teclado y puntero en el gráfico; tabla equivalente; filtro por cliente; equipo sin cifras (RPC y CSV en 403); 390 px sin desborde; sin errores de consola. Revisadas capturas en oscuro, claro y móvil, y el PDF.

## Funcionalidades pendientes
- En la antigüedad, un documento sin tasa cuenta en su tramo pero suma cero; lo explica el aviso superior.
- El estado de las facturas se filtra en Facturas, no en Analítica.
- Vistas de reporte guardadas: no están en los criterios; los filtros ya se comparten por URL.

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| A05 | ✅ `analytics.test.ts` |
| A13 | ✅ `analytics.test.ts` y E2E |
| X16 | ✅ `analytics.test.ts` y E2E en las tres bases |
| X17 | ✅ `tests/unit/analytics.test.ts` y E2E |
| Los gráficos solo usan agregados SQL | ✅ D-058 |

Los códigos (A.., X..) están definidos en [`../../QA_PLAN.md`](../../QA_PLAN.md) §2 y §3.
