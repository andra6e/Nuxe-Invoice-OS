# Mapa de arquitectura (estado real del código)

Actualizado: 2026-12-26 (Fases 4 y 5 entregadas; migraciones 1 a 8 aplicadas en staging). Describe **lo que existe**. El diseño objetivo está en [`../ARCHITECTURE.md`](../ARCHITECTURE.md) y el esquema en [`../DATABASE.md`](../DATABASE.md). Los números del grafo (nodos, comunidades) viven en `graphify-out/GRAPH_REPORT.md` y no se copian aquí.

## 1. Capas

```
Componentes cliente (src/components)
  │ Server Actions
  ▼
src/server/actions/*      Páginas (src/app) ── src/server/queries.ts, session.ts
  │                              │
  └──────────── src/lib/supabase/server.ts (sesión del usuario) ──┐
                src/lib/supabase/admin.ts  (clave secreta: invitaciones, enlace público, archivos)
                                                                  ▼
                     Supabase: RPC SECURITY DEFINER · RLS · triggers
```

`src/proxy.ts` → `src/lib/supabase/proxy.ts` renueva la sesión, pone la política de contenido (`lib/csp.ts`) y redirige a `/login`. No es la barrera de seguridad: la barrera es SQL.

## 2. Módulos

| Módulo | Pantallas | Componentes | Servidor | Tablas principales | Fase |
|---|---|---|---|---|---|
| Acceso | `(auth)/*`, `auth/callback` | `auth/*` | `actions/auth.ts`, `actions/invitations.ts`, `invitations.ts` | `invitations`, `memberships`, `profiles` | 1 |
| Sesión y shell | `(app)/layout.tsx` | `shell/*` | `session.ts`, `actions/context.ts` | `organizations`, `businesses`, `role_permissions` | 1 |
| Resumen | `overview` | `dashboard/{kpi-card,financial-flow,client-share,recent-movements}`, `analytics/report-parts`, `charts/{trend-chart,donut}` | `queries.ts`, `report-params.ts`, `actions/movements.ts`, `lib/{figures,movements,donut}.ts` | por `get_analytics`: facturas, cobros y gastos; `exchange_rates`, `memberships` | 1, 7 |
| Analítica | `analytics`, `analytics/{financial,receivables,detail,export}` | `analytics/{report-parts,client-breakdown,report-filters,tabs,print-button}`, `charts/{chart-panel,view-toggle,trend-chart,share-chart,donut,bar-list,columns,sparkline,palette}`, `lib/use-view.ts` | `queries.ts`, `report-params.ts`, `lib/{analytics,chart,csv,period}.ts` | por `private.money_ops` y `private.open_items`: facturas, cobros y gastos | 7 |
| Movimientos | `movements`; pestañas con `payments` y `payments/reconcile` | `movements/{movement-table,money-tabs}` | `queries.ts` | por `private.movements`: cobros y pagos de gastos | Rediseño |
| Exportaciones | `analytics/exports`, `analytics/exports/file` | `analytics/export-list` | `lib/{exports,xlsx,csv}.ts` | por `get_export` | Rediseño |
| Negocios | `businesses`, `businesses/[slug]/settings` | `businesses/*` | `actions/businesses.ts` | `businesses` | 1 |
| Ajustes | `settings/*` | `settings/*` | `actions/{settings,members,currencies}.ts` | `organizations`, `profiles`, `memberships`, `business_members`, `invitations`, `exchange_rates`, `currencies` | 1 |
| Clientes | `clients`, `clients/[id]` | `clients/*` | `actions/clients.ts` | `clients`, `business_clients`, `agency_clients` | 2 |
| Servicios | `services` | `services/*` | `actions/services.ts` | `services` | 2 |
| Facturas | `invoices/*`, `deliverables`, `businesses/[slug]/settings` | `invoices/*` (`invoice-table`: meses; `invoice-quick`: edición en la tabla y la vista; `invoice-lines`: editor de líneas), `lib/{quick-edit,invoice-dates}.ts`, `businesses/billing-settings`, `clients/client-invoices` | `actions/invoices.ts`, `queries.ts` | `invoices`, `invoice_items`, `invoice_taxes`, `invoice_sequences`, `invoice_snapshots`, `tax_rates` | 3 |
| Documentos y enlace público | `f/[token]`, `*/document` | `invoices/invoice-frame` | `render-document.ts`, `invoice-files.ts`, `public-invoice.ts`, `lib/invoice-document.ts` | `document_versions`, `public_invoice_links`, bucket `documents` | 3 |
| Pagos | `payments`, `payments/new`, `payments/[id]`, `payments/reconcile`; panel en `invoices/[id]` | `payments/*` (`payment-form`, `allocation-editor`, `payment-actions`, `payment-status`), `businesses/finance-settings` | `actions/payments.ts`, `queries.ts`, `lib/payment-calc.ts` | `payments`, `payment_allocations`, `payment_methods`, `exchange_rates` (tasa manual) | 4 |
| Gastos | `expenses`, `expenses/new`, `expenses/[id]`, `expenses/[id]/edit`, `expenses/vendors`, `expenses/recurring` | `expenses/*` (`expense-form`, `expense-actions`, `expense-status`, `vendors-manager`, `recurring-manager`, `generate-button`), `businesses/finance-settings` | `actions/expenses.ts`, `queries.ts` | `expenses`, `expense_disbursements`, `expense_categories`, `vendors`, `recurring_expenses` | 5 |
| Comprobantes | `receipts` (POST), `receipts/[kind]/[id]` (GET) | `forms/receipt-input` | `lib/receipts.ts` | bucket `receipts` (políticas con `private.receipt_allowed`) | 4–5 |
| Monedas y reportes | `analytics/currencies`, `settings/currencies` | `analytics/report-filters`, `forms/rate-field`, `settings/rates-manager` | `queries.ts`, `actions/currencies.ts`, `lib/{analytics,period,rates}.ts` | `exchange_rates` y, por `private.money_ops`, facturas, cobros y gastos | 6 |
| Portal | `portal`, `portal/{payments,cuenta}`, `portal/invoices/[id]{,/document}`; panel en `clients/[id]` | `portal/*`, `clients/client-access`, `settings/invite-link`, `invoices/invoice-frame` | `portal.ts`, `actions/members.ts`, `session.ts` (`requirePortal`), `lib/portal.ts` | `client_users`, `invitations`; por `portal_*`: facturas y cobros | 8 |
| Auditoría | `settings/audit` | `forms/url-filters` | `queries.ts`, `lib/audit.ts` | `audit_logs` | 9 |
| Protección y PWA | `manifest.ts`, `global-error.tsx`, `public/{sw.js,offline.html}` | `shell/pwa-register`, `auth/private-data-cleaner` | `rate-limit.ts`, `client-ip.ts`, `lib/csp.ts`, `lib/supabase/cookies.ts` | `private.rate_limits` | 9 |
| Importación | `settings/import`, `settings/import/[id]` | `import/{import-wizard,import-report,import-actions}` | `actions/imports.ts`, `queries.ts`, `lib/import.ts`; `scripts/{v1-export.sql,notion-lines.mjs}` | `import_batches`, `import_rows`; escribe en clientes, facturas, cobros y gastos | 10 |
| App iOS | `.well-known/apple-app-site-association` | `shell/native-bridge` | `lib/native.ts`; proyecto en `mobile/` | — | 11 |
| Mantenimiento | — | — | `scripts/{backup,restore,clean-receipts,benchmark-db}.mjs` | todas (`export_data`) | 9 |
| Compartido | — | `ui/*` (incluye `ui/metric`), `forms/*` (incluye `use-run`, `url-filters`) | `server/errors.ts`, `server/types.ts`, `lib/*` | — | 1–5 |

