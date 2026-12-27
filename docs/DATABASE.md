# Modelo de datos

## Implementado (Fases 1 y 2)
Migraciones en `supabase/migrations/`, aplicadas en staging (`jlqctjraeqcwgmxfrtfr`).

| Migración | Contenido |
|---|---|
| `20261226000001_foundation.sql` | Esquemas `extensions` (pgcrypto) y `private`. Tablas `currencies` (USD, HNL, EUR, MXN), `organizations` (consolidación USD, zona `America/Tegucigalpa`), `profiles`, `roles`, `permissions` (con `grantable`), `role_permissions`, `memberships`, `businesses`, `business_members`, `invitations`, `exchange_rates` (solo inserción), `audit_logs`, `private.idempotency_keys` y `private.rate_limits` |
| `20261226000002_access.sql` | Ayudantes `private.*` (`org_ids`, `has_permission`, `business_ids`, `has_org_permission`, `org_ids_with`, `require_*`, `today`, `txt`), RLS de las 12 tablas y privilegios mínimos |
| `20261226000003_api.sql` | Triggers de `updated_at`, alta automática de perfil y auditoría (`private.audit_row`, que quita `token_hash`). Idempotencia y límite de frecuencia. RPC: `me`, `update_profile`, `update_organization`, `save_business`, `list_members`, `create_invitation`, `revoke_invitation`, `invitation_preview` (solo `service_role`), `accept_invitation`, `update_member_access`, `set_exchange_rate`, más `private.bootstrap_owner` (solo desde el editor SQL) |
| `20261226000004_clients_services.sql` | Fase 2. `clients`, `business_clients`, `agency_clients` y `services` con FK compuestas por organización, índices únicos sin distinguir mayúsculas, triggers de reglas de agencia, auditoría y catálogo inicial (`private.seed_services`, también al crear un negocio). Ayudante `private.client_ids`. Lectura directa por columnas (D-037). RPC: `list_clients`, `get_client`, `save_client`, `set_agency_link`, `list_services`, `save_service` |
| `20261226000005_service_price_guard.sql` | `save_service` rechaza cambios de precio o moneda sin `services.read` |

**Diferencias con el diseño preliminar**
- Las invitaciones guardan `business_ids uuid[]` y un solo rol para todos esos negocios. El acceso por negocio se ajusta después con `update_member_access`.
- Migración `20261226000010_currency.sql` (Fase 6): `private.rate_on` (tasa a una fecha), `private.explicit_rate`, `private.money_ops` (núcleo de los reportes: una fila por hecho con su conversión), `get_fx_report`, `preview_rate_impact`; índice único `exchange_rates_one_override`.
- Migración `20261226000011_analytics.sql` (Fase 7): solo funciones, sin tablas. `private.open_items` (saldos a una fecha y su antigüedad), `private.line_ops` (líneas con su parte del total), `private.period_metrics`, `private.pct`, `get_analytics` y `get_report_rows`.
- Migraciones `20261226000013_hardening.sql` y `20261226000014_backup.sql` (Fase 9): solo funciones, sin tablas. `allow_request` (límites, solo `service_role`), `list_audit_logs` (registro filtrable; sin repetir datos bancarios), `export_data` (copia completa, solo `service_role`).
- Migración `20261226000015_import.sql` (Fase 10): `import_batches`, `import_rows`, columnas de importación en facturas, cobros y gastos, y 16 funciones anteriores que ahora admiten fechas ausentes y ocultan lo deshecho.
- Migración `20261226000016_generated_rates.sql` (D-074 a D-076): columna `services.is_default` (uno por negocio); `get_generated`, `get_debtors`; `rate_sync_plan` y `sync_exchange_rates`, solo `service_role`; `private.line_ops` atribuye al servicio principal las líneas sin servicio.
- Migración `20261226000018_unsent_receivable.sql`: solo redefine lecturas. `private.invoice_rows` y `private.open_items` cuentan un borrador como saldo por cobrar por su total, sin número, vencimiento ni antigüedad (D-087).
- `exchange_rates.source` es `manual` o `provider:<nombre>`. Corregir una tasa crea una fila nueva con `overrides_id` que apunta a la anterior.
- `audit_logs.id` es `bigint identity`. Las acciones posibles son `insert`, `update`, `delete`, `void`, `reverse`, `accept` y `revoke`.

