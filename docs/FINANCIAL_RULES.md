# Reglas financieras · versión preliminar (Fase 0, con P3 decidida)

Fuente única de verdad para los cálculos. Toda regla aquí se implementa en SQL y tiene al menos una prueba en `QA_PLAN.md`. Ningún reporte de esta app es fiscal ni contable certificado: son cifras de gestión.

## 1. Importes de una factura

| Concepto | Fórmula |
|---|---|
| Bruto de línea | `quantity × unit_price` |
| Total de línea | `round(quantity × unit_price − line_discount, d)` (d = decimales de la moneda) |
| Subtotal | `Σ total de línea` |
| Descuento de factura | `invoice_discount`, `0 ≤ invoice_discount ≤ subtotal` |
| Base imponible | `subtotal − invoice_discount` |
| Impuesto (cada tasa) | `round(base imponible × rate / 100, d)` |
| Total de factura | `base imponible + Σ impuestos` |
| Total pagado aplicado | `Σ amount_applied` de las asignaciones `active` |
| Saldo | `total − total pagado aplicado`, nunca negativo (D-017) |
| Porcentaje pagado | `total pagado aplicado / total`. Si el total es 0, no se calcula |

El navegador puede mostrar una vista previa de estos cálculos, pero el servidor los repite siempre y solo vale su resultado.

### Ejemplo: factura de agencia (caso esencial §4.3)

Una factura a la agencia, un solo número, total y saldo. Los clientes finales son una referencia interna de cada línea.

| Línea | Cliente final | Servicio | Cant. | Total de línea |
|---|---|---|---|---|
| 1 | Cliente A | Reels | 5 | 75.00 |
| 2 | Cliente A | TikToks | 3 | 45.00 |
| 3 | Cliente B | Reels | 8 | 120.00 |
| 4 | Cliente C | Podcast / Shorts | 7 | 135.00 |
| | | **Total** | **23 entregables** | **375.00** |

Subtotales por cliente final para mostrar: A = 120.00, B = 120.00, C = 135.00.

## 2. Fechas

| Hecho | Fecha que lo ubica |
|---|---|
| Servicio prestado | `service_period_start` – `service_period_end` |
| Facturado | `issue_date` (excluye borradores y anuladas) |
| Vencimiento | `due_date` |
| Cobrado (caja) | `payments.payment_date` |
| Gasto devengado | `expenses.expense_date` |
| Gasto pagado (caja) | `expense_disbursements.payment_date` |

En una factura nueva la emisión es hoy, el servicio es el mes de la emisión y vence a los 30 días (D-092). Todo se puede cambiar.

Nunca se mueve una fecha para que cuadre un reporte. Un trabajo de enero cobrado en marzo aparece en enero en facturación y servicio, y en marzo en flujo de caja.

## 3. Estado de una factura

Se guarda `draft | issued | void`. Lo que se muestra se deriva así, en este orden:

| Estado mostrado | Condición |
|---|---|
| Sin enviar | `status = draft` |
| Anulada | `status = void` |
| Pagada | `issued` y saldo = 0 |
| Parcial | `issued`, aplicado > 0 y saldo > 0 |
| Pendiente | `issued` y aplicado = 0 |
| + Vencida | `issued`, saldo > 0 y `due_date < hoy` (en la zona de la organización). Se combina con Pendiente o Parcial: «Vencida · Parcial» |

Parcial y Vencida no se eligen: salen de los abonos y de las fechas. Una vencida admite abonos como cualquier otra (D-091).

Gastos: Pendiente (desembolsado = 0), Parcialmente pagado (0 < desembolsado < importe), Pagado (desembolsado = importe), Anulado.

## 4. Pagos y asignaciones

1. Un pago pertenece a un negocio y a un cliente y conserva su importe y su moneda originales.
2. Se asigna a una o varias facturas `issued` **del mismo negocio**.
3. Misma moneda: `amount_from_payment = amount_applied`.
4. Monedas distintas: hace falta una tasa explícita, `amount_applied = round(amount_from_payment × rate_used, d_factura)`. La tasa y su origen quedan en la asignación. Nunca se usa una tasa implícita.
5. `Σ asignado del pago ≤ importe del pago` y `Σ aplicado a la factura ≤ total de la factura`. Si no se cumple, se rechaza toda la operación con un mensaje claro y no se aplica nada.
6. Lo no asignado es crédito a favor del cliente y aparece en Conciliación.
7. Para corregir se revierte la asignación o se anula el pago, con motivo. El registro original no se edita.
8. Un cobro importado sin fecha salda su factura, pero no cuenta en el flujo de caja de ningún período; el reporte lo avisa (D-068).
9. Cambiar «Pagado» o «Por cobrar» en la tabla registra un abono por la diferencia o corrige los más recientes. El saldo nunca se guarda: siempre es total − aplicado (D-091).
10. Editar las líneas de una factura emitida cambia su total y su saldo, nunca sus cobros. El total no puede quedar por debajo de lo aplicado (D-104).
11. Las comisiones del medio de cobro se registran como gasto vinculado (D-031, propuesta).

## 5. Reconocimiento de ingresos y bases de reporte (P3 · decidido por el Owner, 2026-12-25)

Cada factura guarda por separado tres datos de fecha, y cada uno alimenta su propia vista. **Nunca se suman ni se mezclan en una misma cifra.**

| Base | Pregunta que responde | Fecha que usa | Métrica |
|---|---|---|---|
| **Período de servicio** (principal) | ¿Cuánto trabajo produjimos en el mes? | `service_period_end` de la factura. Si no tiene período, `issue_date`, y la factura se marca como «sin período» | Ingresos reconocidos y resultado operativo |
| **Emisión** | ¿Cuánto facturamos en el mes? | `issue_date` | Facturado |
| **Caja** | ¿Cuánto dinero entró en el mes? | `payment_date` de cada pago (una factura cobrada en tres pagos aparece en los meses de esos tres pagos) | Cobrado y flujo neto |