## 3. Puente aplicación → base de datos

El grafo de Graphify **no detecta** las llamadas `.rpc()` (son texto, no un import). Esta tabla es ese puente y **se actualiza en cada fase**. En el grafo, cada par es una arista `shares_data_with` (Graphify descarta las `references` entre lenguajes). Verificada con una búsqueda en `src/` el 2026-12-25.

| Función de la app | Archivo | RPC SQL | Permiso que exige la base | Tablas que escribe |
|---|---|---|---|---|
| `getMe` | `src/server/session.ts` | `public.me` | sesión | — |
| `updateProfile` | `src/server/actions/settings.ts` | `public.update_profile` | sesión (perfil propio) | `profiles` |
| `setTheme` | `src/server/actions/context.ts` | `public.update_profile` | sesión | `profiles` |
| `acceptWithNewAccount` | `src/server/actions/invitations.ts` | `public.update_profile` | sesión | `profiles` |
| `updateOrganization` | `src/server/actions/settings.ts` | `public.update_organization` | `org.manage` | `organizations` |
| `createBusiness`, `updateBusiness` | `src/server/actions/businesses.ts` | `public.save_business` | `business.create` (alta), `business.settings` (edición) | `businesses` |
| `getMembers` | `src/server/queries.ts` | `public.list_members` | `members.manage` | — |
| `createInvitation` | `src/server/actions/members.ts` | `public.create_invitation` | `members.manage` | `invitations` |
| `revokeInvitation` | `src/server/actions/members.ts` | `public.revoke_invitation` | `members.manage` | `invitations` |
| `updateMemberAccess` | `src/server/actions/members.ts` | `public.update_member_access` | `members.manage` | `memberships`, `business_members` |
| `getInvitationPreview` | `src/server/invitations.ts` | `public.invitation_preview` | solo `service_role` | — |
| `accept` (interna; la usan `acceptWithNewAccount`, `acceptWithExistingAccount` y `acceptAsCurrentUser`) | `src/server/actions/invitations.ts` | `public.accept_invitation` | sesión con el correo invitado | `memberships`, `business_members`, `invitations` |
| `setExchangeRate` | `src/server/actions/currencies.ts` | `public.set_exchange_rate` | `fx.override` | `exchange_rates` |
| `listClients` | `src/server/queries.ts` | `public.list_clients` | visibilidad por negocio | — |
| `getClient` | `src/server/queries.ts` | `public.get_client` | visibilidad por negocio | — |
| `createClientRecord`, `updateClientRecord`, `setClientStatus` | `src/server/actions/clients.ts` | `public.save_client` | `clients.write` | `clients`, `business_clients` |
| `linkEndClient`, `createEndClient`, `setEndClientLinkStatus` | `src/server/actions/clients.ts` | `public.set_agency_link` (con `new_client`, también crea la ficha) | `clients.write` sobre la agencia | `agency_clients`, `business_clients`, `clients` |
| `listServices` | `src/server/queries.ts` | `public.list_services` | `services.read_basic` (precios con `services.read`) | — |
| `createService`, `updateService`, `setServiceActive` | `src/server/actions/services.ts` | `public.save_service` | `services.write` (precio también `services.read`) | `services` |
| `listInvoices` | `src/server/queries.ts` | `public.list_invoices` | `invoices.read` + `invoices.read_amounts` | — |
| `getInvoice` | `src/server/queries.ts` | `public.get_invoice` | `invoices.read` + `invoices.read_amounts` | — |
| `getInvoiceOptions` | `src/server/queries.ts` | `public.get_invoice_options` | `invoices.write_draft` | — |
| `listDeliverables` | `src/server/queries.ts` | `public.list_deliverables` | `invoices.read_deliverables` | — |
| `saveInvoiceDraft` | `src/server/actions/invoices.ts` | `public.save_invoice_draft` | `invoices.write_draft`; en una emitida, también `invoices.void` | `invoices`, `invoice_items`, `invoice_taxes`, `invoice_snapshots` |
| `issueInvoice` | `src/server/actions/invoices.ts` | `public.issue_invoice` | `invoices.issue` | `invoices`, `invoice_sequences`, `invoice_snapshots` |
| `editInvoice` | `src/server/actions/invoices.ts` | `public.edit_invoice` | según el campo: `invoices.write_draft`, `invoices.issue`, `invoices.void`, `payments.record` | `invoices`, `invoice_items`, `invoice_snapshots`, `payments`, `payment_allocations` |
| `deleteInvoiceDraft` | `src/server/actions/invoices.ts` | `public.delete_invoice_draft` | `invoices.delete_draft` | `invoices`, `invoice_items`, `invoice_taxes` |
| `createInvoiceLink` | `src/server/actions/invoices.ts` | `public.create_public_link` | `invoices.share_public` | `public_invoice_links` |
| `revokeInvoiceLink` | `src/server/actions/invoices.ts` | `public.revoke_public_link` | `invoices.share_public` | `public_invoice_links` |
| `logInvoiceActivity` | `src/server/actions/sharing.ts` | `public.log_invoice_activity` | `invoices.share_public` (descargas: `documents.download`) | `invoice_activity` |
| `sendInvoiceEmail` | `src/server/actions/sharing.ts` | `public.start_invoice_email`, `public.finish_invoice_email` (servidor) | `invoices.share_public` | `invoice_activity` |
| `saveInvoiceMessages` | `src/server/actions/sharing.ts` | `public.save_invoice_messages` | `business.settings` | `businesses` |
| `listInvoiceActivity` | `src/server/queries.ts` | `public.list_invoice_activity` | `invoices.read_amounts` | `invoice_activity` |
| `saveClientContact` | `src/server/actions/clients.ts` | `public.save_client` | `clients.write` | `clients` |
| `saveTaxRate` | `src/server/actions/invoices.ts` | `public.save_tax_rate` | `business.settings` | `tax_rates` |
| `setInvoiceSequence` | `src/server/actions/invoices.ts` | `public.set_invoice_sequence` | `invoice_sequence.manage` | `invoice_sequences`, `audit_logs` |
| `openPublicInvoice` | `src/server/public-invoice.ts` | `public.public_invoice_by_token` | solo `service_role` | `public_invoice_links` |
| `listPayments` | `src/server/queries.ts` | `public.list_payments` | `payments.read` | — |
| `getPayment` | `src/server/queries.ts` | `public.get_payment` | `payments.read` | — |
| `getPaymentOptions` | `src/server/queries.ts` | `public.get_payment_options` | `payments.record` (o `payments.allocate`) | — |
| `listOpenInvoices` (la usa `loadOpenInvoices`) | `src/server/queries.ts` | `public.list_open_invoices` | `payments.allocate` | — |
| `recordPayment` | `src/server/actions/payments.ts` | `public.record_payment` | `payments.record` (+ `payments.allocate`, `fx.override` si hay tasa manual) | `payments`, `payment_allocations`, `exchange_rates` |
| `allocatePayment` | `src/server/actions/payments.ts` | `public.allocate_payment` | `payments.allocate` | `payment_allocations`, `exchange_rates` |
| `reverseAllocation` | `src/server/actions/payments.ts` | `public.reverse_allocation` | `payments.reverse_allocation` | `payment_allocations` |
| `voidPayment` | `src/server/actions/payments.ts` | `public.void_payment` | `payments.void` | `payments`, `payment_allocations` |
| `recordPaymentFee` | `src/server/actions/payments.ts` | `public.record_expense` (con `related_payment_id`) | `expenses.write` (+ `expenses.disburse`) | `expenses`, `expense_disbursements` |
| `savePaymentMethod` | `src/server/actions/payments.ts` | `public.save_payment_method` | `business.settings` | `payment_methods` |
| `listExpenses` | `src/server/queries.ts` | `public.list_expenses` | `expenses.read` | — |
| `getExpense` | `src/server/queries.ts` | `public.get_expense` | `expenses.read` | — |
| `getExpenseOptions` | `src/server/queries.ts` | `public.get_expense_options` | `expenses.read` (devuelve qué puede escribir o pagar) | — |
| `listRecurringExpenses` | `src/server/queries.ts` | `public.list_recurring_expenses` | `expenses.read` | — |
| `recordExpense` | `src/server/actions/expenses.ts` | `public.record_expense` | `expenses.write` (+ `expenses.disburse` si viene pagado) | `expenses`, `expense_disbursements` |
| `updateExpense` | `src/server/actions/expenses.ts` | `public.update_expense` | `expenses.write` | `expenses` |
| `confirmExpense` | `src/server/actions/expenses.ts` | `public.confirm_expense` | `expenses.write` | `expenses` |
| `voidExpense` | `src/server/actions/expenses.ts` | `public.void_expense` | `expenses.void` | `expenses` |
| `recordDisbursement` | `src/server/actions/expenses.ts` | `public.record_expense_disbursement` | `expenses.disburse` | `expense_disbursements` |
| `voidDisbursement` | `src/server/actions/expenses.ts` | `public.void_disbursement` | `expenses.void` | `expense_disbursements` |
| `saveVendor` | `src/server/actions/expenses.ts` | `public.save_vendor` | `expenses.write` | `vendors` |
| `saveExpenseCategory` | `src/server/actions/expenses.ts` | `public.save_expense_category` | `business.settings` | `expense_categories` |
| `saveRecurringExpense` | `src/server/actions/expenses.ts` | `public.save_recurring_expense` | `expenses.write` | `recurring_expenses` |
| `generateRecurringExpenses` | `src/server/actions/expenses.ts` | `public.generate_recurring_expenses` | `expenses.write` en cada negocio | `expenses`, `recurring_expenses` |
| `getClientBilling` | `src/server/queries.ts` | `public.get_client_billing` | `clients.read` | — |
| `saveClientBilling` | `src/server/actions/clients.ts` | `public.save_client_billing` | `clients.write` | `business_clients` |
| `getFxReport` | `src/server/queries.ts` | `public.get_fx_report` | `analytics.read` | — |
| `getAnalytics` | `src/server/queries.ts` | `public.get_analytics` | `analytics.read` | — |
| `getGenerated` | `src/server/queries.ts` | `public.get_generated` | `analytics.read` | — |
| `getTrend` | `src/server/queries.ts` | `public.get_trend` | `analytics.read` | — |
| `getYears` | `src/server/queries.ts` | `public.list_years` | sesión (solo negocios visibles) | — |
| `listMovements` | `src/server/queries.ts` | `public.list_movements` | `payments.read` o `expenses.read` | — |
| `getExport` | `src/server/queries.ts` | `public.get_export` | `analytics.export` | — |
| `getDebtors` | `src/server/queries.ts` | `public.get_debtors` | `analytics.read` | — |
| `GET` | `src/app/api/cron/rates/route.ts` | `public.rate_sync_plan` | solo `service_role` | — |
| `GET` | `src/app/api/cron/rates/route.ts` | `public.sync_exchange_rates` | solo `service_role` | `exchange_rates` |
| `getReportRows` | `src/server/queries.ts` | `public.get_report_rows` | `analytics.read` (+ `analytics.export` al exportar) | — |
| `previewRateImpact` | `src/server/actions/currencies.ts` | `public.preview_rate_impact` | `fx.override` | — |
| `getClientAccess` | `src/server/queries.ts` | `public.list_client_access` | `members.manage` | — |
| `inviteClientUser` | `src/server/actions/members.ts` | `public.invite_client_user` | `members.manage` | `invitations` |
| `setClientAccess` | `src/server/actions/members.ts` | `public.set_client_access` | `members.manage` | `client_users` |
| `getPortalInvoices` | `src/server/portal.ts` | `public.portal_list_invoices` | `portal.read_own` (acceso activo en `client_users`) | — |
| `getPortalPayments` | `src/server/portal.ts` | `public.portal_list_payments` | `portal.read_own` | — |
| `getPortalInvoice` | `src/server/portal.ts` | `public.portal_invoice` | `portal.read_own` | — |
| `listAuditLogs` | `src/server/queries.ts` | `public.list_audit_logs` | Owner, o `audit.read` por negocio | — |
| `runImport` | `src/server/actions/imports.ts` | `public.run_import` | `import.run` | `import_batches`, `import_rows`, `clients`, `invoices`, `invoice_items`, `payments`, `payment_allocations`, `expenses`, `expense_disbursements`, `invoice_sequences` |
| `revertImport` | `src/server/actions/imports.ts` | `public.revert_import` | `import.run` | las mismas |
| `listImports` | `src/server/queries.ts` | `public.list_imports` | `import.run` | — |
| `getImport` | `src/server/queries.ts` | `public.get_import` | `import.run` | — |
| `allowRequest` | `src/server/rate-limit.ts` | `public.allow_request` | solo `service_role` | `private.rate_limits` |

