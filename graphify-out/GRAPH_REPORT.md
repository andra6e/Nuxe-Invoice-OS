# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 314 files · ~234,171 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2465 nodes · 8846 edges · 95 communities (84 shown, 11 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 90 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `27ee581c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- PanelHeader
- dbErrorMessage
- app/layout.tsx
- Tablas base y permisos SQL
- cn
- public.businesses
- Modelo de datos documentado
- Decisiones y arquitectura
- rpc
- Bitácora y fases
- Integración continua
- public.businesses
- supabase/proxy.ts
- Configuración TypeScript
- README · Sistema Financiero 2027
- Prompt maestro
- import-wizard.tsx
- Design system
- Reglas financieras
- dependencies
- Button
- expense-actions.tsx
- public.exchange_rates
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
- queries.ts
- ImportWizard
- public.currencies
- Fase 08 · Portal
- Fase 03 · Facturación
- overview/page.tsx
- Matriz de permisos por rol
- renderInvoiceHtml
- import-report.tsx
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- actions/invitations.ts
- invitacion/[token]/page.tsx
- react
- zodFieldErrors
- lucide-react
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- Input
- auth.ts
- formatMoney
- paginateDocument
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- payments.ts
- Fase 09 · Hardening
- cn
- Fase 10 · Migración
- ref_node_path
- 20261226000012_portal.sql
- devDependencies
- public.save_service
- db/portal.test.ts
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- finance-settings.tsx
- zod
- notion-lines.mjs
- db/import.test.ts
- native.ts
- ToastApi
- Fase 11 · iOS (preparación)
- period.ts
- native.test.ts
- receipts/route.ts
- eslint
- class-variance-authority
- rates/route.ts
- createClient
- audit.ts
- Package.swift
- README.md
- vercel.json
- generated-rates.test.ts

## God Nodes (most connected - your core abstractions)
1. `Button()` - 141 edges
2. `createClient()` - 121 edges
3. `next` - 109 edges
4. `Panel()` - 99 edges
5. `PanelHeader()` - 98 edges
6. `public.businesses` - 96 edges
7. `cn()` - 91 edges
8. `lucide-react` - 87 edges
9. `public.currencies` - 82 edges
10. `formatMoney()` - 79 edges

## Surprising Connections (you probably didn't know these)
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `Primer acceso: bootstrap del Owner` --references--> `private.bootstrap_owner()`  [EXTRACTED]
  README.md → supabase/migrations/20261226000003_api.sql

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cierre de fase: bitácora, mapa de arquitectura y grafo** — docs_development_development_log_protocolo_por_fase, docs_development_architecture_map, docs_development_graphify_guide_actualizacion_del_grafo, docs_development_architecture_map_puente_app_base_de_datos [EXTRACTED 1.00]
- **Separación entre período de servicio, emisión y caja (planificado)** — docs_decisions_d_027, docs_financial_rules_bases_de_reconocimiento, docs_financial_rules_fechas_de_negocio, docs_financial_rules_metricas [EXTRACTED 1.00]
- **Acceso mínimo: el Team Member no ve importes ni datos de contacto** — docs_decisions_d_029, docs_decisions_d_037, docs_permissions_team_member, docs_permissions_reglas_de_aislamiento [INFERRED 0.85]
- **Escrituras de dinero seguras: funciones SQL, idempotencia y auditoría** — docs_decisions_d_003, docs_decisions_d_021, docs_decisions_d_022, docs_database_idempotency_keys, docs_database_audit_logs [INFERRED 0.85]
- **Guarda de precios de servicios de punta a punta** — docs_development_phases_phase_02_guarda_de_precio_de_servicios, supabase_migrations_20261226000005_service_price_guard_public_save_service, src_server_actions_services_createservice, src_server_actions_services_updateservice, src_components_services_services_manager [INFERRED 0.85]
- **Flujo de aceptación de invitación** — src_server_invitations_getinvitationpreview, supabase_migrations_20261226000003_api_public_invitation_preview, src_server_actions_invitations_acceptwithnewaccount, supabase_migrations_20261226000003_api_public_accept_invitation, docs_development_phases_phase_01_autenticacion_por_invitacion [INFERRED 0.95]

## Communities (95 total, 11 thin omitted)

### Community 0 - "PanelHeader"
Cohesion: 0.09
Nodes (52): BusinessesPage(), metadata, ClientPage(), metadata, ClientsPage(), first(), metadata, SearchParams (+44 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.26
Nodes (16): APIs y servicios, submit(), submit(), expenseCategorySchema, confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+8 more)

### Community 2 - "app/layout.tsx"
Cohesion: 0.22
Nodes (8): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister(), isNativeAgent()

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.08
Nodes (65): Mapa de arquitectura (estado real del código), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Triggers de la base (auditoría, updated_at, agencias, catálogo), Fase 01 · Foundation (+57 more)

### Community 4 - "cn"
Cohesion: 0.06
Nodes (66): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, radix-ui, AnalyticsLayout(), AppLayout(), Loading(), AuthLayout(), metadata (+58 more)

