# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 348 files · ~262,507 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2707 nodes · 9789 edges · 108 communities (97 shown, 11 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 93 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `eaa76b6d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Panel
- dbErrorMessage
- overview/page.tsx
- Tablas base y permisos SQL
- xlsx.ts
- public.businesses
- Modelo de datos documentado
- Decisiones y arquitectura
- rpc
- Bitácora y fases
- Integración continua
- public.businesses
- analytics/page.tsx
- Configuración TypeScript
- README · Sistema Financiero 2027
- Prompt maestro
- import-wizard.tsx
- Design system
- Reglas financieras
- dependencies
- Button
- expense-actions.tsx
- expenses/page.tsx
- invoice-document.ts
- Scripts de npm
- 20261226000015_import.sql
- Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro
- public.invoices
- restore.mjs
- 20261226000016_generated_rates.sql
- postcss.config.mjs
- schemas.ts
- types.ts
- requireAppContext
- parseCsv
- public.currencies
- Fase 08 · Portal
- (app)/settings/page.tsx
- analytics/currencies/page.tsx
- Matriz de permisos por rol
- renderInvoiceHtml
- trend-chart.tsx
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- login/page.tsx
- invitacion/[token]/page.tsx
- clients/page.tsx
- zod
- expense-form.tsx
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- ProfileForm
- auth.ts
- formatMoney
- paginateDocument
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- portal/page.tsx
- Fase 09 · Hardening
- next
- Fase 10 · Migración
- ref_node_path
- 20261226000010_currency.sql
- devDependencies
- public.save_service
- db/portal.test.ts
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- file/route.ts
- recurring/page.tsx
- notion-lines.mjs
- db/import.test.ts
- supabase/proxy.ts
- app-frame.tsx
- Fase 11 · iOS (preparación)
- invoice-table.tsx
- cn
- receipts/route.ts
- payments.ts
- deliverables/page.tsx
- rates/route.ts
- client-breakdown.tsx
- invoices/new/page.tsx
- createClient
- audit/page.tsx
- session.ts
- InvoiceLines
- chart.ts
- toCsv
- Package.swift
- README.md
- vercel.json
- invoice-history.ts
- eslint
- generated-rates.test.ts
- kpi-card.tsx
- ToastApi
- getImport
- periods-movements.test.ts
- engines

## God Nodes (most connected - your core abstractions)
1. `Button()` - 151 edges
2. `cn()` - 127 edges
3. `createClient()` - 125 edges
4. `next` - 116 edges
5. `Panel()` - 104 edges
6. `formatMoney()` - 100 edges
7. `public.businesses` - 100 edges
8. `PanelHeader()` - 95 edges
9. `lucide-react` - 93 edges
10. `public.currencies` - 90 edges

## Surprising Connections (you probably didn't know these)
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `Primer acceso: bootstrap del Owner` --references--> `private.bootstrap_owner()`  [EXTRACTED]
  README.md → supabase/migrations/20261226000003_api.sql
- `Alta de negocios con idempotencia` --references--> `public.save_business()`  [INFERRED]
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

## Communities (108 total, 11 thin omitted)

### Community 0 - "Panel"
Cohesion: 0.09
Nodes (56): BusinessesPage(), metadata, ClientPage(), metadata, AppError(), ExpensePage(), metadata, InvoicePage() (+48 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.26
Nodes (16): APIs y servicios, submit(), submit(), expenseCategorySchema, confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+8 more)

### Community 2 - "overview/page.tsx"
Cohesion: 0.15
Nodes (17): ExportsPage(), metadata, metadata, OverviewPage(), ExportList(), button(), download(), PrintButton() (+9 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.06
Nodes (78): Mapa de arquitectura (estado real del código), Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Triggers de la base (auditoría, updated_at, agencias, catálogo) (+70 more)

### Community 4 - "xlsx.ts"
Cohesion: 0.20
Nodes (11): EXPORT_COLUMNS, cell(), columnName(), esc(), excelDate(), Sheet, sheetNames(), sheetXml() (+3 more)

### Community 5 - "public.businesses"
Cohesion: 0.10
Nodes (50): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses, public.currencies, public.save_business() (+42 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.09
Nodes (39): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+31 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.07
Nodes (14): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+6 more)

### Community 8 - "rpc"
Cohesion: 0.11
Nodes (24): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+16 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.18
Nodes (20): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+12 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.07
Nodes (49): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+41 more)