`public.export_data` la llaman solo los scripts de copia (`service_role`).

`public.get_invoice_balance` existe (Fase 4) pero la app no la llama: el saldo llega dentro de `get_invoice` y `list_invoices`.

### Lecturas directas con RLS (sin RPC)

| Dónde | Tabla |
|---|---|
| `src/server/queries.ts` · `getActiveCurrencies` | `currencies` |
| `src/server/queries.ts` · `getExchangeRates` | `exchange_rates` |
| `src/server/queries.ts` · `getBillingSettings` | `tax_rates`, `invoice_sequences` |
| `src/app/portal/invoices/[id]/document/route.ts` · `GET` (clave secreta, después de `portal_invoice`) | `invoices` (ids para ubicar el archivo) |
| `src/server/invoice-files.ts` · `invoiceFile` (clave secreta) | `document_versions`, Storage `documents` |
| `src/server/queries.ts` · `getPaymentMethods` | `payment_methods` |
| `src/server/queries.ts` · `listVendors` | `vendors` |
| `src/server/queries.ts` · `getExpenseCategories` | `expense_categories` |
| `src/app/receipts/[kind]/[id]/route.ts` · `GET` | `payments`, `expenses` o `expense_disbursements` (`receipt_path`) y URL firmada de Storage `receipts` |
| `src/app/receipts/route.ts` · `POST` (sesión del usuario) | Storage `receipts` (subida) |

