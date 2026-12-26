# Especificación de producto · Fase 0

## 1. Objetivo
Sustituir Notion (y, tras el corte, la v1 `nuxe-facturas`) por una plataforma para administrar **Nuxe Productions** (edición de video) y **Estrategia de Contenido**, cada uno por separado y con una vista consolidada. El flujo principal: clientes y agencias, facturas con muchas líneas y clientes finales, enlaces de Drive, abonos, cobros tardíos, gastos multidivisa y reportes fiables.

## 2. Glosario

| Término | Significado |
|---|---|
| Organización | El espacio del propietario. Contiene los negocios |
| Negocio | Unidad con clientes, servicios, facturas, pagos, gastos, marca y reportes propios |
| Cliente facturado | A quien se emite la factura (persona, empresa o agencia) |
| Cliente final | Cliente de una agencia. Es una referencia interna de una línea, no recibe la factura |
| Abono | Pago parcial aplicado a una factura |
| Asignación | Parte de un pago aplicada a una factura concreta |
| No asignado | Parte de un pago sin aplicar todavía. Es crédito a favor del cliente |
| Devengado | Gasto contado por la fecha en que ocurre |
| Desembolso | Salida de dinero que paga un gasto, total o parcialmente |

## 3. Alcance

**MVP (Fases 1 a 9):** auth por invitación, organización y dos negocios, roles, clientes y agencias, catálogo de servicios, facturación con borrador, emisión, snapshot, PDF, PNG y enlace, pagos con asignaciones y conciliación, gastos con desembolsos, multidivisa con tasas históricas, dashboard y analítica con exportación, portal de clientes, PWA.

**Después:** importación (Fase 10), Capacitor/iOS (Fase 11), correo, recordatorios, recurrencias automáticas, notas de crédito, exportaciones contables y fiscales.

**Fuera de alcance por ahora:** finanzas personales (P2), conexión bancaria, nómina y declaraciones fiscales.

## 4. Mapa de navegación y pantallas

### Público
| Ruta | Pantalla | Notas |
|---|---|---|
| `/login` | Inicio de sesión | Sin registro público |
| `/invitacion/[token]` | Aceptar invitación y crear la contraseña | El token caduca |
| `/recuperar`, `/restablecer` | Recuperar y restablecer la contraseña | Con límite de peticiones |
| `/i/[token]` | Factura pública de solo lectura con descarga PDF | Revocable, `noindex` |

### Aplicación interna `(app)`
| Ruta | Pantalla | Contenido principal | Permiso |
|---|---|---|---|
| `/overview` | Resumen | Dashboard (`DESIGN_SYSTEM.md` §5) | `analytics.read`. El Team Member ve su lista de entregables |
| `/invoices` | Facturas | Tabla: número, cliente, emisión, vencimiento, total, saldo, estado. Filtros por negocio, cliente o agencia, cliente final, estado, período y moneda | `invoices.read` |
| `/invoices/new` | Nueva factura | Editor: cliente facturado, fechas, período de servicio, moneda, líneas (cliente final, servicio, descripción, cantidad, precio, descuento, Drive, notas, orden) con arrastrar, vista previa en vivo, guardar borrador, previsualizar y emitir | `invoices.write_draft` |
| `/invoices/[id]` | Detalle | Documento, líneas agrupadas por cliente final con subtotales, total, aplicado, saldo y % pagado, historial de abonos, documentos (PDF, PNG), enlace público, auditoría, acciones (registrar un cobro, anular, duplicar) | `invoices.read` |
| `/invoices/[id]/edit` | Editar borrador | Solo `draft` | `invoices.write_draft` |
| `/clients` | Clientes | Tabla con tipo, negocio, facturado, cobrado, saldo y última factura | `clients.read` |
| `/clients/[id]` | Ficha | Datos, clientes finales (si es agencia) o agencias (si es cliente final), facturas, cobros, saldo, servicios, notas, acceso al portal | `clients.read` |
| `/payments` | Pagos | Tabla de cobros con asignado y no asignado | `payments.read` |
| `/payments/new` | Registrar un cobro | Cliente, negocio, fecha, importe, moneda, método, referencia, comprobante. Asignación a facturas abiertas con sugerencia de la más antigua primero, y tasa si la moneda difiere | `payments.record` |
| `/payments/[id]` | Detalle del pago | Asignaciones, reversiones, anulación | `payments.read` |
| `/payments/reconcile` | Conciliación | Pagos con importe no asignado y facturas abiertas del mismo cliente | `payments.allocate` |
| `/expenses` | Gastos | Tabla con devengado, pagado, pendiente, categoría, directo o general | `expenses.read` |
| `/expenses/new`, `/expenses/[id]` | Gasto | Alta, desembolsos y anulación | `expenses.write` |
| `/expenses/vendors` | Proveedores | — | `expenses.write` |
| `/analytics/[report]` | Analítica | Pestañas: Facturación, Cobros, Facturado frente a cobrado, Cuentas por cobrar y antigüedad, Gastos, Flujo de caja, Resultado operativo, Clientes y agencias, Servicios. Filtros comunes y exportación | `analytics.read` |
| `/businesses` | Negocios | Lista y alta | `business.create` |
| `/businesses/[slug]/settings` | Ajustes del negocio | Marca, datos del emisor, prefijo, moneda base, plazo, condiciones e instrucciones de pago. Subsecciones: servicios, impuestos, métodos y categorías | `business.settings` |
| `/settings/profile` | Perfil | Nombre, idioma, zona, tema | todos |
| `/settings/organization` | Organización | Moneda de consolidación, zona, política de reconocimiento | `org.manage` |
| `/settings/members` | Miembros | Invitar, roles por negocio, suspender | `members.manage` |
| `/settings/currencies` | Monedas y tasas | Monedas activas, tasas por fecha, origen, sobrescrituras | `fx.read` / `fx.override` |
| `/settings/audit` | Auditoría | Registro filtrable | `audit.read` |
| `/settings/import` | Importación | Archivos CSV con asignación de columnas y plantillas, vista previa, comparación con el origen, historial y deshacer | `import.run` |

