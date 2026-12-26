# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 366 files · ~284,520 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2941 nodes · 10700 edges · 112 communities (103 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 93 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `718a9378`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Panel
- dbErrorMessage
- invoice-share.tsx
- Tablas base y permisos SQL
- xlsx.ts
- public.businesses
- Modelo de datos documentado
- Decisiones y arquitectura
- rpc
- Bitácora y fases
- Integración continua
- public.businesses
- Input
- Configuración TypeScript
- README · Sistema Financiero 2027
- Prompt maestro
- import-wizard.tsx
- Design system
- Reglas financieras
- dependencies
- Button
- payment-form.tsx
- (app)/payments/page.tsx
- invoice-document.ts
- Scripts de npm
- 20261226000015_import.sql
- Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro
- 20261226000006_invoices.sql
- restore.mjs
- 20261226000016_generated_rates.sql
- postcss.config.mjs
- schemas.ts
- types.ts
- next
- queries.ts
- public.invoices
- Fase 08 · Portal
- invoice-quick.tsx
- formatMoney
- public.exchange_rates
- ImportWizard
- cn
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- auth.ts
- invitacion/[token]/page.tsx
- catalog.ts
- quick-edit.ts
- members-manager.tsx
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- invoice-table.tsx
- allocation-editor.tsx
- invoice-editor.tsx
- motion
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- portal/page.tsx
- Fase 09 · Hardening
- react
- Fase 10 · Migración
- ref_node_path
- invoices/page.tsx
- devDependencies
- public.save_service
- billing-settings.tsx
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- file/route.ts
- 20261226000020_invoice_sharing.sql
- notion-lines.mjs
- db/import.test.ts
- supabase/proxy.ts
- app-frame.tsx
- Fase 11 · iOS (preparación)
- period.ts
- import-report.tsx
- receipts/route.ts
- payments.ts
- Fase 03 · Facturación
- rates/route.ts
- panel.tsx
- sharing.ts
- createClient
- audit.ts
- user-menu.tsx
- InvoiceLines
- Badge
- portal/layout.tsx
- Package.swift
- README.md
- vercel.json
- native.ts
- PROGRESS.md
- generated-rates.test.ts
- app/layout.tsx
- db/sharing.test.ts
- toCsv
- periods-movements.test.ts
- server/portal.ts
- db/quick-edit.test.ts
- database.ts
- native.test.ts
- CommandPalette

## God Nodes (most connected - your core abstractions)
1. `Button()` - 162 edges
2. `cn()` - 138 edges
3. `createClient()` - 131 edges
4. `next` - 120 edges
5. `formatMoney()` - 107 edges
6. `Panel()` - 106 edges
7. `public.businesses` - 103 edges
8. `PanelHeader()` - 97 edges
9. `lucide-react` - 97 edges
10. `public.invoices` - 95 edges

## Surprising Connections (you probably didn't know these)
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `Primer acceso: bootstrap del Owner` --references--> `private.bootstrap_owner()`  [EXTRACTED]
  README.md → supabase/migrations/20261226000003_api.sql
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `Alta de negocios con idempotencia` --references--> `private.idem_begin()`  [INFERRED]
  docs/development/phases/PHASE_01.md → supabase/migrations/20261226000003_api.sql

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cierre de fase: bitácora, mapa de arquitectura y grafo** — docs_development_development_log_protocolo_por_fase, docs_development_architecture_map, docs_development_graphify_guide_actualizacion_del_grafo, docs_development_architecture_map_puente_app_base_de_datos [EXTRACTED 1.00]
- **Separación entre período de servicio, emisión y caja (planificado)** — docs_decisions_d_027, docs_financial_rules_bases_de_reconocimiento, docs_financial_rules_fechas_de_negocio, docs_financial_rules_metricas [EXTRACTED 1.00]
- **Acceso mínimo: el Team Member no ve importes ni datos de contacto** — docs_decisions_d_029, docs_decisions_d_037, docs_permissions_team_member, docs_permissions_reglas_de_aislamiento [INFERRED 0.85]
- **Escrituras de dinero seguras: funciones SQL, idempotencia y auditoría** — docs_decisions_d_003, docs_decisions_d_021, docs_decisions_d_022, docs_database_idempotency_keys, docs_database_audit_logs [INFERRED 0.85]
- **Guarda de precios de servicios de punta a punta** — docs_development_phases_phase_02_guarda_de_precio_de_servicios, supabase_migrations_20261226000005_service_price_guard_public_save_service, src_server_actions_services_createservice, src_server_actions_services_updateservice, src_components_services_services_manager [INFERRED 0.85]
- **Flujo de aceptación de invitación** — src_server_invitations_getinvitationpreview, supabase_migrations_20261226000003_api_public_invitation_preview, src_server_actions_invitations_acceptwithnewaccount, supabase_migrations_20261226000003_api_public_accept_invitation, docs_development_phases_phase_01_autenticacion_por_invitacion [INFERRED 0.95]