**Servicios** (no estaban en el diseño preliminar): `services` con organization_id, business_id, name, category (`short_video`, `long_video`, `podcast`, `ad`, `audit`, `strategy`, `planning`, `consulting`, `other`), unit (`video`, `episode`, `piece`, `month`, `hour`, `session`, `project`, `unit`), default_price `numeric(18,4)` opcional y `>= 0`, currency, description, active y sort_order. `unique (business_id, lower(btrim(name)))` y `unique (business_id, id)` para la FK de `invoice_items`.

El resto del documento es el diseño de las tablas de las fases siguientes (facturas, pagos y gastos).

---

# Modelo de datos preliminar · Fase 0

Postgres 17 en Supabase. El modelo está pensado para revisarse antes de escribir la primera migración (Fase 1) y puede ajustarse entonces, siempre con migraciones nuevas.

Convenciones:
- `id uuid primary key default gen_random_uuid()` en todas las tablas.
- `created_at timestamptz not null default now()`. Las tablas mutables tienen además `updated_at` y `created_by uuid references auth.users`.
- Dinero en `numeric(18,4)`, con un `check` de decimales según la moneda (D-007). Cantidades en `numeric(12,3)`. Tasas en `numeric(20,10)`.
- Fechas de negocio en `date` e instantes en `timestamptz` (D-008).
- Las tablas multi-tenant llevan `organization_id` y, cuando aplica, `business_id`, **también en las tablas hijas** (desnormalizado a propósito). Así las políticas RLS no dependen de joins, y un trigger comprueba que coincidan con los del padre.
- Las claves foráneas compuestas `(business_id, id)` impiden mezclar negocios por error: por ejemplo, una asignación no puede unir un pago del negocio A con una factura del B.
- Los nombres de tablas y columnas están en inglés y los mensajes en español (D-025).

---

## 1. Organización, usuarios y permisos

| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `organizations` | name, reporting_currency → currencies, timezone (por defecto `America/Tegucigalpa`), revenue_recognition (`service_period` \| `issue_date`, P3), settings jsonb | — |
| `profiles` | id → auth.users (PK), full_name, avatar_path, locale (por defecto `es-HN`), timezone | Un perfil por usuario |
| `roles` | key (`owner`, `finance_manager`, `team_member`, `client_viewer`), name, scope (`organization` \| `business` \| `client`), is_system | key único. Sembrada por migración |
| `permissions` | key (por ejemplo `payments.record`), description | key único. Sembrada |
| `role_permissions` | role_id, permission_id | PK compuesta. Sembrada |
| `memberships` | organization_id, user_id, role_id, status (`active` \| `suspended`) | `unique (organization_id, user_id)`. Solo `owner` con alcance de organización |
| `business_members` | organization_id, business_id, user_id, role_id, status, extra_permissions text[] | `unique (business_id, user_id)`. Rol `finance_manager` o `team_member`. `extra_permissions` sirve para conceder permisos sueltos, como anular (D-016) |
| `client_users` | organization_id, client_id, user_id, access_status (`active` \| `revoked`), created_by | `unique (client_id, user_id)`. No da acceso a los clientes finales de una agencia |
| `invitations` | organization_id, email, role_id, business_ids uuid[] **o** client_id (nunca los dos: `invitations_target`), token_hash bytea, expires_at, accepted_at, revoked_at, invited_by | Token con hash. Caduca a las 72 h por defecto |

Ayudantes en el esquema `private` (no expuesto, `SECURITY DEFINER`, `stable`):
- `private.org_ids()`: organizaciones del usuario.
- `private.business_ids(permiso text)`: negocios en los que el usuario tiene ese permiso. El Owner los tiene todos los de su organización.
- `private.has_permission(business_id, permiso) → boolean` y `private.require_permission(...)`, que lanza el error `No tienes permiso para …`.
- `private.portal_client_ids()`: clientes con acceso activo de quien tiene la sesión. `private.portal_invoices()` parte de ella: emitidas y anuladas, sin borradores.