### Portal de clientes
| Ruta | Pantalla |
|---|---|
| `/portal` | Saldo por negocio y moneda. Mis facturas: número, emisión, vencimiento, total, aplicado, saldo y estado |
| `/portal/invoices/[id]` | Documento, pagos aplicados (fecha e importe), saldo, entregas compartidas y descarga PDF |
| `/portal/payments` | Historial de pagos aplicados |
| `/portal/cuenta` | Nombre, tema y contraseña |

### Navegación global
- Sidebar (escritorio) o barra inferior con «+» (móvil). El botón «+» abre la creación rápida: factura, cobro o gasto.
- Selector de negocio, período y moneda en la topbar, guardados en la URL.
- Búsqueda global con Ctrl/Cmd K.
- Migas de pan en el detalle y botón Volver que conserva los filtros de la lista.

## 5. Flujos clave

### F1 · Factura de agencia con varios clientes finales
Elegir la agencia → añadir líneas eligiendo el cliente final (solo los vinculados a esa agencia, o crear un vínculo nuevo) → servicio (se copian la descripción y el precio sugerido, que pueden cambiarse) → cantidad, descuento y Drive → vista previa con subtotales por cliente final → guardar borrador → emitir (número, snapshot, PDF) → compartir el enlace o descargar.

### F2 · Abono parcial y cobro tardío
Desde la factura, «Registrar un cobro» → importe por defecto = saldo, editable → fecha real → método → guardar → saldo y estado actualizados («Parcial»). Más tarde, otro abono hasta saldar («Pagada»). Cada abono conserva su fecha, aunque llegue meses después de la emisión.

### F3 · Un pago para varias facturas
`/payments/new` → cliente y negocio → importe → la tabla de facturas abiertas del cliente sugiere el reparto desde la más antigua → se ajusta → confirmar. Lo que sobra queda no asignado.

### F4 · Cobro en otra moneda
Factura en USD y depósito en HNL → indicar el importe recibido en HNL → el sistema propone la tasa de la fecha (o pide una manual) → muestra el importe aplicado en USD → confirmar. La tasa queda guardada en la asignación.

### F5 · Gasto con desembolsos
Registrar el gasto (fecha de operación, categoría, directo o general) → Pendiente → uno o varios desembolsos con fecha real → Parcialmente pagado o Pagado.

### F6 · Anulación
Acción «Anular» → motivo obligatorio → confirmación con un resumen del efecto («Se revertirán 2 asignaciones por $150.00») → anulado, con auditoría. El documento conserva su número y se marca como ANULADA.

## 6. Criterios de calidad de producto
- Ninguna cifra sin su moneda. Ninguna conversión sin etiqueta.
- Cada KPI se puede abrir para ver las operaciones que lo componen.
- Todo formulario de dinero muestra, antes de confirmar, el estado resultante (saldo nuevo y estado nuevo).
- Ninguna acción destructiva sin confirmación ni motivo.
- Toda lista tiene estados vacío, de carga y de error diseñados.
