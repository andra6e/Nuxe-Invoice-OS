# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 339 files · ~257,196 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2667 nodes · 9610 edges · 108 communities (100 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 90 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3b713b9c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Panel
- dbErrorMessage
- app/layout.tsx
- Tablas base y permisos SQL
- user-menu.tsx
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
- invoices/page.tsx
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
- queries.ts
- ImportWizard
- public.currencies
- Fase 08 · Portal
- Fase 03 · Facturación
- overview/page.tsx
- Matriz de permisos por rol
- renderInvoiceHtml
- trend-chart.tsx
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- login/page.tsx
- invitacion/[token]/page.tsx
- agency-links.tsx
- zod
- expense-form.tsx
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- Input
- auth.ts
- formatMoney
- paginateDocument
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- portal/page.tsx
- Fase 09 · Hardening
- cn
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
- members.ts
- notion-lines.mjs
- db/import.test.ts
- native.ts
- app-frame.tsx
- Fase 11 · iOS (preparación)
- invoice-table.tsx
- import-report.tsx
- receipts/route.ts
- payments.ts
- [slug]/settings/page.tsx
- rates/route.ts
- client-breakdown.tsx
- Skeleton
- createClient
- audit.ts
- command-palette.tsx
- InvoiceLines
- PROGRESS.md
- toCsv
- Package.swift
- README.md
- vercel.json
- database.ts
- movement-table.tsx
- generated-rates.test.ts
- kpi-card.tsx
- periods-movements.test.ts
- App iOS
- portal/layout.tsx
- Tabla expenses (planificado)

## God Nodes (most connected - your core abstractions)
1. `Button()` - 151 edges
2. `createClient()` - 125 edges
3. `cn()` - 117 edges
4. `next` - 114 edges
5. `Panel()` - 105 edges
6. `public.businesses` - 100 edges
7. `PanelHeader()` - 96 edges
8. `formatMoney()` - 94 edges
9. `lucide-react` - 93 edges
10. `public.currencies` - 90 edges

## Surprising Connections (you probably didn't know these)
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `Primer acceso: bootstrap del Owner` --references--> `private.bootstrap_owner()`  [EXTRACTED]
  README.md → supabase/migrations/20261226000003_api.sql
- `Puntos centrales del sistema` --references--> `createClient()`  [EXTRACTED]
  docs/development/ARCHITECTURE_MAP.md → src/lib/supabase/server.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cierre de fase: bitácora, mapa de arquitectura y grafo** — docs_development_development_log_protocolo_por_fase, docs_development_architecture_map, docs_development_graphify_guide_actualizacion_del_grafo, docs_development_architecture_map_puente_app_base_de_datos [EXTRACTED 1.00]
- **Separación entre período de servicio, emisión y caja (planificado)** — docs_decisions_d_027, docs_financial_rules_bases_de_reconocimiento, docs_financial_rules_fechas_de_negocio, docs_financial_rules_metricas [EXTRACTED 1.00]
- **Acceso mínimo: el Team Member no ve importes ni datos de contacto** — docs_decisions_d_029, docs_decisions_d_037, docs_permissions_team_member, docs_permissions_reglas_de_aislamiento [INFERRED 0.85]
- **Escrituras de dinero seguras: funciones SQL, idempotencia y auditoría** — docs_decisions_d_003, docs_decisions_d_021, docs_decisions_d_022, docs_database_idempotency_keys, docs_database_audit_logs [INFERRED 0.85]
- **Guarda de precios de servicios de punta a punta** — docs_development_phases_phase_02_guarda_de_precio_de_servicios, supabase_migrations_20261226000005_service_price_guard_public_save_service, src_server_actions_services_createservice, src_server_actions_services_updateservice, src_components_services_services_manager [INFERRED 0.85]
- **Flujo de aceptación de invitación** — src_server_invitations_getinvitationpreview, supabase_migrations_20261226000003_api_public_invitation_preview, src_server_actions_invitations_acceptwithnewaccount, supabase_migrations_20261226000003_api_public_accept_invitation, docs_development_phases_phase_01_autenticacion_por_invitacion [INFERRED 0.95]

## Communities (108 total, 8 thin omitted)

### Community 0 - "Panel"
Cohesion: 0.07
Nodes (61): Aging(), Debtors(), BusinessesPage(), metadata, ClientPage(), metadata, ClientsPage(), first() (+53 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.26
Nodes (16): APIs y servicios, submit(), submit(), expenseCategorySchema, confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+8 more)