## 2. Negocios y catálogos

| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `businesses` | organization_id, name, slug, kind, legal_name, tax_id, address, email, phone, logo_path, accent, base_currency, invoice_prefix, default_due_days, default_terms, payment_instructions jsonb, settings jsonb, active | `unique (organization_id, slug)`. `invoice_prefix ~ '^[A-Z]{2,6}$'` |
| `invoice_sequences` | business_id (PK), prefix, next_number | `next_number > 0`. Solo la cambian `issue_invoice()` y el Owner, con auditoría |
| `currencies` | code char(3) PK (ISO 4217), name, symbol, decimal_places, active | Sembrada con USD, HNL, EUR y MXN |
| `exchange_rates` | base, quote → currencies, rate, effective_date, source (`provider:<nombre>` \| `manual`), fetched_at, created_by, overrides_id → exchange_rates, note | `rate > 0`, `base <> quote`. **Solo inserción**: sin permisos de `update` ni `delete` |
| `services` | organization_id, business_id, name, category, unit, default_price, currency, description, active | `unique (business_id, lower(name))` |
| `tax_rates` | organization_id, business_id, name, rate (porcentaje), active | `rate between 0 and 100` |
| `payment_methods` | organization_id, business_id, name, kind (`bank_transfer`, `cash`, `paypal`, `binance`, `card`, `other`), active, sort_order | Nombre único por negocio sin distinguir mayúsculas. Cada negocio nuevo trae Transferencia bancaria, Efectivo, PayPal y Binance (Fase 4). Se desactivan, no se borran |
| `expense_categories` | organization_id, business_id, name, cost_type (`direct` \| `general`), system_key (`payment_fees`), active, sort_order | Nombre único por negocio. Sembradas: Colaboradores y freelancers, Producción (directas); Software y suscripciones, Equipo, Publicidad y marketing, Oficina y servicios, Impuestos y trámites, Comisiones de cobro (`payment_fees`, no se desactiva), Otros (Fase 5) |
| `vendors` | organization_id, business_id, name, tax_id, email, phone, notes, active | Nombre único por negocio sin distinguir mayúsculas; correo con formato válido (Fase 5) |

## 3. Clientes

| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `clients` | organization_id, name, client_type (`person` \| `company` \| `agency`), email, phone, country (ISO 3166-1), address, tax_id, notes, status (`active` \| `archived`), legacy_ref | `unique (organization_id, lower(btrim(name)))`. Validación del correo. **Implementado** |
| `business_clients` | organization_id, business_id, client_id | PK `(business_id, client_id)` (D-005) |
| `agency_clients` | organization_id, agency_id → clients, end_client_id → clients, status | PK `(agency_id, end_client_id)`. `agency_id <> end_client_id`. Un trigger exige que `agency_id` sea de tipo `agency` y que el cliente final no lo sea |

## 4. Facturación

### `invoices`
| Columna | Tipo y regla |
|---|---|
| organization_id, business_id | FK. `unique (business_id, id)` para las FK compuestas |
| client_id | Cliente facturado (la agencia, si aplica). Debe estar en `business_clients` |
| invoice_number | `text`, nulo mientras sea borrador. Único por negocio, salvo copias de una importación deshecha (D-006, D-069) |
| import_batch_id, import_reverted_at | Lote que la trajo y cuándo se deshizo. También en `payments` y `expenses` |
| status | `draft` \| `issued` \| `void` (D-010) |
| currency | FK a currencies |
| issue_date, due_date | `date`. `due_date >= issue_date`. Obligatorias al emitir; una factura importada puede no tener vencimiento |
| service_period_start, service_period_end | `date`. `end >= start` |
| invoice_discount | Importe de descuento sobre la factura, `>= 0` |
| subtotal, discount_total, tax_total, total | Los calculan **solo** las funciones. Un trigger rechaza cualquier escritura que no venga de ellas |
| notes, terms, internal_notes | `internal_notes` nunca sale en el portal, el enlace ni el PDF |
| issued_at, issued_by, voided_at, voided_by, void_reason | `void_reason` es obligatorio si `status = 'void'` |
| current_snapshot_id | FK a `invoice_snapshots` |

