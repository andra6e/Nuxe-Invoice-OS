# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 377 files · ~293,048 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 3000 nodes · 11009 edges · 109 communities (100 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `77cc6c68`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Panel
- dbErrorMessage
- invoice-share.tsx
- Tablas base y permisos SQL
- 20261226000010_currency.sql
- public.businesses
- Modelo de datos documentado
- Decisiones y arquitectura
- rpc
- Bitácora y fases
- Integración continua
- public.businesses
- Button
- Configuración TypeScript
- README · Sistema Financiero 2027
- Prompt maestro
- import-wizard.tsx
- Design system
- Reglas financieras
- dependencies
- Button
- command-palette.tsx
- lucide-react
- invoice-document.ts
- Scripts de npm
- user-menu.tsx
- Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro
- public.invoices
- restore.mjs
- 20261226000016_generated_rates.sql
- postcss.config.mjs
- schemas.ts
- types.ts
- queries.ts
- invoice-quick.tsx
- public.payments
- Fase 08 · Portal
- 20261226000015_import.sql
- analytics/page.tsx
- app/layout.tsx
- ImportWizard
- trend-chart.tsx
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- NativeSelect
- sharing.ts
- login/page.tsx
- invoice-history.ts
- services-manager.tsx
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- invoice-table.tsx
- PRODUCT_SPEC.md
- invoice-editor.tsx
- rates/route.ts
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- cn
- Fase 09 · Hardening
- formatMoney
- Fase 10 · Migración
- next
- (app)/invoices/[id]/page.tsx
- devDependencies
- public.revert_import
- audit.ts
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- period.ts
- file/route.ts
- notion-lines.mjs
- db/import.test.ts
- supabase/proxy.ts
- app-frame.tsx
- Fase 11 · iOS (preparación)
- paginateDocument
- invoices.ts
- receipts/route.ts
- payments.ts
- Fase 03 · Facturación
- native.test.ts
- ringPath
- actions/invitations.ts
- createClient
- react
- pagination.test.ts
- toCsv
- recent-movements.tsx
- auth.ts
- Package.swift
- README.md
- vercel.json
- native.test.ts
- db/portal.test.ts
- generated-rates.test.ts
- InvoiceLines
- edit-issued.test.ts
- periods-movements.test.ts
- 20261226000020_invoice_sharing.sql
- db/quick-edit.test.ts
- database.ts

## God Nodes (most connected - your core abstractions)
1. `Button()` - 168 edges
2. `cn()` - 142 edges
3. `createClient()` - 133 edges
4. `next` - 125 edges
5. `Panel()` - 114 edges
6. `formatMoney()` - 113 edges
7. `public.businesses` - 104 edges
8. `PanelHeader()` - 103 edges
9. `lucide-react` - 101 edges
10. `public.invoices` - 95 edges

## Surprising Connections (you probably didn't know these)
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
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

## Communities (109 total, 9 thin omitted)

### Community 0 - "Panel"
Cohesion: 0.08
Nodes (58): BusinessesPage(), metadata, ClientPage(), metadata, ClientsPage(), first(), metadata, ORDER (+50 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.26
Nodes (16): APIs y servicios, submit(), submit(), expenseCategorySchema, confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+8 more)

