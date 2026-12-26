# Fase 10 · Migración

**Estado:** Completed · **Fecha:** 2026-12-26

## Objetivo
Traer el historial de la v1 y de Notion sin modificarlos, sin duplicar y con una comparación que demuestre que cuadra.

## Funcionalidades implementadas
- **Ajustes › Importar:** clientes, facturas, líneas, cobros y gastos desde CSV. Reconoce el tipo de archivo y las columnas, permite corregirlas y ofrece plantillas.
- **Vista previa** idéntica a lo que entrará, con el motivo de cada fila que falla (D-067).
- **Origen frente a sistema:** total y saldo por factura, cliente, mes de servicio y gastos, con cada moneda por separado. Informe descargable en CSV.
- **Repetible:** solo añade lo nuevo. **Reversible:** deshace el lote entero y se puede volver a importar (D-069).
- **Cobros sin fecha y facturas sin vencimiento** se conservan así en toda la aplicación, con aviso en los reportes de caja (D-068).
- **Exportación de la v1** (`scripts/v1-export.sql`, solo lectura) y **conversor de líneas de Notion** (`scripts/notion-lines.mjs`) para recuperar el detalle y los enlaces de Drive.

## Archivos creados
- `supabase/migrations/20261226000015_import.sql`
- `src/lib/import.ts`, `src/server/actions/imports.ts`, `src/components/import/{import-wizard,import-report,import-actions}.tsx`, `src/app/(app)/settings/import/{page,[id]/page}.tsx`
- `scripts/v1-export.sql`, `scripts/notion-lines.mjs`
- `tests/db/import.test.ts`, `tests/unit/import.test.ts`

## Archivos modificados
`next.config.ts` (envíos de hasta 4 MB), `settings/layout.tsx`, `queries.ts`, `types.ts`, `lib/{format,audit,invoice-document}.ts`, `report-parts.tsx`, y las pantallas de facturas, cobros, conciliación y portal que muestran fechas.

## Componentes y módulos afectados
Facturas, pagos, gastos, portal, resumen y analítica admiten fechas ausentes y ocultan lo deshecho (16 funciones anteriores redefinidas). El detalle por cliente final sí existe en Notion: se corrigió `DIAGNOSIS.md` (privado).

## Tablas y relaciones de base de datos
`import_batches` y `import_rows` (→ `businesses`); `invoices`, `payments` y `expenses` → `import_batches`.

## APIs y servicios
`run_import`, `list_imports`, `get_import`, `revert_import`. Exigen `import.run`, que solo tiene el Owner.

## Dependencias con otros módulos
Fases 2 a 6.

## Decisiones técnicas
D-067, D-068, D-069; aplica D-001 y D-006.

## Problemas encontrados y soluciones
- Sin vencimiento, `overdue` devolvía nulo en vez de falso, y sin rango de fechas un cobro sin fecha entraba en caja. Corregido en origen y probado.
- La primera versión tardaba 30 s con 5000 filas. Se quitaron dos búsquedas repetidas y se midió en staging: unos 5 ms por fila, de ahí el máximo de 1000.

## Pruebas realizadas y resultados
- 350/350 pruebas (20 de base y 30 unitarias nuevas); tipos, lint y compilación limpios; axe sin infracciones en las dos pantallas. Funciones de staging idénticas a las migraciones (153).
- **Navegador, con datos sintéticos en staging:** vista previa sin guardar nada, importación, factura, cobro, PDF con el enlace de Drive idéntico, aviso en caja, auditoría, deshacer, volver a importar, acceso negado a Finanzas y móvil de 390 px.
- **Ensayo con los datos reales de la v1**, en una base local desechable:

| | Origen | Importado |
|---|---|---|
| Facturas emitidas | 101 | 101 |
| Cobrado | cuadra | cuadra |
| Saldo | cuadra | cuadra |
| Borradores | 10 | 10 |
| Gastos de empresa | 38 | 38 |

Sin diferencias en 15 clientes ni en 13 meses, después de asignar cliente a las 5 facturas que no lo tienen. Sin asignarlo, esas 5 y sus cobros quedan fuera y se señalan.

### Carga real (2026-12-26)
Autorizada por el Owner, que pidió ignorar 13 facturas: las 8 que difieren entre la v1 y Notion y las 5 sin cliente (D-073).

| | Origen (v1) | Excluido | Importado |
|---|---|---|---|
| Facturas emitidas | 101 | 9 | 92 |
| Cobrado | 98 | 8 | 90 |
| Saldo | cuadra | cuadra | cuadra |
| Borradores | 10 | 4 | 6 |
| Gastos de empresa | 38 | 0 | 38 |

- Las 98 coinciden una a una con la lista de Notion en importe, estado y saldo. Una difiere en la fecha de emisión y se conservó la de la v1.
- 585 líneas y 280 enlaces de Drive. Los enlaces en la base son idénticos a los de los archivos (mismo hash). Las facturas cuyo detalle de Notion no suma el total conservan la línea de la v1.
- 5 clientes marcados como agencia. Próximo número: 177.
- La exportación real no llevaba el número en cada página y usaba otros nombres de columna: se adaptó `notion-lines.mjs`, con prueba de regresión.
- Copia posterior a la carga restaurada en memoria: 35 tablas idénticas.

## Funcionalidades pendientes
- Las 13 facturas excluidas, si el Owner decide incorporarlas.
- Rellenar tasas históricas para los gastos en HNL y EUR.

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| X20 | ✅ Pruebas automáticas y ensayo con datos reales |
| Saldos por cliente y totales por mes idénticos a la v1 | ✅ En las 98 cargadas, sin diferencias |
| Enlaces de Drive exactos | ✅ 280 enlaces con el mismo hash que el origen; comprobados en un PDF de producción |
| Notion y la v1 intactos | ✅ Solo consultas de lectura |

Los códigos (A.., X..) están definidos en [`../../QA_PLAN.md`](../../QA_PLAN.md) §2 y §3.