### `invoice_items`
| Columna | Tipo y regla |
|---|---|
| organization_id, business_id, invoice_id | FK compuesta `(business_id, invoice_id)` |
| end_client_id | Opcional. Si se indica, debe existir `agency_clients (client_id de la factura, end_client_id)` |
| service_id | Opcional, del mismo negocio |
| item_type | `service` \| `expense_reimbursement` \| `other` |
| description | Texto histórico de la línea: se copia del servicio y no cambia aunque el servicio cambie después |
| quantity | `> 0` |
| unit_price | `>= 0` |
| line_discount | `>= 0` y `<= quantity × unit_price` |
| line_total | Calculado por la función: `round(quantity × unit_price − line_discount, decimales)` |
| drive_url | `check (drive_url ~* '^https://')`. Validación adicional con Zod. Se guarda tal cual |
| notes, sort_order | `unique (invoice_id, sort_order)` |

Las líneas solo se pueden modificar mientras la factura es `draft`. Un trigger lo impide en cualquier otro estado.

| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `invoice_taxes` | invoice_id, tax_rate_id, name_snapshot, rate_snapshot, base_amount, amount | Se calcula al guardar el borrador y se congela al emitir |
| `invoice_snapshots` | organization_id, business_id, invoice_id, version, payload jsonb, content_sha256, created_by | `unique (invoice_id, version)`. Solo inserción |
| `document_versions` | invoice_id, snapshot_id, kind (`pdf` \| `png`), storage_path, sha256, size_bytes, created_by | Solo inserción |
| `public_invoice_links` | organization_id, business_id, invoice_id, token_hash bytea, expires_at, revoked_at, revoked_by, last_accessed_at, access_count, created_by | `unique (token_hash)` (D-018) |

> Migración 20: `invoice_activity` (invoice_id, kind, channel, recipient, status, subject, provider_id, error, idempotency_key, created_by, finished_at): descargas, mensajes y envíos de una factura. No se edita: un correo en proceso se resuelve una sola vez. `businesses.settings.messages` guarda las plantillas que el negocio cambió.

> Migración 9: `invoices.contract_number`; `invoice_items.service_period_start/end` (período propio de la línea); `business_clients.payment_terms` y `contract_number` (solo por `get_client_billing`); `document_versions.render_key` (un archivo por plantilla e importe cobrado).

## 5. Pagos y gastos

### `payments`
| Columna | Tipo y regla |
|---|---|
| organization_id, business_id, client_id | El cliente que paga |
| amount, currency | Importe recibido, en su moneda original. `amount > 0` |
| payment_date | Fecha real de recepción. `<= hoy`. Nula solo en un cobro importado sin fecha (D-068) |
| method_id | Del mismo negocio |
| reference, notes, receipt_path | `receipt_path` apunta al bucket privado `receipts` |
| status | `confirmed` \| `void`. Anularlo exige motivo y revierte sus asignaciones |
| idempotency_key | `unique (business_id, idempotency_key)` |
| voided_at, voided_by, void_reason | — |

### `payment_allocations`
| Columna | Tipo y regla |
|---|---|
| organization_id, business_id | Iguales a los del pago **y** a los de la factura (FK compuestas) |
| payment_id, invoice_id | — |
| amount_from_payment | En la moneda del pago, `> 0` |
| amount_applied | En la moneda de la factura, `> 0` |
| exchange_rate_id, rate_used | Obligatorios si las monedas difieren. Si coinciden, deben ser nulos y los dos importes iguales (D-009) |
| status | `active` \| `reversed`. `reversed_at`, `reversed_by`, `reverse_reason` |

