# Índice de fases

El estado y las fechas están en [`DEVELOPMENT_LOG.md`](DEVELOPMENT_LOG.md). El detalle del plan, en [`../IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md).

| Fase | Ficha | Módulos | Depende de |
|---|---|---|---|
| 00 | [Discovery](phases/PHASE_00.md) | Documentación | — |
| 01 | [Foundation](phases/PHASE_01.md) | Acceso, shell, negocios, ajustes | 00 |
| 02 | [Clientes y servicios](phases/PHASE_02.md) | Clientes, servicios | 01 |
| 03 | [Facturación](phases/PHASE_03.md) | Facturas, documentos, enlace público | 01, 02 |
| 04 | [Pagos](phases/PHASE_04.md) | Pagos, asignaciones | 03 |
| 05 | [Gastos](phases/PHASE_05.md) | Gastos, proveedores | 01 |
| 06 | [Monedas](phases/PHASE_06.md) | Tasas, conversión | 01, 03–05 |
| 07 | [Analytics](phases/PHASE_07.md) | Dashboard, reportes | 03–06 |
| 08 | [Portal](phases/PHASE_08.md) | Portal de clientes | 02–04 |
| 09 | [Hardening](phases/PHASE_09.md) | Todo | 01–08 |
| 10 | [Migración](phases/PHASE_10.md) | Importación | 02–06 |
| 11 | [iOS](phases/PHASE_11.md) | App móvil | Web completa |

Las dependencias de las fases 03 en adelante son **previstas**; se confirman al implementarlas.
