# Bitácora de desarrollo

Punto de entrada para cualquier sesión nueva. Estados permitidos: `Pending`, `In Progress`, `Completed`, `Blocked`. Una fase solo pasa a `Completed` con **todas** sus pruebas y criterios verificados.

## Estado actual (2026-12-26)
- Entregadas las Fases 1 y 2; les faltan verificaciones y la aprobación del Owner.
- Fase 3: migración aplicada en staging y flujo verificado en el navegador; falta PDF/PNG en Vercel y aprobación.
- Fases 4 y 5 entregadas por pedido del Owner (2026-12-26, «continúa a las siguientes 2 fases»): migraciones 7 y 8 aplicadas en staging, 202/202 pruebas y E2E en navegador sin errores. Pendientes de aprobación del Owner.
- No iniciar la Fase 6 sin que el Owner lo pida.

## Fases

| Fase | Estado | Fecha | Funcionalidades | Pruebas | Documentación |
|---|---|---|---|---|---|
| 00 Discovery | Completed | 2026-12-25 | Diagnóstico, arquitectura, reglas y plan | No aplica (sin código) | [PHASE_00](phases/PHASE_00.md) |
| 01 Foundation | In Progress | 2026-12-25 | Acceso, organizaciones, negocios, permisos, monedas, auditoría, shell | 76/76 al cierre; faltan revisión 1440/360 en dos temas, integración en staging y aprobación | [PHASE_01](phases/PHASE_01.md) |
| 02 Clientes y servicios | In Progress | 2026-12-25 | Clientes, agencias, catálogo de servicios | 112/112; faltan revisión visual completa y aprobación | [PHASE_02](phases/PHASE_02.md) |
| 03 Facturación | In Progress | 2026-12-26 | Facturas, numeración, PDF/PNG, enlace público, entregables | Staging y E2E verificados (A08, X05, X09); faltan PDF en Vercel y aprobación | [PHASE_03](phases/PHASE_03.md) |
| 04 Pagos | In Progress | 2026-12-26 | Cobros, reparto, otra moneda, saldo a favor, conciliación, comisiones, comprobantes | 202/202; criterios A02–A14, X10–X12 y propiedad verificados (base y navegador); falta aprobación | [PHASE_04](phases/PHASE_04.md) |
| 05 Gastos | In Progress | 2026-12-26 | Gastos, pagos de gastos, proveedores, categorías, recurrencias | 202/202; X13, devengado/pagado, estados y recurrencias verificados (base y navegador); falta aprobación | [PHASE_05](phases/PHASE_05.md) |
| 06 Monedas | Pending | — | — | — | [PHASE_06](phases/PHASE_06.md) |
| 07 Analytics | Pending | — | — | — | [PHASE_07](phases/PHASE_07.md) |
| 08 Portal | Pending | — | — | — | [PHASE_08](phases/PHASE_08.md) |
| 09 Hardening | Pending | — | — | — | [PHASE_09](phases/PHASE_09.md) |
| 10 Migración | Pending | — | — | — | [PHASE_10](phases/PHASE_10.md) |
| 11 iOS | Pending | — | — | — | [PHASE_11](phases/PHASE_11.md) |

## Protocolo por fase

**Al iniciar**
1. Leer esta bitácora y la ficha de la fase anterior.
2. Consultar Graphify sobre los módulos relacionados (`graphify query`, `explain`, `affected`).
3. Revisar [`TECHNICAL_DECISIONS.md`](TECHNICAL_DECISIONS.md).
4. Borrar de `.graphifyignore` la línea de la ficha que empieza.
5. Presentar el plan de implementación.

**Al terminar**
1. `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` y `npm run check:bundle`.
2. Verificar los criterios de aceptación.
3. Actualizar la ficha, `ARCHITECTURE_MAP.md` (incluido el puente de RPC), `docs/PROGRESS.md` y esta tabla.
4. Actualizar Graphify ([`GRAPHIFY_GUIDE.md`](GRAPHIFY_GUIDE.md) §4). Si falla, anotar el error aquí y no dar el grafo por actualizado.
5. Resumir lo terminado y lo pendiente.

No marcar una fase como terminada porque haya código generado ni declarar una función que solo tenga interfaz. Si un cambio afecta a fases anteriores, anotar el impacto en la ficha.

## Registro de incidencias de Graphify
| Fecha | Incidencia | Resolución |
|---|---|---|
| 2026-12-25 | Las 5 migraciones no aportaban nodos: faltaba `tree-sitter-sql` | Instalado el extra `graphifyy[sql]` (misma versión) |
| 2026-12-25 | Graphify descartaba los enlaces app → RPC (`references` entre lenguajes) | Se representan como `shares_data_with`, verificados contra el código |
| 2026-12-26 | `graphify update .` re-extrajo 59 archivos; 8 comunidades quedaron con el nombre de su nodo central (renombrarlas pide `graphify label`, que usaría Gemini) | Se dejan así; se nombran al hacer `/graphify . --update` sin Gemini |
| 2026-12-26 | Los documentos cambiados en las Fases 4 y 5 (fichas, `DATABASE.md`, `DECISIONS.md`, `PERMISSIONS.md`, este registro) no se re-extrajeron semánticamente | Pendiente: `/graphify . --update`. Las 27 aristas app → RPC nuevas se añadieron a `graph.json` verificadas contra el código (69 en total) y `graph.html` se regeneró |