### Community 2 - "invoice-share.tsx"
Cohesion: 0.05
Nodes (70): DownloadButton(), download(), CopyStep(), copy(), Done(), EmailStep(), openMail(), remember() (+62 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.06
Nodes (64): Triggers de la base (auditoría, updated_at, agencias, catálogo), Alta de negocios con idempotencia, Autenticación por invitación, audit_logs_entity, audit_logs_org, business_members_user, exchange_rates_lookup, invitations_org (+56 more)

### Community 4 - "20261226000010_currency.sql"
Cohesion: 0.13
Nodes (15): Lógica financiera existente (monedas, tasas, precios), public.exchange_rates, public.set_exchange_rate(), private.apply_allocations(), private.receipt_path_input(), exchange_rates_one_override, expense_disbursements_rate, payment_allocations_rate (+7 more)

### Community 5 - "public.businesses"
Cohesion: 0.08
Nodes (57): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses, public.save_business(), agency_clients_end (+49 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.09
Nodes (39): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+31 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.07
Nodes (14): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+6 more)

### Community 8 - "rpc"
Cohesion: 0.10
Nodes (30): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+22 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.18
Nodes (22): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+14 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.07
Nodes (55): public.currencies, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment (+47 more)

### Community 12 - "Button"
Cohesion: 0.11
Nodes (38): @hookform/resolvers, react-hook-form, metadata, ProfilePage(), metadata, PortalAccountPage(), LoginForm(), NewPasswordForm() (+30 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.11
Nodes (20): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Permisos y matriz de acceso, Reglas de aislamiento multi-tenant, scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso (+12 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.12
Nodes (30): Fase 0 Discovery, Fase 1 Foundation, Fase 10 Migración (planificado), Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado) (+22 more)

### Community 16 - "import-wizard.tsx"
Cohesion: 0.12
Nodes (22): LoadedFile, Compared, CsvReport, DateOrder, Field, FieldType, IMPORT_FIELDS, IMPORT_KINDS (+14 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, react@^19.3.1 (+14 more)

### Community 20 - "Button"
Cohesion: 0.16
Nodes (40): NotFound(), AccentPicker(), ACCENTS, NumberingDialog(), TaxRateDialog(), CategoryDialog(), MethodDialog(), defaults (+32 more)

### Community 21 - "command-palette.tsx"
Cohesion: 0.12
Nodes (15): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, radix-ui@^1.10.0, motion, radix-ui, normalize(), SETTINGS_LINKS, SettingsLink (+7 more)

### Community 22 - "lucide-react"
Cohesion: 0.07
Nodes (51): lucide-react, DeliverablesPage(), first(), metadata, SearchParams, AppError(), ASC_FIRST, InvoicesPage() (+43 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.10
Nodes (38): Archivos modificados, formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal() (+30 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "user-menu.tsx"
Cohesion: 0.18
Nodes (24): Módulo Sesión y shell, Row(), StatusMenu(), ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup (+16 more)

### Community 27 - "public.invoices"
Cohesion: 0.07
Nodes (48): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+40 more)

### Community 28 - "restore.mjs"
Cohesion: 0.07
Nodes (25): config, data, dir, files, project, rows, findings, patterns (+17 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.09
Nodes (13): private.rate_gaps(), public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.save_service(), public.sync_exchange_rates(), services_one_default, private.invoice_scope() (+5 more)

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (67): amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, businessSettingsSchema, ClientBillingInput, clientBillingSchema, clientContactSchema (+59 more)

### Community 33 - "types.ts"
Cohesion: 0.03
Nodes (65): METHOD_KIND_LABEL, GenerateRecurringButton(), BusinessOption, FREQUENCY_LABEL, FieldErrors, RoleKey, getPortalInvoices(), PortalQuery (+57 more)

### Community 34 - "queries.ts"
Cohesion: 0.06
Nodes (69): AnalyticsLayout(), BusinessSettingsPage(), metadata, Section(), EditExpensePage(), metadata, metadata, NewExpensePage() (+61 more)

### Community 35 - "invoice-quick.tsx"
Cohesion: 0.11
Nodes (34): owed(), Actions(), AddPaymentButton(), CellEditor(), Common, nameOf(), PaidForm(), shown() (+26 more)

### Community 36 - "public.payments"
Cohesion: 0.09
Nodes (40): getPortalPayments(), public.set_invoice_sequence(), audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment (+32 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.15
Nodes (13): APIs y servicios, Archivos creados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal, Funcionalidades implementadas (+5 more)

### Community 38 - "20261226000015_import.sql"
Cohesion: 0.11
Nodes (23): audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number, import_rows_once, invoices_import (+15 more)

### Community 39 - "analytics/page.tsx"
Cohesion: 0.07
Nodes (60): CurrencyReportPage(), HUES, KINDS, metadata, chartFor(), DetailPage(), metadata, Cells (+52 more)

### Community 40 - "app/layout.tsx"
Cohesion: 0.22
Nodes (8): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister(), isNativeAgent()

### Community 41 - "ImportWizard"
Cohesion: 0.16
Nodes (22): FileCard(), ImportWizard(), add(), build(), change(), check(), update(), readText() (+14 more)

### Community 42 - "trend-chart.tsx"
Cohesion: 0.11
Nodes (25): ChartPanel(), Chip(), hues, Key, PAD, Point, TrendChart(), line() (+17 more)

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

### Community 47 - "NativeSelect"
Cohesion: 0.10
Nodes (41): ExpenseActions(), Open, PayDialog(), decimalsOf(), ExpenseForm(), chosenRate(), defaultRate(), EMPTY_RATE (+33 more)

### Community 48 - "sharing.ts"
Cohesion: 0.14
Nodes (31): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, TEMPLATE_VERSION (+23 more)

### Community 49 - "login/page.tsx"
Cohesion: 0.15
Nodes (14): GET(), LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage() (+6 more)

### Community 50 - "invoice-history.ts"
Cohesion: 0.29
Nodes (9): activityEvents(), activityTitle(), CHANNEL, day(), InvoiceEvent, invoiceHistory(), Source, InvoiceActivity (+1 more)

### Community 51 - "services-manager.tsx"
Cohesion: 0.11
Nodes (24): BusinessOption, ClientFormDialog(), empty(), fromClient(), Props, useSimilarClients(), ServicesManager(), CLIENT_STATUS_LABEL (+16 more)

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
Cohesion: 0.10
Nodes (27): Loading(), Block(), Loading(), Loading(), CellField, EditableCell(), OpenCell, BusinessMark (+19 more)

### Community 56 - "PRODUCT_SPEC.md"
Cohesion: 0.18
Nodes (13): Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Rol Team Member, Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto (+5 more)

### Community 57 - "invoice-editor.tsx"
Cohesion: 0.12
Nodes (24): buildPreview(), clientDefaults(), InvoiceEditor(), changeIssue(), money(), pickClient(), section(), setPeriod() (+16 more)

### Community 58 - "rates/route.ts"
Cohesion: 0.33
Nodes (7): digest(), dynamic, GET(), maxDuration, fetchUsdRates(), RATE_PROVIDER, urls()

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 60 - "Guía de Graphify del proyecto"
Cohesion: 0.12
Nodes (14): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), Mapa de arquitectura (estado real del código), Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), H-2: Resumen consulta Supabase directamente, Módulo Acceso, Módulo compartido (ui, forms, errores, tipos, lib), Módulo Negocios (+6 more)

### Community 61 - "cn"
Cohesion: 0.12
Nodes (25): ImportDetailPage(), metadata, MessagesPage(), metadata, Notice(), KEEP, TABS, KpiCard() (+17 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "formatMoney"
Cohesion: 0.12
Nodes (21): money(), Aging(), DebtorList(), Debtors(), debtParts(), metadata, ReceivablesPage(), money() (+13 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "next"
Cohesion: 0.19
Nodes (18): next, Client, ClientBreakdown(), pctText(), Row(), Donut(), Slice, SliceState (+10 more)

### Community 66 - "(app)/invoices/[id]/page.tsx"
Cohesion: 0.16
Nodes (19): InvoicePage(), money(), maxDuration, metadata, Notice(), InvoiceFrame(), goTo(), pageTop() (+11 more)

### Community 67 - "devDependencies"
Cohesion: 0.10
Nodes (26): devDependencies, eslint@^10.17.0, eslint-config-next@^16.5.3, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4 (+18 more)

### Community 68 - "public.revert_import"
Cohesion: 0.09
Nodes (16): H-5: save_service definido en las migraciones 4 y 5, public.save_service(), public.save_service(), public.public_invoice_by_token(), private.receipt_allowed(), public.save_payment_method(), public.get_payment(), public.list_deliverables() (+8 more)

### Community 69 - "audit.ts"
Cohesion: 0.24
Nodes (8): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL, contentSecurityPolicy()

### Community 70 - "invoices.test.ts"
Cohesion: 0.33
Nodes (8): draft(), getInvoice(), issue(), line(), newClient(), newEndClient(), save(), shared()

### Community 71 - "benchmark-db.mjs"
Cohesion: 0.20
Nodes (9): @electric-sql/pglite@^0.6.4, @electric-sql/pglite, ALL, as(), bus, cases, INVOICES, one() (+1 more)

### Community 72 - "Despliegue, copias y recuperación"
Cohesion: 0.12
Nodes (15): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, 7. Corte: pasar de la v1 al sistema nuevo, Despliegue, copias y recuperación (+7 more)

### Community 73 - "period.ts"
Cohesion: 0.16
Nodes (22): PeriodChange, PeriodPicker(), addDays(), addMonths(), calendar(), capitalize(), daysBetween(), isDate() (+14 more)

### Community 74 - "file/route.ts"
Cohesion: 0.08
Nodes (33): BASES, build(), clients(), denied(), GET(), monthly(), ExportList(), button() (+25 more)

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
Cohesion: 0.12
Nodes (28): AuthLayout(), metadata, PortalLayout(), APP_NAME, Logo(), LOGO_PATHS, Wordmark(), ITEMS (+20 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "paginateDocument"
Cohesion: 0.40
Nodes (15): paginateDocument(), bodyHeight(), continuedGroup(), fits(), heightOf(), isFresh(), newPage(), openTable() (+7 more)

### Community 82 - "invoices.ts"
Cohesion: 0.10
Nodes (24): submit(), DATE_FIELDS, DATE_PARAMS, DateParam, InvoiceDateField, InvoiceFilters, SORT_PARAMS, SortParam (+16 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.18
Nodes (13): zod, GET(), notFound(), TABLES, json(), POST(), detectReceiptType(), RECEIPT_ACCEPT (+5 more)

### Community 84 - "payments.ts"
Cohesion: 0.26
Nodes (13): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, reasonSchema, allocatePayment(), done(), recordPayment() (+5 more)

### Community 86 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

### Community 88 - "ringPath"
Cohesion: 0.39
Nodes (7): at(), donutArcs(), ringPath(), a0(), a1(), big(), pad()

### Community 89 - "actions/invitations.ts"
Cohesion: 0.21
Nodes (18): Uso de Supabase Auth, CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), SwitchAccountButton() (+10 more)

### Community 90 - "createClient"
Cohesion: 0.13
Nodes (49): toggle(), link(), toggle(), save(), serviceSchema, createClient(), changePassword(), requestPasswordReset() (+41 more)

### Community 91 - "react"
Cohesion: 0.11
Nodes (28): H-4: componentes con más dependencias, react, formatNumber(), NumberingPanel(), newDefaults, InviteClientDialog(), useActionForm(), InviteDialog() (+20 more)

### Community 92 - "pagination.test.ts"
Cohesion: 0.17
Nodes (9): puppeteer-core@^26.3.0, puppeteer-core, DocumentItem, LOCAL_BROWSERS, item(), Layout, layout(), payment (+1 more)

### Community 93 - "toCsv"
Cohesion: 0.43
Nodes (4): csvCell(), toCsv(), importReportCsv(), templateCsv()

### Community 94 - "recent-movements.tsx"
Cohesion: 0.10
Nodes (29): metadata, OverviewPage(), money(), FILTERS, Found, RecentMovements(), column(), toggle() (+21 more)

### Community 95 - "auth.ts"
Cohesion: 0.16
Nodes (15): Módulo Ajustes, Puntos centrales del sistema, ActionResult, assertPublicEnv(), publicEnv, clientInviteSchema, exchangeRateSchema, memberAccessSchema (+7 more)

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 100 - "native.test.ts"
Cohesion: 0.22
Nodes (15): downloadCsv(), download(), NativeBridge(), canShareFile(), InvoiceFile, openShareSheet(), clearShared(), deepLinkPath() (+7 more)

### Community 101 - "db/portal.test.ts"
Cohesion: 0.24
Nodes (8): draft(), inv, invite(), invoice(), keys(), list(), pay(), portalUser()

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 103 - "InvoiceLines"
Cohesion: 0.16
Nodes (17): Form, InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap(), undo() (+9 more)

### Community 104 - "edit-issued.test.ts"
Cohesion: 0.33
Nodes (4): get(), issued(), pay(), save()

### Community 106 - "periods-movements.test.ts"
Cohesion: 0.39
Nodes (5): call(), draft(), id, issue(), pay()

### Community 107 - "20261226000020_invoice_sharing.sql"
Cohesion: 0.26
Nodes (10): guard, invoice_activity_invoice, invoice_activity_key, private.business_json(), private.guard_invoice_activity(), public.finish_invoice_email(), public.invoice_activity, public.list_invoice_activity() (+2 more)

### Community 108 - "db/quick-edit.test.ts"
Cohesion: 0.22
Nodes (10): as(), select(), draft(), edit(), get(), issued(), Item, payments() (+2 more)

### Community 112 - "database.ts"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `F6 Anulación con motivo (planificado)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 780 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `lucide-react`, `services-manager.tsx`, `harness.ts`, `public.revert_import`?**
  _High betweenness centrality (0.154) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Panel` be split into smaller, more focused modules?**
  _Cohesion score 0.07518796992481203 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `Panel`, `dbErrorMessage`, `invoice-share.tsx`, `Button`, `import-wizard.tsx`, `dependencies`, `Button`, `command-palette.tsx`, `lucide-react`, `user-menu.tsx`, `types.ts`, `queries.ts`, `invoice-quick.tsx`, `analytics/page.tsx`, `app/layout.tsx`, `trend-chart.tsx`, `next.config.ts`, `NativeSelect`, `sharing.ts`, `login/page.tsx`, `services-manager.tsx`, `invoice-table.tsx`, `invoice-editor.tsx`, `cn`, `formatMoney`, `(app)/invoices/[id]/page.tsx`, `devDependencies`, `file/route.ts`, `supabase/proxy.ts`, `app-frame.tsx`, `invoices.ts`, `payments.ts`, `actions/invitations.ts`, `createClient`, `react`, `recent-movements.tsx`, `auth.ts`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `invoice-share.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05495151337055539 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `harness.ts` to `Panel`, `invoice-share.tsx`, `rpc`, `lucide-react`, `invoice-document.ts`, `restore.mjs`, `schemas.ts`, `invoice-quick.tsx`, `ImportWizard`, `NativeSelect`, `rates/route.ts`, `devDependencies`, `audit.ts`, `invoices.test.ts`, `file/route.ts`, `db/import.test.ts`, `app-frame.tsx`, `native.test.ts`, `ringPath`, `pagination.test.ts`, `toCsv`, `recent-movements.tsx`, `db/portal.test.ts`, `generated-rates.test.ts`, `edit-issued.test.ts`, `periods-movements.test.ts`, `db/quick-edit.test.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06050420168067227 - nodes in this community are weakly interconnected._