Invariantes, comprobadas en la función con bloqueo `for update` y con un trigger diferido como segunda defensa:
- Suma de `amount_from_payment` activos de un pago ≤ `payments.amount`.
- Suma de `amount_applied` activos de una factura ≤ `invoices.total`.
- Solo se asigna a facturas `issued`.

Además:
- El cobro solo se asigna a facturas emitidas **del mismo negocio y del mismo cliente** (Fase 4).
- `rate_used` significa «1 unidad de la moneda del cobro = `rate_used` de la moneda de la factura». Una tasa manual (permiso `fx.override`) crea antes una fila `exchange_rates` de origen manual en la fecha del cobro, así cada asignación apunta a una tasa registrada.
- Bloqueos en orden fijo (cobro y luego facturas por id) para que dos repartos simultáneos no se crucen.
- Lo no asignado es saldo a favor del cliente; se aplica después desde el cobro o desde Conciliación.
- Cobros y asignaciones no se borran ni se editan fuera de las funciones (trigger `guard`).

### Comprobantes (bucket privado `receipts`)
Ruta `<business_id>/<payments|expenses>/<uuid>.<pdf|png|jpg|webp>`, límite de 5 MB en el bucket y 4 MB en la app. Las políticas de Storage llaman a `private.receipt_allowed(nombre, escribir)`: leer exige ver cobros o gastos del negocio; subir exige poder registrarlos. La app sube por `POST /receipts` (comprueba el tipo por los primeros bytes) y abre por `GET /receipts/[kind]/[id]` con una URL firmada de 60 s.

### Gastos
| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `expenses` | organization_id, business_id, vendor_id, category_id, cost_type (se copia de la categoría y puede cambiarse), client_id (gasto directo de un cliente), description, amount, currency, expense_date, due_date, status (`pending_review` \| `active` \| `void`), receipt_path, recurrence_id, related_payment_id (comisión de cobro, D-031), notes, idempotency_key, reviewed_*, void_* | `amount > 0`, `due_date >= expense_date`. Un gasto por recurrencia y fecha (índice único). El estado mostrado se deriva: Por revisar, Pendiente, Parcial, Pagado, Anulado |
| `expense_disbursements` | organization_id, business_id, expense_id, amount, currency, amount_applied (en la moneda del gasto), exchange_rate_id, rate_used (D-057), payment_date (`<= hoy`), method_id, reference, receipt_path, status (`confirmed` \| `void`), idempotency_key, void_* | Suma confirmada ≤ `expenses.amount` (en la función con bloqueo y con trigger diferido, X13). Solo se desembolsa un gasto `active` |
| `recurring_expenses` | organization_id, business_id, vendor_id, category_id, cost_type, client_id, description, amount, currency, frequency (`weekly`, `monthly`, `quarterly`, `yearly`), next_run_date, end_date, status (`active` \| `paused`), last_generated_id, notes | Columnas explícitas en lugar de plantilla jsonb. «Generar» crea gastos `pending_review` hasta hoy, sin duplicar y **sin desembolsos** |

- Un gasto con desembolsos confirmados no se anula: primero se anulan sus pagos. Tampoco baja de lo pagado ni cambia de moneda.
- Devengado por `expense_date`; caja por `payment_date` del desembolso. `pending_review` no cuenta en ningún total.
- `recurring_invoices` sigue prevista para una fase posterior.

## 6. Transversales

| Tabla | Columnas principales | Notas |
|---|---|---|
| `audit_logs` | organization_id, business_id, actor_user_id, action, entity_type, entity_id, old_values jsonb, new_values jsonb, reason, request_id, created_at | Solo inserción, escrita por triggers (D-022). Índice `(organization_id, created_at desc)` |
| `notifications` | user_id, type, payload jsonb, read_at | Sin fecha |
| `private.idempotency_keys` | user_id, key uuid, operation, request_sha256, result jsonb, created_at | PK `(user_id, key)`. Se limpia a los 30 días |
| `private.rate_limits` | bucket, window_start, count | Enlace público, exportaciones e invitaciones |
| `import_batches` / `import_rows` | Lote (origen, estado, conteos, comparación con el origen) y cada fila: `original` tal como venía, `data` asignada, resultado, motivo y entidad creada | Migración 15. Lectura con `import.run`; sin borrado |