## Communities (112 total, 9 thin omitted)

### Community 0 - "Panel"
Cohesion: 0.10
Nodes (38): ClientPage(), metadata, ClientsPage(), first(), metadata, ORDER, Owed(), SearchParams (+30 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.22
Nodes (18): APIs y servicios, submit(), submit(), expenseCategorySchema, recurringExpenseSchema, vendorSchema, confirmExpense(), done() (+10 more)

### Community 2 - "invoice-share.tsx"
Cohesion: 0.05
Nodes (68): DownloadButton(), download(), InvoiceActions(), Open, CopyStep(), copy(), Done(), EmailStep() (+60 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.07
Nodes (69): Mapa de arquitectura (estado real del código), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Triggers de la base (auditoría, updated_at, agencias, catálogo), Fase 01 · Foundation (+61 more)

### Community 4 - "xlsx.ts"
Cohesion: 0.20
Nodes (11): EXPORT_COLUMNS, cell(), columnName(), esc(), excelDate(), Sheet, sheetNames(), sheetXml() (+3 more)

### Community 5 - "public.businesses"
Cohesion: 0.08
Nodes (57): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses, agency_clients_end, audit (+49 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.09
Nodes (39): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+31 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.07
Nodes (14): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+6 more)

### Community 8 - "rpc"
Cohesion: 0.09
Nodes (32): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+24 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.14
Nodes (26): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+18 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.08
Nodes (46): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+38 more)

### Community 12 - "Input"
Cohesion: 0.10
Nodes (54): metadata, ProfilePage(), metadata, PortalAccountPage(), AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), useSubmit() (+46 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.12
Nodes (21): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+13 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.12
Nodes (30): Fase 0 Discovery, Fase 1 Foundation, Fase 10 Migración (planificado), Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado) (+22 more)