- La base principal de la organización es `service_period` (`organizations.revenue_recognition`, valor por defecto). Define qué base usan el resultado operativo y el margen. Las otras dos siguen disponibles siempre.
- En reportes y dashboard (Fase 7), toda cifra y todo gráfico lleva su base en la etiqueta: «por período de servicio», «por emisión» o «por cobro». Donde se pueda elegir habrá un selector Servicio · Emisión · Caja.
- Un período que cruza meses (por ejemplo del 15 de diciembre al 14 de enero) cuenta entero en el mes en que termina. El prorrateo no está en el MVP.
- «Generado» (D-074, D-079) es aparte: ingresos por período de servicio más los borradores de ese período, con la parte en borrador a la vista en Facturas (D-100). No entra en el resultado ni el margen de Reportes; el «Beneficio neto» del Resumen sí parte de él y lo dice.
- Se excluyen los borradores y las anuladas. Cambiar la base principal recalcula los reportes, pero no altera ningún documento.
- Para que la vista de servicio sea fiable, el formulario de factura (Fase 3) pedirá el período de servicio por defecto. Dejarlo vacío será posible, pero quedará señalado.

## 6. Métricas

| Métrica | Definición |
|---|---|
| Facturado | Σ `total` de facturas `issued` por `issue_date` en el período |
| Cobrado | Σ cobros confirmados por `payment_date` en el período, en su moneda o convertidos (§7) |
| Ingresos reconocidos | Σ `total` de facturas `issued` por la base principal del §5 (período de servicio) |
| Gasto devengado | Σ `amount` de gastos `active` por `expense_date` |
| Gasto pagado | Σ desembolsos confirmados por `payment_date` |
| Resultado operativo estimado | Ingresos reconocidos − gasto devengado. Se etiqueta como estimación de gestión |
| Generado | Ingresos reconocidos + borradores del mismo período de servicio |
| Por cobrar | Σ (total − aplicado) de facturas `issued` + Σ total de borradores: trabajo hecho que falta enviar (D-087). Un borrador nunca está vencido |
| Beneficio neto (Resumen) | Generado, con borradores − gasto devengado |
| Flujo neto | Cobrado − gasto pagado |
| Margen bruto estimado | (Ingresos reconocidos − gasto devengado de categorías `direct`) / ingresos reconocidos |
| Cuentas por cobrar a fecha D | Σ saldo a fecha D de facturas `issued` y borradores con `issue_date ≤ D`, contando solo las asignaciones de pagos con `payment_date ≤ D` |
| Facturas vencidas | Las que tienen la marca «Vencida» a la fecha seleccionada |
| Días promedio de cobro | Para las facturas que quedaron saldadas en el período: promedio de (fecha del cobro que la saldó − `issue_date`). También se calcula ponderado por importe |
| Ticket promedio | Facturado / número de facturas emitidas en el período |
| Antigüedad | A fecha D, por días desde `due_date` (o desde `issue_date` si no hay vencimiento): Por vencer · 0–30 · 31–60 · 61–90 · más de 90 |

### Comparaciones
- **Período comparable**: el período inmediatamente anterior con la misma duración. Si el período actual está en curso, se compara hasta el mismo día relativo («a estas alturas»).
- **Mismo período del año anterior**: solo si hay datos en ese período. Si no los hay, se muestra «Sin datos comparables», nunca 0 %.

## 7. Multidivisa

1. Cada factura, pago, gasto y desembolso conserva su moneda y su importe originales.
2. Cada negocio tiene una moneda base y la organización tiene una moneda de consolidación.
3. Una tasa significa `1 base = rate quote` y tiene una fecha efectiva. Para convertir una operación se usa la última tasa con `effective_date ≤ fecha de la operación`. Vale la más reciente de los dos sentidos del par (a igual fecha, la directa); la inversa es `1 / rate` y se marca como derivada. Si no hay ninguna, se cruza a través del USD y se marca como cruzada, con la fecha de su tasa más antigua. Fecha de cada operación: emisión, fecha del gasto o fecha del pago (D-055).
4. **Si no hay tasa para una operación, no se convierte ni se inventa.** La operación queda fuera del total convertido y el reporte muestra cuántas quedaron fuera y de qué importe.
5. Las tasas son de solo inserción. Sobrescribir crea una tasa nueva `manual`, con el usuario y un enlace a la que reemplaza. Lo que ya usó una tasa (asignaciones) la conserva.
6. Una tasa de más de 7 días respecto a la operación se muestra con su fecha: «Tasa del 02 mar 2027 (no actualizada)». Se completan solas cada día; una manual de esa fecha manda sobre la automática (D-075).
7. Nunca se suman monedas distintas sin convertir. La moneda del reporte está en su selector; en papel se añade «Convertido a <moneda> con tasas de la fecha de cada operación» (D-078).
8. Redondeo a los decimales de la moneda de destino al final de cada conversión individual. Después se suma.
9. Diferencia de cambio realizada: valor a la tasa del pago − valor a la tasa del documento (en gastos, al revés). Se informa aparte (D-056).

## 8. Lo que el sistema no hace

- No calcula impuestos oficiales ni genera declaraciones. Las tasas son configurables y deben revisarse con un profesional en Honduras (D-023).
- No mueve dinero ni se conecta a bancos.
- No crea cargos recurrentes reales: solo borradores y pendientes para revisar.