### Índices iniciales
`organization_id` y `business_id` en todas las tablas multi-tenant · `invoices (business_id, status, issue_date desc)` · `invoices (business_id, due_date) where status = 'issued'` · `invoices (client_id)` · `invoice_items (invoice_id, sort_order)` · `invoice_items (end_client_id)` · `payments (business_id, payment_date desc)` · `payment_allocations (invoice_id) where status = 'active'` · `payment_allocations (payment_id) where status = 'active'` · `expenses (business_id, expense_date desc)` · `expense_disbursements (expense_id)` y `(business_id, payment_date desc)` · `exchange_rates (base, quote, effective_date desc)`. Se revisarán con `EXPLAIN ANALYZE` en la Fase 9.

## 7. Vistas derivadas (`security_invoker = on`)

> **Implementado hasta la Fase 5:** ninguna de estas vistas existe. Los saldos se calculan en funciones privadas (`private.invoice_applied`, `private.payment_allocated`, `private.expense_disbursed`, `private.expense_state`) y salen por las RPC de lectura, igual que los entregables (D-042). La lista siguiente es el diseño original; `v_cash_movements` se revisará en la Fase 7.

- `v_invoice_balances`: total, aplicado (asignaciones activas), saldo, porcentaje pagado, estado mostrado, `is_overdue`, fecha del último cobro.
- `v_payment_balances`: importe, asignado, no asignado.
- `v_expense_balances`: importe, desembolsado, pendiente, estado mostrado.
- `v_cash_movements`: unión de cobros (entrada) y desembolsos (salida) confirmados. Alimenta la tabla «Transacciones recientes» y el flujo de caja.

## 8. Funciones transaccionales (API RPC)

Todas validan el permiso, bloquean lo que modifican, escriben la auditoría y devuelven `jsonb`. Las marcadas con † aceptan `idempotency_key`.

