# Bitácora de desarrollo

Punto de entrada para cualquier sesión nueva. Estados permitidos: `Pending`, `In Progress`, `Completed`, `Blocked`. Una fase solo pasa a `Completed` con **todas** sus pruebas y criterios verificados.

## Estado actual (2026-12-26)
- Todo está en `main`, publicado en GitHub como copia. Un commit por bloque.
- **Web publicada** en `https://sistema-financiero-2027.vercel.app` y **datos reales cargados** (Fase 10). La base es de producción: no hacer pruebas en ella (D-072).
- Fases 4 y 5: criterios verificados en la auditoría y Owner conforme en continuar.
- Fase 3: PDF comprobado en Vercel; faltan el PNG en Vercel y la aprobación.

## Editar facturas emitidas (2026-12-26)
Pedido del Owner: agregar videos a una factura ya emitida. D-104, migración 21, pruebas en `tests/db/edit-issued.test.ts`. Comprobado en Chrome con datos inventados, a 1440 y 390 px: una pagada a la que se agrega una línea queda parcial con el saldo de lo nuevo, y se rechaza bajar de lo pagado.

## Resumen rediseñado y uso de todo el ancho (2026-12-26)
| Pedido del Owner | Resultado |
|---|---|
| Resumen fiel a la imagen de referencia | D-096 |
| Dona sin leyenda, con aviso y centro dinámico | D-097 |
| Aprovechar el ancho a 100 % de zoom | D-098 |
| Indicadores secundarios y clientes, a Reportes | Pestaña Análisis financiero |
| Quitar la luz de color del fondo | D-099 |
| Tarjetas `#1E1E1E` y KPI con cuatro datos | D-100 |

Sin migraciones ni cambios de cálculo. Comprobado en Chrome con datos inventados, de 390 a 1920 px, en oscuro y claro: cada segmento de la dona con ratón, teclado y toque simulado, rangos, tabla, búsqueda, filtros, orden, lempiras y un año vacío; 0 violaciones de axe, sin errores de consola ni desbordes. No probado: Safari, Firefox ni un teléfono real.

## Edición desde la tabla y facturas más simples (2026-12-26)
| Pedido del Owner | Resultado |
|---|---|
| Cambiar estado, número, total, pagado y por cobrar en la tabla | D-091, migración 19 |
| Cambiar el estado en la vista de la factura | `StatusMenu` junto al número |
| Textos y contrato plegados, fechas automáticas, 30 días | D-092 |
| Abonar una factura vencida | Fallo del formulario: al escribir un importe menor que el saldo, el reparto seguía en el saldo completo y bloqueaba «Guardar». Ahora el reparto sigue al importe hasta que se toca a mano |

Comprobado en Chrome con datos inventados, a 1440 y 390 px, en oscuro y claro: cada celda con ratón y teclado, todos los cambios de estado, factura nueva, primer abono de una sin enviar y formulario de pago con una vencida; 0 violaciones de axe, sin errores de consola ni desbordes. Corregidos de paso: el foco de los diálogos abiertos desde un menú y la carga de varios meses a la vez. No probado: Safari, Firefox ni un teléfono real.

## Gráficos en Reportes y movimiento del Resumen (2026-12-26)
| Pedido del Owner | Resultado |
|---|---|
| Quitar «borrador» y nombre nuevo | D-088 |
| Reportes con gráficos y opción de tabla | D-090, DESIGN_SYSTEM §5 |
| Movimiento del Resumen | D-089, DESIGN_SYSTEM §3 |

Sin migraciones ni cambios de cálculo. Comprobado en Chrome con datos inventados, a 1440 y 390 px, en oscuro y claro: contador que termina en el importe exacto, cambio de período, tabla recordada, impresión, movimiento reducido con 0 animaciones, 0 violaciones de axe en 7 pantallas, sin errores de consola ni desbordes. En reposo, el Resumen usa un 1.5 % del hilo principal. No probado: Safari, Firefox ni un teléfono real.

## Borradores en «Por cobrar» (2026-12-26)
Regla del Owner: un borrador es trabajo hecho que falta enviar, así que se debe (D-087). La pantalla lo llama «Sin enviar». Migración 18: redefine dos lecturas; ninguna tabla ni registro cambia. Pruebas: 402/402.

Aplicada en producción el 2026-12-26 con copia previa. Columnas, restricciones, índices, políticas, disparadores y 166 funciones coinciden con el repositorio al comparar sin comentarios ni espacios; el texto literal difiere en funciones antiguas que se aplicaron sin comentarios. Se cargaron cinco facturas del origen con sus líneas, en dos importaciones que se pueden deshacer: el total y el saldo de diciembre coinciden con los del origen.

## Rediseño integral (2026-12-26)
| Bloque | Resultado |
|---|---|
| Diferencia con Notion | Explicada al centavo por las facturas excluidas de la carga; sin cambios de cálculo (D-079) |
| Cuatro cifras separadas | Generado, Facturado, Cobrado y Por cobrar (D-079) |
| Períodos | Mes, año o rango; los años salen de los registros (D-080) |
| Facturas | Meses plegables con totales, orden por columna y cuatro criterios de fecha (D-080) |
| Editor de líneas | Filas compactas (D-085) |
| Detalle de factura y cliente | Cobros parciales, entregas, historial y saldo (D-084, D-086) |
| Movimientos y exportaciones | D-082 y D-083 |
| Menú, Configuración, logotipo y movimiento | DESIGN_SYSTEM §3 y §5 |