### Community 2 - "app/layout.tsx"
Cohesion: 0.23
Nodes (7): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister()

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.07
Nodes (73): Mapa de arquitectura (estado real del código), Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Triggers de la base (auditoría, updated_at, agencias, catálogo) (+65 more)

### Community 4 - "user-menu.tsx"
Cohesion: 0.29
Nodes (17): Row(), ScopeOption, ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem() (+9 more)

### Community 5 - "public.businesses"
Cohesion: 0.10
Nodes (54): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses, agency_clients_end, audit (+46 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.10
Nodes (35): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+27 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.07
Nodes (14): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+6 more)

### Community 8 - "rpc"
Cohesion: 0.11
Nodes (24): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+16 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.17
Nodes (20): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+12 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.08
Nodes (46): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+38 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.20
Nodes (10): @supabase/ssr@^0.12.7, @supabase/ssr, sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies() (+2 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.24
Nodes (12): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), Puesta en marcha con el Owner (organización Nuxe y dos negocios) (+4 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.13
Nodes (30): Fase 0 Discovery, Fase 1 Foundation, Fase 10 Migración (planificado), Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado) (+22 more)

### Community 16 - "import-wizard.tsx"
Cohesion: 0.12
Nodes (28): LoadedFile, Compared, CsvReport, DateOrder, Field, FieldType, IMPORT_FIELDS, IMPORT_KINDS (+20 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.10
Nodes (21): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, radix-ui@^1.10.0 (+13 more)

### Community 20 - "Button"
Cohesion: 0.15
Nodes (44): NotFound(), AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), useSubmit(), NumberingDialog(), TaxRateDialog(), CategoryDialog() (+36 more)