| Función | Hace |
|---|---|
| `save_invoice_draft(p)` | Crea o actualiza una factura y sus líneas. Recalcula los totales desde las líneas e ignora cualquier total que envíe el navegador. En una emitida pide además `invoices.void`, conserva número, cliente, moneda y cobros, y guarda una versión nueva del documento (D-104) |
| `delete_invoice_draft(id)` | Solo borradores, con auditoría |
| `issue_invoice(id)` † | Valida líneas, fechas, moneda, cliente final y totales. Asigna el número de la secuencia. Pasa a `issued`. Crea el snapshot. Todo en una transacción |
| `void_invoice(id, reason)` † | Exige que no queden asignaciones activas (hay que revertirlas antes). Conserva el número y el snapshot |
| `record_payment(p)` † | Crea el pago y, si las trae, sus asignaciones |
| `allocate_payment(payment_id, allocations[])` † | Asigna lo no asignado de un pago a una o varias facturas |
| `reverse_allocation(id, reason)` † | Marca la asignación como `reversed` |
| `void_payment(id, reason)` † | Revierte todas sus asignaciones y anula el pago |
| `record_expense(p)` † | Crea el gasto y, si viene pagado, su desembolso en la misma transacción. Con `related_payment_id` registra la comisión de un cobro |
| `update_expense(p)`, `confirm_expense(id)` y `void_expense(id, reason)` † | Editar respeta lo ya pagado; confirmar pasa un gasto `pending_review` a `active`; anular exige que no queden desembolsos |
| `save_vendor`, `save_expense_category`, `save_recurring_expense`, `generate_recurring_expenses` | Catálogos de gastos y recurrencias |
| `save_payment_method`, `get_payment_options`, `list_open_invoices`, `list_payments`, `get_payment`, `list_expenses`, `get_expense`, `get_expense_options`, `list_recurring_expenses` | Lecturas y catálogos de las pantallas de Pagos y Gastos |
| `record_expense_disbursement(p)` † y `void_disbursement(id, reason)` † | — |
| `create_public_link(invoice_id, expires_at)` / `revoke_public_link(id)` | Devuelve el token en claro **una sola vez** |
| `list_invoice_activity(invoice)`, `log_invoice_activity(p)` | Historial de compartir (D-093). Anotar una descarga pide `documents.download`; lo demás, `invoices.share_public` |
| `start_invoice_email(p)` † | Reserva un envío: factura emitida, destinatario válido, sin otro en curso y con confirmación si ya se envió a esa dirección |
| `finish_invoice_email(id, provider_id, error)` | Solo `service_role`: anota lo que respondió el proveedor |
| `save_invoice_messages(p)` | Plantillas del negocio. Exige `business.settings` |
| `public_invoice_by_token(token, ip)` | Solo `service_role` (la llama el servidor, D-041). Devuelve el snapshot con campos públicos y el saldo actual |
| `get_invoice_balance(id)` | Saldo derivado de las asignaciones activas |
| `get_dashboard_metrics(p)` | Negocio o consolidado, período, moneda de visualización. Devuelve los KPI, la comparación y las advertencias de conversión |
| `get_cashflow_series(p)`, `get_expense_breakdown(p)`, `get_aging(p)` | Agregados para los gráficos |
| `portal_list_invoices(p)`, `portal_list_payments(p)`, `portal_invoice(id)` | Solo lo de los clientes de `client_users` del usuario, con una lista cerrada de campos (D-061) |
| `list_client_access(client)`, `invite_client_user(p)`, `set_client_access(p)` | Administrar quién entra al portal de un cliente. Exigen `members.manage` |
| `run_import(p)` †, `list_imports(org)`, `get_import(id)`, `revert_import(p)` † | Importar con vista previa, consultar y deshacer (D-067 a D-069). Exigen `import.run` |
| `list_invoices(p)`, `list_years(org)` | Facturas por emisión, servicio, vencimiento o pago, agrupadas por mes con sus totales (D-080) |
| `get_generated(p)`, `get_trend(p)` | Ingresos por cliente en cada base, y serie mensual de generado, facturado, cobrado y gastos (D-079, D-081) |
| `list_movements(p)` | Cobros y pagos de gastos con origen, moneda y tasa (D-082) |
| `get_export(p)` | Filas de cada exportación. Exige `analytics.export` (D-083) |
| `list_deliverables(p)` | Trabajo sin importes; admite cliente y solo líneas con enlace |
| `set_exchange_rate(p)` | Inserta una tasa manual o sobrescrita (nunca modifica una existente) |

## 9. Políticas RLS (patrón)

```sql
-- lectura por negocio y permiso
create policy read_invoices on public.invoices for select to authenticated
  using (business_id in (select private.business_ids('invoices.read_amounts')));
-- sin políticas de insert, update ni delete: las escrituras van por funciones (D-003)
revoke insert, update, delete on public.invoices from authenticated, anon;
```

- El Team Member no tiene `invoices.read_amounts`: lee las líneas con `list_deliverables`, que no expone importes (D-042).
- El portal no tiene políticas sobre tablas: solo ejecuta las funciones `portal_*`. La de `client_users` es para el propietario.
- Storage: el bucket `receipts` permite leer y escribir si `private.has_permission` se cumple para el negocio del primer segmento de la ruta. Los documentos se sirven con URLs firmadas de 60 a 300 segundos.

## 10. Relaciones clave (resumen)

```
organizations 1─N businesses 1─N services · tax_rates · payment_methods · expense_categories · vendors
organizations 1─N clients N─N businesses (business_clients)
clients(agency) 1─N agency_clients N─1 clients(cliente final)
businesses 1─N invoices 1─N invoice_items N─1 clients (end_client_id, opcional)
invoices 1─N invoice_snapshots 1─N document_versions ; invoices 1─N public_invoice_links
businesses 1─N payments 1─N payment_allocations N─1 invoices
businesses 1─N expenses 1─N expense_disbursements
exchange_rates ← payment_allocations (cuando las monedas difieren)
```