### Community 12 - "analytics/page.tsx"
Cohesion: 0.23
Nodes (11): chartFor(), AnalyticsPage(), Empty(), metadata, quantity(), Table(), basisFigures(), Sparkline() (+3 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.20
Nodes (12): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), Puesta en marcha con el Owner (organización Nuxe y dos negocios) (+4 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.12
Nodes (30): Fase 0 Discovery, Fase 1 Foundation, Fase 10 Migración (planificado), Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado) (+22 more)

### Community 16 - "import-wizard.tsx"
Cohesion: 0.10
Nodes (28): build(), check(), autoMap(), Compared, CsvReport, DateOrder, Field, FieldType (+20 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, radix-ui@^1.10.0 (+14 more)

### Community 20 - "Button"
Cohesion: 0.17
Nodes (49): LoginForm(), NewPasswordForm(), RecoverForm(), NumberingDialog(), TaxRateDialog(), BusinessSettingsForm(), CategoryDialog(), MethodDialog() (+41 more)

### Community 21 - "expense-actions.tsx"
Cohesion: 0.11
Nodes (37): metadata, SearchParams, Open, chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField() (+29 more)

### Community 22 - "expenses/page.tsx"
Cohesion: 0.07
Nodes (41): ExpensesPage(), metadata, STATUS, TYPES, InvoicesPage(), KINDS, metadata, MovementsPage() (+33 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.11
Nodes (25): puppeteer-core@^26.3.0, puppeteer-core, DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument (+17 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.09
Nodes (27): listImports(), public.invoice_sequences, public.set_invoice_sequence(), audit, immutable, import_batches_list, import_rows_batch, import_rows_number (+19 more)

### Community 27 - "public.invoices"
Cohesion: 0.10
Nodes (44): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+36 more)

### Community 28 - "restore.mjs"
Cohesion: 0.10
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.08
Nodes (13): private.rate_gaps(), public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.save_service(), public.sync_exchange_rates(), services_one_default, private.invoice_scope() (+5 more)

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (72): amountText, BusinessInput, businessSchema, BusinessSettingsInput, businessSettingsSchema, ClientBillingInput, clientBillingSchema, ClientInput (+64 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (70): H-2: Resumen consulta Supabase directamente, Módulo compartido (ui, forms, errores, tipos, lib), AnalyticsSection, ClientListQuery, ExpenseListQuery, getClientBilling(), InvoiceListQuery, listExpenses() (+62 more)

### Community 34 - "requireAppContext"
Cohesion: 0.09
Nodes (37): AnalyticsLayout(), BusinessSettingsPage(), metadata, Section(), metadata, VendorsPage(), AppLayout(), some() (+29 more)

### Community 35 - "parseCsv"
Cohesion: 0.50
Nodes (5): add(), readText(), parseCsv(), endCell(), endRecord()

### Community 36 - "public.currencies"
Cohesion: 0.10
Nodes (43): getPayment(), audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique (+35 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.15
Nodes (13): APIs y servicios, Archivos creados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal, Funcionalidades implementadas (+5 more)

### Community 38 - "(app)/settings/page.tsx"
Cohesion: 0.21
Nodes (7): SettingsLayout(), metadata, SECTIONS, SETTINGS_LINKS, SettingsLink, SettingsNav(), SLIDE

### Community 39 - "analytics/currencies/page.tsx"
Cohesion: 0.14
Nodes (29): HUES, KINDS, metadata, DetailPage(), metadata, Cells, csv(), denied() (+21 more)

### Community 40 - "Matriz de permisos por rol"
Cohesion: 0.10
Nodes (21): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+13 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.14
Nodes (24): Archivos modificados, buildPreview(), formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal() (+16 more)

### Community 42 - "trend-chart.tsx"
Cohesion: 0.12
Nodes (21): motion, ChartPanel(), Chip(), Key, PAD, Point, TrendChart(), line() (+13 more)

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

### Community 47 - "login/page.tsx"
Cohesion: 0.19
Nodes (11): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+3 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.22
Nodes (20): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+12 more)

### Community 49 - "clients/page.tsx"
Cohesion: 0.10
Nodes (22): ClientsPage(), first(), metadata, ORDER, Owed(), SearchParams, STATUS, TYPES (+14 more)

### Community 50 - "zod"
Cohesion: 0.18
Nodes (21): Uso de Supabase Auth, zod, CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm() (+13 more)

### Community 51 - "expense-form.tsx"
Cohesion: 0.16
Nodes (14): metadata, NewExpensePage(), What, decimalsOf(), ExpenseForm(), BusinessOption, FREQUENCY_LABEL, Toast (+6 more)

### Community 52 - "mobile/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @capacitor/app@9.0.3, @capacitor/core@9.2.1, @capacitor/filesystem@9.0.0, @capacitor/ios@9.2.1, @capacitor/share@9.0.3, devDependencies, @capacitor/cli@9.2.1 (+16 more)

### Community 53 - "harness.ts"
Cohesion: 0.26
Nodes (15): vitest, addMember(), ANON, as(), createTestDb(), createUser(), seedOrganization(), select() (+7 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+6 more)

### Community 55 - "ProfileForm"
Cohesion: 0.43
Nodes (6): metadata, ProfilePage(), metadata, PortalAccountPage(), PasswordForm(), ProfileForm()

### Community 56 - "auth.ts"
Cohesion: 0.21
Nodes (10): GET(), GET(), notFound(), TABLES, assertPublicEnv(), publicEnv, recoverSchema, safeNext() (+2 more)

### Community 57 - "formatMoney"
Cohesion: 0.10
Nodes (27): CurrencyReportPage(), money(), money(), Aging(), DebtorList(), Debtors(), debtParts(), metadata (+19 more)

### Community 58 - "paginateDocument"
Cohesion: 0.40
Nodes (15): paginateDocument(), bodyHeight(), continuedGroup(), fits(), heightOf(), isFresh(), newPage(), openTable() (+7 more)

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 60 - "Guía de Graphify del proyecto"
Cohesion: 0.18
Nodes (7): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql, Límite: el parser SQL crea nodos falsos y no llega a columnas

### Community 61 - "portal/page.tsx"
Cohesion: 0.15
Nodes (19): metadata, PortalHome(), STATUS, metadata, PortalPaymentsPage(), FilterLinks(), PageLink(), Pagination() (+11 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "next"
Cohesion: 0.08
Nodes (50): H-4: componentes con más dependencias, @hookform/resolvers, lucide-react, next, react, react-hook-form, NotFound(), AccentPicker() (+42 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "20261226000010_currency.sql"
Cohesion: 0.11
Nodes (12): private.apply_allocations(), private.receipt_path_input(), exchange_rates_one_override, expense_disbursements_rate, payment_allocations_rate, private.apply_allocations(), private.expense_disbursed(), private.explicit_rate() (+4 more)

### Community 67 - "devDependencies"
Cohesion: 0.13
Nodes (20): devDependencies, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~6.0.3 (+12 more)

### Community 68 - "public.save_service"
Cohesion: 0.10
Nodes (11): H-5: save_service definido en las migraciones 4 y 5, public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.list_deliverables(), public.preview_rate_impact(), private.period_metrics() (+3 more)

### Community 69 - "db/portal.test.ts"
Cohesion: 0.24
Nodes (8): draft(), inv, invite(), invoice(), keys(), list(), pay(), portalUser()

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

### Community 74 - "recurring/page.tsx"
Cohesion: 0.24
Nodes (10): EditExpensePage(), metadata, metadata, RecurringPage(), NewPaymentPage(), getExpense(), getExpenseOptions(), getPaymentOptions() (+2 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "supabase/proxy.ts"
Cohesion: 0.05
Nodes (42): @supabase/ssr@^0.12.7, @supabase/ssr, geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout() (+34 more)

### Community 78 - "app-frame.tsx"
Cohesion: 0.06
Nodes (65): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación (+57 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "invoice-table.tsx"
Cohesion: 0.06
Nodes (50): ASC_FIRST, metadata, Loading(), Loading(), BusinessMark, byKey(), Column, COLUMNS (+42 more)

### Community 82 - "cn"
Cohesion: 0.08
Nodes (37): downloadCsv(), Compare(), cell(), CompareRow, DETAIL, OUTCOME, Th(), FileCard() (+29 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.24
Nodes (10): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+2 more)

### Community 84 - "payments.ts"
Cohesion: 0.23
Nodes (15): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, reasonSchema, allocatePayment(), done(), loadOpenInvoices() (+7 more)

### Community 86 - "deliverables/page.tsx"
Cohesion: 0.31
Nodes (8): DeliverablesPage(), first(), metadata, SearchParams, SERVICE_UNIT_LABEL, servicePeriodLabel(), searchParamsSchema, listDeliverables()

### Community 87 - "rates/route.ts"
Cohesion: 0.33
Nodes (7): digest(), dynamic, GET(), maxDuration, fetchUsdRates(), RATE_PROVIDER, urls()

### Community 88 - "client-breakdown.tsx"
Cohesion: 0.21
Nodes (17): C, Donut(), Slice, toSlices(), EXPENSE, expenseHue(), hue(), TOP (+9 more)

### Community 89 - "invoices/new/page.tsx"
Cohesion: 0.31
Nodes (7): EditInvoicePage(), metadata, metadata, NewInvoicePage(), SearchParams, getInvoice(), getInvoiceOptions()

### Community 90 - "createClient"
Cohesion: 0.11
Nodes (60): Puntos centrales del sistema, submit(), toggle(), link(), toggle(), save(), ActionResult, createClient() (+52 more)

### Community 91 - "audit/page.tsx"
Cohesion: 0.18
Nodes (15): AuditPage(), AuditRow(), DETAIL, first(), metadata, AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange (+7 more)

### Community 92 - "session.ts"
Cohesion: 0.18
Nodes (14): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), themeSchema, cookieOpts, setOrganization(), setScope(), AppContext, getAppContext, getMe (+6 more)

### Community 93 - "InvoiceLines"
Cohesion: 0.24
Nodes (11): InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap(), undo(), insertAt() (+3 more)

### Community 94 - "chart.ts"
Cohesion: 0.39
Nodes (4): MONTHS, niceRange(), niceTicks(), donutArcs()

### Community 95 - "toCsv"
Cohesion: 0.40
Nodes (4): csvCell(), toCsv(), importReportCsv(), templateCsv()

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 100 - "invoice-history.ts"
Cohesion: 0.40
Nodes (5): day(), InvoiceEvent, invoiceHistory(), Source, InvoiceDetail

### Community 101 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 103 - "kpi-card.tsx"
Cohesion: 0.31
Nodes (7): KpiCard(), MOTES, Mote, Motes(), SETS, Meter(), IconBox()

### Community 106 - "periods-movements.test.ts"
Cohesion: 0.39
Nodes (5): call(), draft(), id, issue(), pay()

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `F5 Gasto con desembolsos (planificado)`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 722 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `clients/page.tsx`, `harness.ts`, `portal/page.tsx`, `public.save_service`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `F5 Gasto con desembolsos (planificado)` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Panel` be split into smaller, more focused modules?**
  _Cohesion score 0.08851674641148326 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `public.businesses`, `Modelo de datos documentado`, `Bitácora y fases`, `README · Sistema Financiero 2027`, `ref_node_path`, `app-frame.tsx`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.059781488352916926 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `Panel`, `dbErrorMessage`, `overview/page.tsx`, `analytics/page.tsx`, `dependencies`, `Button`, `expense-actions.tsx`, `expenses/page.tsx`, `requireAppContext`, `(app)/settings/page.tsx`, `analytics/currencies/page.tsx`, `next.config.ts`, `login/page.tsx`, `invitacion/[token]/page.tsx`, `clients/page.tsx`, `zod`, `expense-form.tsx`, `ProfileForm`, `auth.ts`, `formatMoney`, `portal/page.tsx`, `devDependencies`, `file/route.ts`, `recurring/page.tsx`, `supabase/proxy.ts`, `app-frame.tsx`, `invoice-table.tsx`, `cn`, `payments.ts`, `deliverables/page.tsx`, `client-breakdown.tsx`, `invoices/new/page.tsx`, `createClient`, `audit/page.tsx`, `session.ts`, `kpi-card.tsx`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Should `public.businesses` be split into smaller, more focused modules?**
  _Cohesion score 0.1016949152542373 - nodes in this community are weakly interconnected._