### Community 16 - "import-wizard.tsx"
Cohesion: 0.11
Nodes (25): LoadedFile, readText(), Compared, CsvReport, DateOrder, Field, FieldType, IMPORT_FIELDS (+17 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, next@^16.5.3, radix-ui@^1.10.0, react@^19.3.1 (+14 more)

### Community 20 - "Button"
Cohesion: 0.13
Nodes (42): NotFound(), NumberingDialog(), BillingDialog(), ConfirmDialog(), ExpenseActions(), Open, PayDialog(), VoidDisbursementButton() (+34 more)

### Community 21 - "payment-form.tsx"
Cohesion: 0.17
Nodes (24): autoSplit(), remaining(), draftsToInput(), emptyDraft(), PaymentForm(), changeAmount(), changeClient(), changeCurrency() (+16 more)

### Community 22 - "(app)/payments/page.tsx"
Cohesion: 0.08
Nodes (42): AppError(), ExpensesPage(), metadata, STATUS, TYPES, InvoicesPage(), KINDS, metadata (+34 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.07
Nodes (58): puppeteer-core@^26.3.0, puppeteer-core, formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal() (+50 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.09
Nodes (26): public.invoice_sequences, public.set_invoice_sequence(), audit, immutable, import_batches_list, import_rows_batch, import_rows_number, import_rows_once (+18 more)

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.10
Nodes (16): guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list, private.guard_business_client() (+8 more)

### Community 28 - "restore.mjs"
Cohesion: 0.10
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.08
Nodes (15): private.generated_ops(), private.rate_gaps(), public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.save_service(), public.sync_exchange_rates(), services_one_default (+7 more)

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (67): hasVariables(), amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, businessSettingsSchema, ClientBillingInput, clientBillingSchema (+59 more)

### Community 33 - "types.ts"
Cohesion: 0.05
Nodes (40): Módulo compartido (ui, forms, errores, tipos, lib), RoleKey, ActivityKind, AllocationStatus, AuditEntry, BasisMetrics, Client, ClientBusiness (+32 more)

### Community 34 - "next"
Cohesion: 0.06
Nodes (61): next, AnalyticsLayout(), BusinessesPage(), metadata, EditExpensePage(), metadata, metadata, NewExpensePage() (+53 more)

### Community 35 - "queries.ts"
Cohesion: 0.06
Nodes (32): H-2: Resumen consulta Supabase directamente, AnalyticsSection, ClientListQuery, ExpenseListQuery, InvoiceListQuery, PaymentListQuery, ReportQuery, AuditPage (+24 more)

### Community 36 - "public.invoices"
Cohesion: 0.06
Nodes (78): getPortalPayments(), public.currencies, audit, public.create_public_link(), public.delete_invoice_draft(), public.get_invoice(), public.invoice_snapshots, public.invoices (+70 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "invoice-quick.tsx"
Cohesion: 0.23
Nodes (14): Actions(), AddPaymentButton(), CellEditor(), Common, nameOf(), PaidForm(), amount(), shown() (+6 more)

### Community 39 - "formatMoney"
Cohesion: 0.06
Nodes (73): CurrencyReportPage(), money(), HUES, KINDS, metadata, chartFor(), DetailPage(), metadata (+65 more)

### Community 40 - "public.exchange_rates"
Cohesion: 0.13
Nodes (16): Lógica financiera existente (monedas, tasas, precios), exchange_rates_lookup, public.exchange_rates, public.set_exchange_rate(), private.apply_allocations(), private.receipt_path_input(), exchange_rates_one_override, expense_disbursements_rate (+8 more)

### Community 41 - "ImportWizard"
Cohesion: 0.17
Nodes (22): FileCard(), ImportWizard(), add(), build(), change(), check(), update(), autoMap() (+14 more)

### Community 42 - "cn"
Cohesion: 0.10
Nodes (30): ChartPanel(), Chip(), Key, PAD, Point, TrendChart(), line(), money() (+22 more)

### Community 43 - ".application"
Cohesion: 0.07
Nodes (10): Capacitor, CapacitorApp, .body, AppDelegate, AppViewController, CapacitorView, SceneDelegate, SwiftUI (+2 more)

### Community 44 - "Fase 04 · Pagos"
Cohesion: 0.14
Nodes (14): Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 04 · Pagos, Funcionalidades implementadas (+6 more)

### Community 45 - "next.config.ts"
Cohesion: 0.40
Nodes (3): chromium, secretUrlHeaders, securityHeaders

### Community 46 - "Fase 05 · Gastos"
Cohesion: 0.13
Nodes (15): Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 05 · Gastos, Funcionalidades implementadas (+7 more)

### Community 47 - "auth.ts"
Cohesion: 0.08
Nodes (30): Uso de Supabase Auth, Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), GET(), CLOSED, InvitationPage(), metadata, LoginPage(), metadata (+22 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.11
Nodes (36): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+28 more)

### Community 49 - "catalog.ts"
Cohesion: 0.17
Nodes (10): CLIENT_STATUS_LABEL, CLIENT_STATUSES, CLIENT_TYPES, ClientStatus, ClientType, SERVICE_CATEGORIES, SERVICE_CATEGORY_LABEL, SERVICE_UNITS (+2 more)

### Community 50 - "quick-edit.ts"
Cohesion: 0.13
Nodes (19): changeIssue(), setPeriod(), addDays(), Dates, datesFrom(), monthRange(), moveIssue(), editable() (+11 more)

### Community 51 - "members-manager.tsx"
Cohesion: 0.13
Nodes (16): H-4: componentes con más dependencias, ExportList(), button(), download(), What, ServicesManager(), AccessRow, InvitationRow() (+8 more)

### Community 52 - "mobile/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @capacitor/app@9.0.3, @capacitor/core@9.2.1, @capacitor/filesystem@9.0.0, @capacitor/ios@9.2.1, @capacitor/share@9.0.3, devDependencies, @capacitor/cli@9.2.1 (+16 more)

### Community 53 - "harness.ts"
Cohesion: 0.28
Nodes (13): vitest, addMember(), ANON, createTestDb(), createUser(), seedOrganization(), SERVICE, TestDb (+5 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+6 more)

### Community 55 - "invoice-table.tsx"
Cohesion: 0.13
Nodes (19): Loading(), Loading(), CellField, OpenCell, BusinessMark, byKey(), Column, COLUMNS (+11 more)

### Community 56 - "allocation-editor.tsx"
Cohesion: 0.19
Nodes (18): chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField(), rateInput(), AllocationDraft, AllocationEditor() (+10 more)

### Community 57 - "invoice-editor.tsx"
Cohesion: 0.18
Nodes (14): buildPreview(), clientDefaults(), InvoiceEditor(), money(), pickClient(), section(), wrong(), Section (+6 more)

### Community 58 - "motion"
Cohesion: 0.23
Nodes (8): motion@^15.0.3, motion, SETTINGS_LINKS, SettingsLink, Collapse(), Disclosure(), collapse, SLIDE

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 60 - "Guía de Graphify del proyecto"
Cohesion: 0.18
Nodes (7): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql, Límite: el parser SQL crea nodos falsos y no llega a columnas

### Community 61 - "portal/page.tsx"
Cohesion: 0.16
Nodes (18): metadata, PortalInvoicePage(), metadata, PortalHome(), STATUS, metadata, PortalPaymentsPage(), InvoiceFrame() (+10 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "react"
Cohesion: 0.12
Nodes (28): @hookform/resolvers, lucide-react, radix-ui, react, react-hook-form, PrintButton(), AccentPicker(), ACCENTS (+20 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "invoices/page.tsx"
Cohesion: 0.23
Nodes (11): ASC_FIRST, metadata, DATE_FIELDS, DATE_PARAMS, DateParam, InvoiceDateField, SORT_PARAMS, SortParam (+3 more)

### Community 67 - "devDependencies"
Cohesion: 0.10
Nodes (26): devDependencies, eslint@^10.17.0, eslint-config-next@^16.5.3, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4 (+18 more)

### Community 68 - "public.save_service"
Cohesion: 0.08
Nodes (16): H-5: save_service definido en las migraciones 4 y 5, private.rate_limits, private.bootstrap_owner(), private.hit_rate_limit(), public.save_service(), public.save_service(), public.public_invoice_by_token(), private.receipt_allowed() (+8 more)

### Community 69 - "billing-settings.tsx"
Cohesion: 0.29
Nodes (11): BusinessSettingsPage(), metadata, Section(), formatNumber(), NumberingPanel(), TaxRatesPanel(), ExpenseCategoriesPanel(), PaymentMethodsPanel() (+3 more)

### Community 70 - "invoices.test.ts"
Cohesion: 0.33
Nodes (8): draft(), getInvoice(), issue(), line(), newClient(), newEndClient(), save(), shared()

### Community 71 - "benchmark-db.mjs"
Cohesion: 0.20
Nodes (9): @electric-sql/pglite@^0.6.4, @electric-sql/pglite, ALL, as(), bus, cases, INVOICES, one() (+1 more)

### Community 72 - "Despliegue, copias y recuperación"
Cohesion: 0.12
Nodes (15): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, 7. Corte: pasar de la v1 al sistema nuevo, Despliegue, copias y recuperación (+7 more)

### Community 73 - "file/route.ts"
Cohesion: 0.13
Nodes (18): BASES, build(), clients(), denied(), GET(), monthly(), Col, ExportParam (+10 more)

### Community 74 - "20261226000020_invoice_sharing.sql"
Cohesion: 0.31
Nodes (9): guard, invoice_activity_invoice, invoice_activity_key, private.business_json(), private.guard_invoice_activity(), public.finish_invoice_email(), public.invoice_activity, public.log_invoice_activity() (+1 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "supabase/proxy.ts"
Cohesion: 0.22
Nodes (9): @supabase/ssr, sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+1 more)

### Community 78 - "app-frame.tsx"
Cohesion: 0.14
Nodes (23): Shell: barra lateral, selector de negocio, paleta y temas, Problemas encontrados y soluciones, AppFrame(), AppFrameProps, MobileNav(), MoreLink(), tab(), Command (+15 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "period.ts"
Cohesion: 0.16
Nodes (21): PeriodPicker(), addDays(), addMonths(), calendar(), capitalize(), daysBetween(), isDate(), iso() (+13 more)

### Community 82 - "import-report.tsx"
Cohesion: 0.26
Nodes (10): ImportDetailPage(), metadata, Compare(), cell(), CompareRow, DETAIL, ImportReport(), OUTCOME (+2 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.16
Nodes (14): zod, GET(), notFound(), TABLES, json(), POST(), detectReceiptType(), RECEIPT_ACCEPT (+6 more)

### Community 84 - "payments.ts"
Cohesion: 0.26
Nodes (13): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, reasonSchema, allocatePayment(), done(), recordPayment() (+5 more)

### Community 86 - "Fase 03 · Facturación"
Cohesion: 0.13
Nodes (15): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+7 more)

### Community 87 - "rates/route.ts"
Cohesion: 0.33
Nodes (7): digest(), dynamic, GET(), maxDuration, fetchUsdRates(), RATE_PROVIDER, urls()

### Community 88 - "panel.tsx"
Cohesion: 0.15
Nodes (23): money(), money(), money(), money(), C, Donut(), Slice, toSlices() (+15 more)

### Community 89 - "sharing.ts"
Cohesion: 0.11
Nodes (27): EditInvoicePage(), metadata, activityEvents(), activityTitle(), CHANNEL, day(), InvoiceEvent, invoiceHistory() (+19 more)

### Community 90 - "createClient"
Cohesion: 0.10
Nodes (66): Puntos centrales del sistema, submit(), toggle(), link(), save(), toggle(), save(), ActionResult (+58 more)

### Community 91 - "audit.ts"
Cohesion: 0.24
Nodes (8): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL, contentSecurityPolicy()

### Community 92 - "user-menu.tsx"
Cohesion: 0.30
Nodes (16): Row(), StatusMenu(), ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem() (+8 more)

### Community 93 - "InvoiceLines"
Cohesion: 0.15
Nodes (18): Form, InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap(), undo() (+10 more)

### Community 94 - "Badge"
Cohesion: 0.13
Nodes (27): ExpensePage(), metadata, metadata, PaymentPage(), SearchParams, metadata, PublicInvoicePage(), COST_TYPE_LABEL (+19 more)

### Community 95 - "portal/layout.tsx"
Cohesion: 0.22
Nodes (10): AuthLayout(), metadata, PortalLayout(), APP_NAME, Logo(), LOGO_PATHS, Wordmark(), ITEMS (+2 more)

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 100 - "native.ts"
Cohesion: 0.22
Nodes (15): downloadCsv(), download(), NativeBridge(), canShareFile(), InvoiceFile, openShareSheet(), clearShared(), deepLinkPath() (+7 more)

### Community 101 - "PROGRESS.md"
Cohesion: 0.36
Nodes (6): scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 103 - "app/layout.tsx"
Cohesion: 0.22
Nodes (8): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister(), isNativeAgent()

### Community 104 - "db/sharing.test.ts"
Cohesion: 0.33
Nodes (6): activity(), draft(), finish(), issued(), log(), start()

### Community 105 - "toCsv"
Cohesion: 0.40
Nodes (4): csvCell(), toCsv(), importReportCsv(), templateCsv()

### Community 106 - "periods-movements.test.ts"
Cohesion: 0.39
Nodes (5): call(), draft(), id, issue(), pay()

### Community 107 - "server/portal.ts"
Cohesion: 0.33
Nodes (5): getPortalInvoices(), PortalQuery, PortalInvoice, PortalInvoices, PortalPayments

### Community 108 - "db/quick-edit.test.ts"
Cohesion: 0.22
Nodes (10): as(), select(), draft(), edit(), get(), issued(), Item, payments() (+2 more)

### Community 111 - "database.ts"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 114 - "CommandPalette"
Cohesion: 0.33
Nodes (5): H-1: normalize() duplicado, normalize(), CommandPalette(), normalize(), setTheme()

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `Donut de desglose de gastos (planificado)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 769 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `(app)/payments/page.tsx`, `catalog.ts`, `harness.ts`, `public.save_service`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Panel` be split into smaller, more focused modules?**
  _Cohesion score 0.09951690821256039 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `harness.ts` to `xlsx.ts`, `rpc`, `payment-form.tsx`, `invoice-document.ts`, `restore.mjs`, `schemas.ts`, `formatMoney`, `ImportWizard`, `quick-edit.ts`, `allocation-editor.tsx`, `portal/page.tsx`, `ref_node_path`, `devDependencies`, `invoices.test.ts`, `db/import.test.ts`, `app-frame.tsx`, `rates/route.ts`, `panel.tsx`, `sharing.ts`, `audit.ts`, `Badge`, `generated-rates.test.ts`, `db/sharing.test.ts`, `periods-movements.test.ts`, `db/quick-edit.test.ts`, `native.test.ts`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Should `invoice-share.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05389942788316772 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `Panel`, `dbErrorMessage`, `invoice-share.tsx`, `Input`, `import-wizard.tsx`, `dependencies`, `Button`, `payment-form.tsx`, `(app)/payments/page.tsx`, `invoice-quick.tsx`, `formatMoney`, `cn`, `next.config.ts`, `auth.ts`, `invitacion/[token]/page.tsx`, `invoice-table.tsx`, `invoice-editor.tsx`, `motion`, `portal/page.tsx`, `react`, `invoices/page.tsx`, `devDependencies`, `billing-settings.tsx`, `file/route.ts`, `supabase/proxy.ts`, `app-frame.tsx`, `import-report.tsx`, `payments.ts`, `panel.tsx`, `sharing.ts`, `createClient`, `user-menu.tsx`, `Badge`, `portal/layout.tsx`, `app/layout.tsx`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06613891726251277 - nodes in this community are weakly interconnected._