Migración 17: solo lecturas; ninguna tabla ni registro cambia. Aplicada en producción el 2026-12-26 con copia previa restaurada en ensayo: 166 funciones equivalentes a las del repositorio y los mismos registros antes y después. Comprobado en Chrome contra una base local con datos inventados: 29 pantallas a 1440 y 390 px, en oscuro y claro, con 0 violaciones de axe, sin errores de consola ni desbordes; PDF de 34 líneas en 3 páginas; los Excel abren con openpyxl. No probado: Safari, Firefox ni Excel de escritorio.

## Mejoras pedidas con la web publicada (2026-12-26)
| Pedido del Owner | Resultado |
|---|---|
| Dona y tarjeta con lo generado en el mes, por cliente | `get_generated`, `IncomeDonut` y tarjeta «Generado» (D-074) |
| Menús que salían en blanco, en cristal líquido | D-077 |
| Tasas puestas solas | Tarea diaria con historial por fecha (D-075) |
| «Sin servicio del catálogo» es edición de video | Servicio principal (D-076) |
| Qué clientes deben | Panel «Quién te debe» en Cuentas por cobrar y pagar |
| Quitar «Puesta en marcha» y reducir texto | D-078 |

En producción: migración 16 aplicada (159 funciones con la misma huella que el repositorio), 269 tasas desde 2025-12-15 y servicio principal creado. Pruebas: 375/375, más un recorrido en Chrome contra una base local con datos inventados (ratón, teclado, diálogos, 390 px, oscuro y claro) y axe en 7 pantallas con la lista abierta y cerrada. No probado: Safari ni Firefox.

## Auditoría de partida (2026-12-26)
202/202 pruebas, tipos y lint limpios, 8 migraciones iguales en staging. No había ningún commit: se creó el de base. Diferencias con lo pedido:

| Hallazgo | Resolución |
|---|---|
| PDF claro, en carta, sin pagado, saldo ni numeración de páginas; la vista previa no paginaba | D-050, D-051 |
| Un solo archivo por snapshot, incompatible con «pagado a la fecha» | D-052 |
| Un solo período por factura, sin contrato, condiciones solo por negocio | D-053 |
| Gastos sin filtro por proveedor en pantalla | Añadido |
| No existe `CLAUDE.md` | Las instrucciones del proyecto están en `AGENTS.md`; no se duplica |

## Fases

| Fase | Estado | Fecha | Funcionalidades | Pruebas | Documentación |
|---|---|---|---|---|---|
| 00 Discovery | Completed | 2026-12-25 | Diagnóstico, arquitectura, reglas y plan | No aplica (sin código) | [PHASE_00](phases/PHASE_00.md) |
| 01 Foundation | In Progress | 2026-12-25 | Acceso, organizaciones, negocios, permisos, monedas, auditoría, shell | 76/76 al cierre; faltan revisión 1440/360 en dos temas, integración en staging y aprobación | [PHASE_01](phases/PHASE_01.md) |
| 02 Clientes y servicios | In Progress | 2026-12-25 | Clientes, agencias, catálogo de servicios | 112/112; faltan revisión visual completa y aprobación | [PHASE_02](phases/PHASE_02.md) |
| 03 Facturación | In Progress | 2026-12-26 | Facturas, numeración, PDF/PNG, enlace público, entregables | Staging y E2E verificados (A08, X05, X09); PDF comprobado en Vercel; faltan PNG en Vercel y aprobación | [PHASE_03](phases/PHASE_03.md) |
| 04 Pagos | Completed | 2026-12-26 | Cobros, reparto, otra moneda, saldo a favor, conciliación, comisiones, comprobantes | 202/202; criterios A02–A14, X10–X12 y propiedad verificados (base y navegador) | [PHASE_04](phases/PHASE_04.md) |
| 05 Gastos | Completed | 2026-12-26 | Gastos, pagos de gastos, proveedores, categorías, recurrencias | 202/202; X13, devengado/pagado, estados y recurrencias verificados (base y navegador) | [PHASE_05](phases/PHASE_05.md) |
| 06 Monedas | Completed | 2026-12-26 | Tasa por fecha, consolidación, operaciones sin tasa, diferencias de cambio, pagos de gastos en otra moneda | 244/244 y E2E en staging; A09, A10, X14, X15 | [PHASE_06](phases/PHASE_06.md) |
| 07 Analytics | Completed | 2026-12-26 | Resumen con datos reales, Analítica por servicio, emisión y caja, antigüedad de saldos, detalle de cada cifra, CSV y PDF | 263/263 y E2E en staging; A05, A13, X16, X17 | [PHASE_07](phases/PHASE_07.md) |
| 08 Portal | Completed | 2026-12-26 | Invitación de clientes, facturas, saldos, pagos, entregas y PDF propios | 284/284 y E2E en staging; A12, X18 | [PHASE_08](phases/PHASE_08.md) |
| 09 Hardening | Completed | 2026-12-26 | CSP, límites, sesión `httpOnly`, PWA, auditoría en pantalla, copias y restauración, accesibilidad, rendimiento | 300/300 y E2E en staging; X19 | [PHASE_09](phases/PHASE_09.md) |
| 10 Migración | Completed | 2026-12-26 | Importación con vista previa, comparación con el origen y deshacer; exportación de la v1 y conversor de líneas de Notion | 360/360, E2E en staging y carga real de 98 facturas sin diferencias (X20). 13 excluidas por decisión del Owner (D-073) | [PHASE_10](phases/PHASE_10.md) |
| 11 iOS | Blocked | 2026-12-26 | Proyecto Capacitor en `mobile/`, archivos por «Compartir», enlaces que abren la app, márgenes de iPhone. Corregido un cuelgue del editor de facturas en móvil (Fase 3) | 359/359 y E2E en Chrome simulando la app. **Falta compilar y probar en un iPhone:** requiere Mac y cuenta de Apple. Pospuesta por el Owner | [PHASE_11](phases/PHASE_11.md) |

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