### Auth de Supabase
`signInWithPassword`, `signOut`, `resetPasswordForEmail`, `updateUser` (`actions/auth.ts`), `admin.createUser` (`actions/invitations.ts`, único uso de la clave secreta junto a `invitation_preview`), `exchangeCodeForSession` y `verifyOtp` (`app/auth/callback/route.ts`), `getClaims` (`session.ts`, `proxy.ts`, página de invitación).

## 4. Dentro de la base

- **Permisos:** `private.has_permission`, `has_org_permission`, `require_permission`, `require_org_permission`, `business_ids`, `org_ids`, `org_ids_with`, `owner_org_ids` (migración 2). Toda RPC y toda política RLS dependen de ellos: es el punto más sensible del sistema.
- **Triggers:** `audit` → `audit_logs`, `touch` (`updated_at`), `on_auth_user_created` → `profiles`, `check_link` y `check_type` (agencias), `seed_services`, `seed_payment_methods` y `seed_expense_categories` (**alta de negocio → escribe en `services`, `payment_methods` y `expense_categories`**). `guard` en cobros, asignaciones, gastos y desembolsos impide borrar o editar fuera de las funciones; `check_totals` (diferidos) vuelven a comprobar que lo asignado o pagado no supere el total. `guard_expenses` impide desvincular de un negocio a un cliente con gastos.
- **RLS:** activa en las 35 tablas de `public`, solo lectura. `invitations` no tiene política a propósito (D-033).

