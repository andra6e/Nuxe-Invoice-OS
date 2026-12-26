# Permisos y matriz de acceso · versión preliminar (Fase 0)

## 1. Roles

| Rol | Alcance | Resumen |
|---|---|---|
| Owner | Organización | Todo: negocios, finanzas, usuarios, configuración, reportes y auditoría |
| Finance Manager | Negocios asignados | Administración financiera de esos negocios |
| Team Member | Negocios asignados | Acceso operativo mínimo para producir y entregar, sin importes (D-029) |
| Client Viewer | Clientes vinculados (`client_users`) | Portal: sus facturas, pagos aplicados, saldo y descarga |

Un usuario puede tener roles distintos en negocios distintos. El acceso a los clientes finales de una agencia no se hereda: un Client Viewer de una agencia no ve las facturas de sus clientes finales, y viceversa.

## 2. Matriz

✓ = concedido por defecto · ◐ = solo si el Owner lo concede (`extra_permissions`) · — = denegado

| Permiso | Owner | Finance Manager | Team Member | Client Viewer |
|---|---|---|---|---|
| `org.manage` (organización, monedas de consolidación) | ✓ | — | — | — |
| `members.manage` (invitar, cambiar roles, suspender) | ✓ | — | — | — |
| `business.create` | ✓ | — | — | — |
| `business.settings` (marca, prefijo, métodos, impuestos, categorías) | ✓ | ◐ | — | — |
| `invoice_sequence.manage` | ✓ | — | — | — |
| `audit.read` | ✓ | ◐ | — | — |
| `clients.read` (ficha completa) | ✓ | ✓ | nombre y tipo | — |
| `clients.write` | ✓ | ✓ | — | — |
| `services.read` | ✓ | ✓ | sin precios | — |
| `services.write` | ✓ | ✓ | — | — |
| `invoices.read` | ✓ | ✓ | entregables sin importes | — |
| `invoices.read_amounts` | ✓ | ✓ | — | — |
| `invoices.write_draft` / `invoices.delete_draft` | ✓ | ✓ | — | — |
| `invoices.issue` | ✓ | ✓ | — | — |
| `invoices.void` | ✓ | ◐ | — | — |
| `invoices.share_public` (compartir por WhatsApp, correo o enlace; con `documents.download`) | ✓ | ✓ | — | — |
| `documents.download` | ✓ | ✓ | — | sus facturas |
| `payments.read` | ✓ | ✓ | — | aplicados a sus facturas |
| `payments.record` / `payments.allocate` / `payments.reverse_allocation` | ✓ | ✓ | — | — |
| `payments.void` | ✓ | ◐ | — | — |
| `expenses.read` | ✓ | ✓ | — | — |
| `expenses.write` / `expenses.disburse` | ✓ | ✓ | — | — |
| `expenses.void` | ✓ | ◐ | — | — |
| `fx.read` | ✓ | ✓ | — | — |
| `fx.override` | ✓ | ✓ | — | — |
| `analytics.read` (dashboard financiero y reportes) | ✓ | ✓ | — | — |
| `analytics.export` (CSV y PDF) | ✓ | ✓ | — | — |
| `import.run` (Notion y v1) | ✓ | — | — | — |
| `portal.read_own` | — | — | — | ✓ |

Vista consolidada: el Owner ve todos los negocios. Un Finance Manager ve consolidado solo el conjunto de negocios que tiene asignados.

## 3. Dónde se aplica

| Capa | Qué hace | ¿Es seguridad? |
|---|---|---|
| UI | Oculta lo que no corresponde y evita clics inútiles | No |
| `proxy.ts` | Exige sesión para `(app)` y `portal` | No: solo comodidad |
| Server Actions | Vuelven a validar la entrada con Zod y pasan la sesión | En parte |
| Funciones SQL | `require_permission` antes de cualquier escritura (D-003) | **Sí** |
| RLS | Filtra cada lectura por organización, negocio, permiso o cliente | **Sí** |
| Storage | Políticas por ruta y URLs firmadas de vida corta | **Sí** |

## 4. Reglas de aislamiento

1. Una fila con `business_id = B` solo la lee quien tiene un permiso de lectura en B (el Owner de la organización lo tiene en todos).
2. Toda escritura comprueba el permiso en el `business_id` **de la fila destino**, no en uno que envíe el cliente.
3. Las funciones `SECURITY DEFINER` fijan `search_path = ''` y califican todos los nombres con su esquema.
4. `anon` no ejecuta ninguna función. El enlace público lo abre el servidor con `public_invoice_by_token` (D-041).
5. El portal recibe una lista cerrada de campos. Nunca recibe `internal_notes`, el historial, los gastos, los márgenes, otros clientes ni identificadores internos innecesarios.
6. Las invitaciones y los enlaces públicos guardan solo el hash del token, caducan y pueden revocarse.
7. Cambiar un rol o suspender a un miembro surte efecto en la siguiente petición: los permisos se consultan en la base, no se guardan en el JWT.

### Portal (Fase 8)

Campos que salen, y ninguno más (`tests/db/portal.test.ts` busca los prohibidos en todas las respuestas):

| Función | Campos |
|---|---|
| `portal_list_invoices` | Organización, clientes propios, resumen por negocio y moneda (facturado, pagado, saldo, vencido, número de facturas por pagar) y por factura: id, número, negocio y su color, cliente, estado, vencida, fechas, moneda, total, pagado y saldo |
| `portal_list_payments` | Factura, negocio, fecha, importe **aplicado** y moneda. Ni el cobro completo, ni método, ni referencia, ni notas, ni comisión |
| `portal_invoice` | Documento emitido (el del PDF), estado, pagado, saldo y pagos aplicados (fecha e importe) |

Invitar, quitar o devolver el acceso exige `members.manage` (propietario).

### Pagos y gastos (Fases 4 y 5)

| Acción | Permiso que exige la función |
|---|---|
| Registrar un cobro | `payments.record` (y `payments.allocate` si trae asignaciones) |
| Aplicar el saldo a favor | `payments.allocate` |
| Revertir una asignación | `payments.reverse_allocation` |
| Anular un cobro | `payments.void` (Finance Manager solo si el Owner se lo concede) |
| Asignar con una tasa escrita a mano | `fx.override` además del permiso de la asignación |
| Registrar la comisión de un cobro | `expenses.write`, y `expenses.disburse` si se marca como pagada |
| Crear, editar o confirmar un gasto; proveedores; recurrencias; «Generar» | `expenses.write` en el negocio del gasto |
| Registrar un pago de un gasto | `expenses.disburse` |
| Anular un gasto **o uno de sus pagos** | `expenses.void` |
| Métodos de cobro y categorías de gasto | `business.settings` |
| Subir un comprobante | `payments.record` o `expenses.write` en el negocio de la ruta (política de Storage) |
| Ver un comprobante | `payments.read` o `expenses.read` en ese negocio, por URL firmada de 60 s |

## 5. Pruebas obligatorias (resumen; detalle en `QA_PLAN.md`)

- Un usuario del negocio A no lee ni escribe en el B, ni por tabla, ni por RPC, ni por Storage.
- Un cliente no ve facturas ajenas, tampoco las de los clientes finales de su agencia.
- Un Team Member no obtiene importes por ninguna vía: tablas, vistas, RPC o exportaciones.
- Un Team Member que abre la analítica recibe un acceso denegado.
- Una cuenta sin membresía no ve nada.
- Ninguna tabla de `public` queda sin RLS.
- `anon` no tiene permisos de tabla ni ejecuta funciones.
- La clave `service_role` no aparece en el bundle del navegador.
