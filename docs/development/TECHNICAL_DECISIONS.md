# Decisiones técnicas (índice)

El texto completo y el historial viven en [`../DECISIONS.md`](../DECISIONS.md), que es la **única fuente**. Aquí solo se indexa por tema, para no tener dos copias que diverjan. Una decisión no se reescribe: se añade otra que la sustituye y explica el motivo.

| Tema | Decisiones |
|---|---|
| Alcance y separación de la v1 | D-001, D-028 |
| Stack y estructura | D-002, D-026 |
| Seguridad: escrituras, lecturas, permisos, invitaciones | D-003, D-004, D-015, D-016, D-029, D-033, D-034, D-037, D-062, D-063, D-064 |
| Dinero, fechas y monedas | D-007, D-008, D-009, D-032, D-054, D-055, D-056 |
| Facturas y reportes | D-006, D-010, D-011, D-014 (pendiente en Vercel), D-018, D-023, D-027, D-041, D-042, D-043, D-050, D-051, D-052, D-053 |
| Pagos y gastos | D-017, D-021, D-030 (sustituida), D-031, D-044, D-045, D-046, D-047, D-057 |
| Clientes y servicios | D-005, D-038, D-039 |
| Operación y calidad | D-012, D-013, D-022, D-024, D-040, D-049, D-065, D-066 |
| Interfaz e idioma | D-019, D-020, D-025, D-035, D-036, D-048 |
| Analítica | D-027, D-058, D-059, D-060 |
| Portal | D-061 |
| Importación | D-067, D-068, D-069 |
| App iOS | D-070, D-071 |

## Pendientes de decidir

| Id | Asunto | Cuándo |
|---|---|---|
| H-3 | D-026 describe `src/modules/<dominio>` y el código usa `src/server` y `src/components/<dominio>` (las Fases 3 a 5 siguieron la estructura real) | Pendiente del Owner |
| — | App iOS: identificador, distribución, eliminación de cuentas y política de privacidad ([`../IOS.md`](../IOS.md) §5) | Antes de publicarla |
| D-014 | PDF/PNG con `@sparticuz/chromium` en Vercel | Primer despliegue |
| — | Proveedor automático de tasas de cambio (hoy, manual: D-054) | Cuando el Owner lo pida |