## 5. Lógica financiera existente

- **Facturas (migración 6):** `save_invoice_draft` recalcula todos los importes desde las líneas; `issue_invoice` numera, congela el documento y es idempotente; una emitida solo cambia por `edit_invoice` (migración 19) o por `save_invoice_draft` (migración 21); el trigger `guard` rechaza lo demás.
- **Edición rápida (migración 19):** `edit_invoice` valida lo que se veía, cambia un campo y devuelve la fila recalculada. Lo pagado se cambia con cobros y reversiones, nunca escribiendo el saldo.
- **Compartir (migración 20):** `src/lib/invoice-messages.ts` rellena las plantillas y `src/server/email.ts` envía con Resend. Nada de esto toca importes, fechas ni estado de la factura.
- **Vista previa:** `src/lib/invoice-calc.ts` anticipa los mismos redondeos en el navegador; no decide nada.
- **Saldo:** `private.invoice_applied` suma las asignaciones activas (Fase 4). Saldo = total − aplicado; una prueba de propiedad lo comprueba tras secuencias aleatorias.
- **Cobros (migración 7):** `record_payment` / `allocate_payment` bloquean el cobro y las facturas en orden fijo, convierten con la tasa elegida (o crean la manual) y rechazan todo si algo excede. `void_payment` revierte y anula. Vista previa: `src/lib/payment-calc.ts` (enteros, sin coma flotante).
- **Gastos (migración 8):** devengado por `expense_date`, caja por `payment_date` del desembolso; `private.expense_state` deriva el estado mostrado; `generate_recurring_expenses` crea `pending_review` sin desembolsos.
- **Reportes (migración 10):** `private.money_ops` devuelve una fila por hecho (servicio, emisión, cobro, gasto, pago de gasto) con importe original, conversión y tasa usada. Toda cifra de reporte sale de ahí.
- **Importación (migración 15):** `private.import_apply` procesa fila a fila; cada una entra entera o falla con su motivo. `private.import_reconcile` compara origen y sistema por cliente, mes y total.
- **Paginación del documento:** `src/lib/paginate-document.ts`, la misma función en la vista previa y en Chromium.
- Monedas y tasas (`set_exchange_rate`), precio sugerido de servicios y formato de importes en `src/lib/format.ts`.