### Community 21 - "expense-actions.tsx"
Cohesion: 0.11
Nodes (43): Open, PayDialog(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField(), rateInput() (+35 more)

### Community 22 - "invoices/page.tsx"
Cohesion: 0.09
Nodes (29): DeliverablesPage(), first(), metadata, SearchParams, KINDS, metadata, MovementsPage(), OPTIONS (+21 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.12
Nodes (24): puppeteer-core@^26.3.0, puppeteer-core, DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument (+16 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.12
Nodes (21): audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number, import_rows_once, invoices_import (+13 more)

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.10
Nodes (18): guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list, private.guard_business_client() (+10 more)

### Community 28 - "restore.mjs"
Cohesion: 0.10
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.07
Nodes (15): private.generated_ops(), private.line_ops(), private.rate_gaps(), public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.save_service(), public.sync_exchange_rates() (+7 more)

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (65): amountText, BusinessInput, BusinessSettingsInput, businessSettingsSchema, ClientBillingInput, clientBillingSchema, ClientInput, ClientInviteInput (+57 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (68): H-2: Resumen consulta Supabase directamente, Módulo compartido (ui, forms, errores, tipos, lib), RoleKey, AnalyticsSection, ClientListQuery, ExpenseListQuery, InvoiceListQuery, PaymentListQuery (+60 more)

### Community 34 - "queries.ts"
Cohesion: 0.05
Nodes (62): motion, next, AnalyticsLayout(), EditExpensePage(), metadata, metadata, NewExpensePage(), metadata (+54 more)

### Community 35 - "ImportWizard"
Cohesion: 0.18
Nodes (16): downloadCsv(), FileCard(), ImportWizard(), add(), build(), change(), check(), update() (+8 more)

### Community 36 - "public.currencies"
Cohesion: 0.07
Nodes (71): public.currencies, audit, public.create_public_link(), public.delete_invoice_draft(), public.get_invoice(), public.invoice_snapshots, public.invoices, public.public_invoice_by_token() (+63 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "Fase 03 · Facturación"
Cohesion: 0.13
Nodes (15): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+7 more)

### Community 39 - "overview/page.tsx"
Cohesion: 0.08
Nodes (55): CurrencyReportPage(), KINDS, metadata, DetailPage(), metadata, Cells, csv(), denied() (+47 more)

### Community 40 - "Matriz de permisos por rol"
Cohesion: 0.16
Nodes (13): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+5 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.17
Nodes (21): formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal(), rescale() (+13 more)

### Community 42 - "trend-chart.tsx"
Cohesion: 0.09
Nodes (21): Chip(), Key, PAD, Point, TrendChart(), line(), money(), x() (+13 more)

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
Cohesion: 0.18
Nodes (21): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+13 more)

### Community 49 - "agency-links.tsx"
Cohesion: 0.12
Nodes (24): H-4: componentes con más dependencias, newDefaults, BusinessOption, ClientFormDialog(), empty(), fromClient(), Props, useSimilarClients() (+16 more)

### Community 50 - "zod"
Cohesion: 0.21
Nodes (13): zod, GET(), notFound(), TABLES, passwordSchema, accept(), acceptAsCurrentUser(), acceptWithExistingAccount() (+5 more)

### Community 51 - "expense-form.tsx"
Cohesion: 0.12
Nodes (18): ExportList(), button(), download(), What, decimalsOf(), GenerateRecurringButton(), BusinessOption, FREQUENCY_LABEL (+10 more)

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
Cohesion: 0.12
Nodes (31): @hookform/resolvers, react-hook-form, metadata, ProfilePage(), metadata, PortalAccountPage(), LoginForm(), NewPasswordForm() (+23 more)

### Community 56 - "auth.ts"
Cohesion: 0.16
Nodes (17): Uso de Supabase Auth, Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), @supabase/supabase-js, GET(), CLOSED, InvitationPage(), metadata, SwitchAccountButton() (+9 more)

### Community 57 - "formatMoney"
Cohesion: 0.06
Nodes (54): money(), money(), money(), InvoicePage(), money(), metadata, Notice(), money() (+46 more)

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
Cohesion: 0.17
Nodes (17): metadata, PortalHome(), STATUS, metadata, PortalPaymentsPage(), FilterLinks(), portalHref(), portalParams() (+9 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "cn"
Cohesion: 0.08
Nodes (38): lucide-react, react, AccentPicker(), ACCENTS, BusinessSettingsForm(), formSchema, FormValues, defaults (+30 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "20261226000010_currency.sql"
Cohesion: 0.10
Nodes (13): private.receipt_path_input(), exchange_rates_one_override, expense_disbursements_rate, payment_allocations_rate, private.expense_disbursed(), private.explicit_rate(), private.rate_on(), private.report_currency() (+5 more)

### Community 67 - "devDependencies"
Cohesion: 0.10
Nodes (26): devDependencies, eslint@^10.17.0, eslint-config-next@^16.5.3, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4 (+18 more)

### Community 68 - "public.save_service"
Cohesion: 0.08
Nodes (14): H-5: save_service definido en las migraciones 4 y 5, private.rate_limits, private.hit_rate_limit(), public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.preview_rate_impact() (+6 more)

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
Cohesion: 0.25
Nodes (8): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, 7. Corte: pasar de la v1 al sistema nuevo, Despliegue, copias y recuperación

### Community 73 - "file/route.ts"
Cohesion: 0.09
Nodes (29): BASES, build(), clients(), denied(), GET(), monthly(), Col, EXPORT_COLUMNS (+21 more)

### Community 74 - "members.ts"
Cohesion: 0.16
Nodes (11): Puntos centrales del sistema, ActionResult, clientInviteSchema, exchangeRateSchema, inviteSchema, memberAccessSchema, previewRateImpact(), importSchema (+3 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "native.ts"
Cohesion: 0.16
Nodes (14): dynamic, GET(), download(), NativeBridge(), clearShared(), deepLinkPath(), fileNameFrom(), isNativeAgent() (+6 more)

### Community 78 - "app-frame.tsx"
Cohesion: 0.17
Nodes (20): Problemas encontrados y soluciones, Wordmark(), AppFrame(), AppFrameProps, MobileNav(), MoreLink(), tab(), isActive() (+12 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "invoice-table.tsx"
Cohesion: 0.09
Nodes (35): ASC_FIRST, InvoicesPage(), metadata, PeriodPicker(), DATE_FIELDS, DATE_PARAMS, DateParam, InvoiceDateField (+27 more)

### Community 82 - "import-report.tsx"
Cohesion: 0.20
Nodes (13): ImportDetailPage(), metadata, Compare(), cell(), CompareRow, DETAIL, ImportReport(), OUTCOME (+5 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.27
Nodes (9): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+1 more)

### Community 84 - "payments.ts"
Cohesion: 0.26
Nodes (13): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, reasonSchema, allocatePayment(), done(), recordPayment() (+5 more)

### Community 86 - "[slug]/settings/page.tsx"
Cohesion: 0.29
Nodes (11): BusinessSettingsPage(), metadata, Section(), formatNumber(), NumberingPanel(), TaxRatesPanel(), ExpenseCategoriesPanel(), PaymentMethodsPanel() (+3 more)

### Community 87 - "rates/route.ts"
Cohesion: 0.33
Nodes (7): digest(), dynamic, GET(), maxDuration, fetchUsdRates(), RATE_PROVIDER, urls()

### Community 88 - "client-breakdown.tsx"
Cohesion: 0.31
Nodes (10): C, Client, ClientBreakdown(), Donut(), hue(), pctText(), Row(), Slice (+2 more)

### Community 89 - "Skeleton"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), Skeleton()

### Community 90 - "createClient"
Cohesion: 0.14
Nodes (52): submit(), link(), toggle(), save(), invoiceDraftSchema, invoiceMonthSchema, taxRateSchema, createClient() (+44 more)

### Community 91 - "audit.ts"
Cohesion: 0.24
Nodes (8): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL, contentSecurityPolicy()

### Community 92 - "command-palette.tsx"
Cohesion: 0.12
Nodes (13): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, radix-ui, normalize(), Command, CommandPalette(), normalize(), NavKey (+5 more)

### Community 93 - "InvoiceLines"
Cohesion: 0.20
Nodes (13): toFormValues(), emptyLine(), InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap() (+5 more)

### Community 94 - "PROGRESS.md"
Cohesion: 0.27
Nodes (8): scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3, Capas de prueba, Puerta de salida de cada fase

### Community 95 - "toCsv"
Cohesion: 0.43
Nodes (4): csvCell(), toCsv(), importReportCsv(), templateCsv()

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 100 - "database.ts"
Cohesion: 0.20
Nodes (9): CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables, TablesInsert (+1 more)

### Community 101 - "movement-table.tsx"
Cohesion: 0.36
Nodes (7): movementHref(), MovementTable(), movementTitle(), origin(), rateText(), Status(), Movement

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 103 - "kpi-card.tsx"
Cohesion: 0.70
Nodes (3): KpiCard(), Meter(), IconBox()

### Community 106 - "periods-movements.test.ts"
Cohesion: 0.39
Nodes (5): call(), draft(), id, issue(), pay()

### Community 107 - "App iOS"
Cohesion: 0.29
Nodes (7): 1. Cómo funciona, 2. Requisitos, 3. Compilar, 4. Enlaces que abren la app, 5. Antes de publicar, 6. Prueba en el dispositivo, App iOS

### Community 108 - "portal/layout.tsx"
Cohesion: 0.24
Nodes (9): AuthLayout(), metadata, PortalLayout(), APP_NAME, Logo(), LOGO_PATHS, ITEMS, PortalNav() (+1 more)

### Community 109 - "Tabla expenses (planificado)"
Cohesion: 0.33
Nodes (4): Tablas expense_categories y vendors (planificado), Tabla expense_disbursements (planificado), Tabla expenses (planificado), F5 Gasto con desembolsos (planificado)

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `F5 Gasto con desembolsos (planificado)`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 714 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `invoices/page.tsx`, `agency-links.tsx`, `harness.ts`, `public.save_service`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `F5 Gasto con desembolsos (planificado)` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Panel` be split into smaller, more focused modules?**
  _Cohesion score 0.0735930735930736 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `public.businesses`, `Modelo de datos documentado`, `Bitácora y fases`, `public.currencies`, `invitacion/[token]/page.tsx`, `ref_node_path`, `command-palette.tsx`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06736741519350214 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `harness.ts` to `rpc`, `import-wizard.tsx`, `invoice-document.ts`, `restore.mjs`, `schemas.ts`, `renderInvoiceHtml`, `trend-chart.tsx`, `formatMoney`, `portal/page.tsx`, `ref_node_path`, `devDependencies`, `db/portal.test.ts`, `invoices.test.ts`, `file/route.ts`, `db/import.test.ts`, `native.ts`, `app-frame.tsx`, `invoice-table.tsx`, `rates/route.ts`, `audit.ts`, `toCsv`, `generated-rates.test.ts`, `periods-movements.test.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `public.businesses` be split into smaller, more focused modules?**
  _Cohesion score 0.10192307692307692 - nodes in this community are weakly interconnected._