### Community 5 - "public.businesses"
Cohesion: 0.12
Nodes (38): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, agency_clients_end, audit, business_clients_client (+30 more)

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
Cohesion: 0.14
Nodes (26): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+18 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.07
Nodes (55): public.currencies, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment (+47 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.10
Nodes (19): @supabase/ssr, contentSecurityPolicy(), sessionCookieOptions, PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+11 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.14
Nodes (18): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), scripts/check-bundle.mjs: control de secretos en el bundle (+10 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.12
Nodes (30): Fase 0 Discovery, Fase 1 Foundation, Fase 10 Migración (planificado), Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado) (+22 more)

### Community 16 - "import-wizard.tsx"
Cohesion: 0.11
Nodes (24): build(), check(), Compared, CsvReport, DateOrder, Field, FieldType, IMPORT_FIELDS (+16 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, puppeteer-core@^26.3.0, radix-ui@^1.10.0 (+15 more)

### Community 20 - "Button"
Cohesion: 0.18
Nodes (37): NotFound(), NumberingDialog(), TaxRateDialog(), CategoryDialog(), MethodDialog(), ConfirmDialog(), ExpenseActions(), VoidDisbursementButton() (+29 more)

### Community 21 - "expense-actions.tsx"
Cohesion: 0.13
Nodes (37): Open, PayDialog(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField(), rateInput() (+29 more)

### Community 22 - "public.exchange_rates"
Cohesion: 0.13
Nodes (15): Lógica financiera existente (monedas, tasas, precios), exchange_rates_lookup, public.exchange_rates, public.set_exchange_rate(), private.apply_allocations(), private.receipt_path_input(), exchange_rates_one_override, expense_disbursements_rate (+7 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.12
Nodes (20): puppeteer-core, DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument, PAGE_HEIGHT (+12 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.08
Nodes (27): public.invoice_sequences, public.set_invoice_sequence(), audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number (+19 more)

### Community 27 - "public.invoices"
Cohesion: 0.10
Nodes (46): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+38 more)

### Community 28 - "restore.mjs"
Cohesion: 0.11
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.12
Nodes (6): public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.save_service(), public.sync_exchange_rates(), services_one_default

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (68): AllocationInput, amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, businessSettingsSchema, ClientBillingInput, clientBillingSchema (+60 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (76): H-2: Resumen consulta Supabase directamente, Módulo compartido (ui, forms, errores, tipos, lib), MembersPage(), metadata, AccessRow, InvitationRow(), INVITE_STATUS, MembersManager() (+68 more)

### Community 34 - "queries.ts"
Cohesion: 0.05
Nodes (70): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), EditExpensePage(), metadata, metadata, NewExpensePage(), metadata, RecurringPage(), metadata (+62 more)

### Community 35 - "ImportWizard"
Cohesion: 0.27
Nodes (9): add(), readText(), autoMap(), guessKind(), score(), parseCsv(), endCell(), endRecord() (+1 more)

### Community 36 - "public.currencies"
Cohesion: 0.10
Nodes (40): getPortalPayments(), audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique (+32 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

### Community 39 - "overview/page.tsx"
Cohesion: 0.06
Nodes (66): CurrencyReportPage(), KINDS, metadata, DetailPage(), metadata, Cells, csv(), denied() (+58 more)

### Community 40 - "Matriz de permisos por rol"
Cohesion: 0.21
Nodes (9): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+1 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.17
Nodes (21): formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal(), rescale() (+13 more)

### Community 42 - "import-report.tsx"
Cohesion: 0.11
Nodes (24): ImportDetailPage(), metadata, Notice(), PAD, TrendChart(), money(), path(), x() (+16 more)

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

### Community 47 - "actions/invitations.ts"
Cohesion: 0.24
Nodes (16): CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), SwitchAccountButton(), useSubmit() (+8 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.16
Nodes (26): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+18 more)

### Community 49 - "react"
Cohesion: 0.08
Nodes (43): H-4: componentes con más dependencias, react, LinkEndClientDialog(), newDefaults, ClientFilters(), BusinessOption, ClientFormDialog(), empty() (+35 more)

### Community 50 - "zodFieldErrors"
Cohesion: 0.27
Nodes (11): Uso de Supabase Auth, GET(), assertPublicEnv(), publicEnv, recoverSchema, safeNext(), changePassword(), requestPasswordReset() (+3 more)

### Community 51 - "lucide-react"
Cohesion: 0.14
Nodes (14): lucide-react, decimalsOf(), ExpenseForm(), GenerateRecurringButton(), BusinessOption, FREQUENCY_LABEL, ReceiptInput(), UrlSelect (+6 more)

### Community 52 - "mobile/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @capacitor/app@9.0.3, @capacitor/core@9.2.1, @capacitor/filesystem@9.0.0, @capacitor/ios@9.2.1, @capacitor/share@9.0.3, devDependencies, @capacitor/cli@9.2.1 (+16 more)

### Community 53 - "harness.ts"
Cohesion: 0.26
Nodes (15): vitest, addMember(), ANON, as(), createTestDb(), createUser(), seedOrganization(), select() (+7 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+6 more)

### Community 55 - "Input"
Cohesion: 0.10
Nodes (44): @hookform/resolvers, react-hook-form, metadata, ProfilePage(), metadata, PortalAccountPage(), LoginForm(), NewPasswordForm() (+36 more)

### Community 56 - "auth.ts"
Cohesion: 0.17
Nodes (13): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+5 more)

### Community 57 - "formatMoney"
Cohesion: 0.07
Nodes (53): next, money(), money(), Debtors(), DeliverablesPage(), first(), metadata, SearchParams (+45 more)

### Community 58 - "paginateDocument"
Cohesion: 0.40
Nodes (15): paginateDocument(), bodyHeight(), continuedGroup(), fits(), heightOf(), isFresh(), newPage(), openTable() (+7 more)

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 60 - "Guía de Graphify del proyecto"
Cohesion: 0.18
Nodes (7): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql, Límite: el parser SQL crea nodos falsos y no llega a columnas

### Community 61 - "payments.ts"
Cohesion: 0.26
Nodes (13): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, reasonSchema, allocatePayment(), done(), recordPayment() (+5 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "cn"
Cohesion: 0.18
Nodes (13): buildPreview(), clientDefaults(), emptyLine(), InvoiceEditor(), pickClient(), setPeriod(), ITEM_TYPE_LABEL, Line (+5 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "20261226000012_portal.sql"
Cohesion: 0.23
Nodes (11): audit, client_users_org_client, client_users_user, invitations_client, private.portal_client_ids(), private.portal_invoices(), public.client_users, public.invite_client_user() (+3 more)

### Community 67 - "devDependencies"
Cohesion: 0.11
Nodes (22): devDependencies, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~6.0.3 (+14 more)

### Community 68 - "public.save_service"
Cohesion: 0.11
Nodes (11): H-5: save_service definido en las migraciones 4 y 5, public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.list_deliverables(), public.preview_rate_impact(), public.get_report_rows() (+3 more)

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

### Community 73 - "finance-settings.tsx"
Cohesion: 0.29
Nodes (10): BusinessSettingsPage(), metadata, formatNumber(), NumberingPanel(), TaxRatesPanel(), ExpenseCategoriesPanel(), METHOD_KIND_LABEL, PaymentMethodsPanel() (+2 more)

### Community 74 - "zod"
Cohesion: 0.12
Nodes (16): Puntos centrales del sistema, zod, GET(), notFound(), TABLES, ActionResult, exchangeRateSchema, serviceSchema (+8 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "native.ts"
Cohesion: 0.28
Nodes (11): download(), NativeBridge(), clearShared(), deepLinkPath(), fileNameFrom(), Listener, NativePlugins, nativePlugins() (+3 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "period.ts"
Cohesion: 0.28
Nodes (14): addDays(), addMonths(), calendar(), daysBetween(), isDate(), iso(), lastDay(), MONTHS (+6 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.24
Nodes (10): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+2 more)

### Community 84 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 87 - "rates/route.ts"
Cohesion: 0.29
Nodes (8): digest(), dynamic, GET(), maxDuration, isPublicPath(), fetchUsdRates(), RATE_PROVIDER, urls()

### Community 90 - "createClient"
Cohesion: 0.14
Nodes (45): submit(), toggle(), link(), toggle(), save(), invoiceDraftSchema, taxRateSchema, createClient() (+37 more)

### Community 91 - "audit.ts"
Cohesion: 0.29
Nodes (7): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `F6 Anulación con motivo (planificado)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 656 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `react`, `harness.ts`, `formatMoney`, `public.save_service`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PanelHeader` be split into smaller, more focused modules?**
  _Cohesion score 0.08610400682011936 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `cn`, `public.businesses`, `Modelo de datos documentado`, `Bitácora y fases`, `public.businesses`, `README · Sistema Financiero 2027`, `public.exchange_rates`, `ref_node_path`?**
  _High betweenness centrality (0.103) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.07846018219218337 - nodes in this community are weakly interconnected._
- **Why does `next` connect `formatMoney` to `PanelHeader`, `dbErrorMessage`, `app/layout.tsx`, `cn`, `supabase/proxy.ts`, `dependencies`, `Button`, `expense-actions.tsx`, `schemas.ts`, `types.ts`, `queries.ts`, `overview/page.tsx`, `import-report.tsx`, `next.config.ts`, `actions/invitations.ts`, `invitacion/[token]/page.tsx`, `react`, `zodFieldErrors`, `lucide-react`, `Input`, `auth.ts`, `payments.ts`, `cn`, `devDependencies`, `finance-settings.tsx`, `zod`, `createClient`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.05733482642777156 - nodes in this community are weakly interconnected._