## 6. Puntos centrales

| Punto | Por qué importa |
|---|---|
| `private.*` de permisos (SQL) | De ahí cuelga todo el aislamiento. Un cambio exige `tests/db` completo. |
| `src/lib/supabase/server.ts` · `createClient` | Única puerta con la sesión del usuario. |
| `src/server/session.ts` · `requireAppContext` | Lo usan casi todas las páginas. |
| `src/lib/schemas.ts` | Validación compartida entre formularios y acciones. |
| `src/server/errors.ts` | Contrato de respuesta de las acciones. |
| `src/lib/invoice-document.ts` · `renderInvoiceHtml` | La usan vista web, vista previa, enlace público, PDF y PNG. |
| `src/lib/utils.ts` · `cn`, `components/ui/*` | Muy conectados, pero solo presentación. |

## 7. Hallazgos del primer análisis

| # | Hallazgo | Gravedad | Acción propuesta |
|---|---|---|---|
| H-1 | `normalize()` idéntico en `services-manager.tsx` y `command-palette.tsx` | Baja | Moverlo a `src/lib/utils.ts` en la próxima fase que toque esos archivos. |
| H-2 | `overview/page.tsx` consultaba Supabase directamente | — | Resuelto en la Fase 7; `getSetupSteps` se eliminó después (D-078). |
| H-3 | D-026 y `ARCHITECTURE.md` §4 describen `src/modules/<dominio>`, que no existe; el código usa `src/server` y `src/components/<dominio>` | Media | Sigue abierto: adoptar la estructura real (actualizar D-026) o crear `src/modules`. La Fase 3 siguió la estructura real. |
| H-6 | `docs/ARCHITECTURE.md` §9 preveía guardar estáticos en el service worker | — | Resuelto en la Fase 9: solo la página sin conexión (D-063). |
| H-4 | `agency-links.tsx`, `services-manager.tsx` y `members-manager.tsx` son los componentes con más dependencias | Baja | Vigilar; dividir si crecen. |
| H-5 | `public.save_service` se define en las migraciones 4 y 5 | Ninguna | Intencional: la 5 reemplaza la 4. La vigente es la 5. |

Dependencias circulares: ver el resultado de `graphify cycles` en [`GRAPHIFY_GUIDE.md`](GRAPHIFY_GUIDE.md) §6.
