# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 375 files · ~290,489 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2991 nodes · 10980 edges · 110 communities (100 shown, 10 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `197f995c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Badge
- dbErrorMessage
- invoice-share.tsx
- Tablas base y permisos SQL
- 20261226000015_import.sql
- public.clients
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
- allocation-editor.tsx
- (app)/payments/page.tsx
- invoice-document.ts
- Scripts de npm
- import-report.tsx
- Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro
- public.invoices
- restore.mjs
- 20261226000016_generated_rates.sql
- postcss.config.mjs
- schemas.ts
- types.ts
- queries.ts
- invoice-quick.tsx
- public.currencies
- Fase 08 · Portal
- zod
- analytics/page.tsx
- app/layout.tsx
- ImportWizard
- cn
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- payment-form.tsx
- invitacion/[token]/page.tsx
- auth.ts
- invoice-history.ts
- agency-links.tsx
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- invoice-table.tsx
- Matriz de permisos por rol
- invoice-editor.tsx
- rates/route.ts
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- portal/page.tsx
- Fase 09 · Hardening
- actions/invitations.ts
- Fase 10 · Migración
- ref_node_path
- Skeleton
- devDependencies
- public.revert_import
- audit.ts
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- xlsx.ts
- file/route.ts
- notion-lines.mjs
- db/import.test.ts
- supabase/proxy.ts
- app-frame.tsx
- Fase 11 · iOS (preparación)
- period.ts
- invoices.ts
- receipts/route.ts
- quick-edit.ts
- Fase 03 · Facturación
- apple-app-site-association/route.ts
- ringPath
- export-list.tsx
- createClient
- url-filters.tsx
- invitation-forms.tsx
- toCsv
- recent-movements.tsx
- eslint
- Package.swift
- README.md
- vercel.json
- native.test.ts
- engines
- generated-rates.test.ts
- unit/quick-edit.test.ts
- db/sharing.test.ts
- import-wizard.tsx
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
7. `PanelHeader()` - 103 edges
8. `public.businesses` - 103 edges
9. `lucide-react` - 101 edges
10. `public.invoices` - 95 edges

## Surprising Connections (you probably didn't know these)
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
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

## Communities (110 total, 10 thin omitted)

### Community 0 - "Badge"
Cohesion: 0.11
Nodes (31): ClientsPage(), first(), metadata, ORDER, Owed(), SearchParams, STATUS, TYPES (+23 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.22
Nodes (18): APIs y servicios, submit(), submit(), expenseCategorySchema, reasonSchema, vendorSchema, confirmExpense(), done() (+10 more)

### Community 2 - "invoice-share.tsx"
Cohesion: 0.05
Nodes (77): GenerateRecurringButton(), useRun(), DownloadButton(), download(), InvoiceActions(), Open, CopyStep(), copy() (+69 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.06
Nodes (76): Mapa de arquitectura (estado real del código), H-2: Resumen consulta Supabase directamente, Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell (+68 more)

### Community 4 - "20261226000015_import.sql"
Cohesion: 0.08
Nodes (29): public.invoice_sequences, public.set_invoice_sequence(), audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number (+21 more)

### Community 5 - "public.clients"
Cohesion: 0.12
Nodes (38): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, agency_clients_end, audit, business_clients_client (+30 more)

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
Nodes (41): public.businesses, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment (+33 more)

### Community 12 - "Button"
Cohesion: 0.10
Nodes (54): @hookform/resolvers, react, react-hook-form, metadata, ProfilePage(), metadata, ResetPage(), metadata (+46 more)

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
Cohesion: 0.10
Nodes (26): build(), check(), Compared, CsvReport, DateOrder, Field, FieldType, IMPORT_FIELDS (+18 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, radix-ui@^1.10.0 (+12 more)

### Community 20 - "Button"
Cohesion: 0.16
Nodes (40): NotFound(), NumberingDialog(), TaxRateDialog(), BillingDialog(), BillingForm(), ConfirmDialog(), ExpenseActions(), Open (+32 more)

### Community 21 - "allocation-editor.tsx"
Cohesion: 0.19
Nodes (17): chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField(), rateInput(), AllocationEditor(), autoSplit() (+9 more)

### Community 22 - "(app)/payments/page.tsx"
Cohesion: 0.09
Nodes (37): lucide-react, DeliverablesPage(), first(), metadata, SearchParams, AppError(), ExpensesPage(), metadata (+29 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.05
Nodes (73): puppeteer-core@^26.3.0, puppeteer-core, InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap() (+65 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "import-report.tsx"
Cohesion: 0.21
Nodes (12): ImportDetailPage(), metadata, Compare(), cell(), CompareRow, DETAIL, ImportReport(), OUTCOME (+4 more)

### Community 27 - "public.invoices"
Cohesion: 0.07
Nodes (54): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+46 more)

### Community 28 - "restore.mjs"
Cohesion: 0.10
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.12
Nodes (9): public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.sync_exchange_rates(), services_one_default, public.get_generated(), public.get_trend(), public.list_deliverables() (+1 more)

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (69): hasVariables(), allocationInputSchema, amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, businessSettingsSchema, ClientBillingInput (+61 more)

### Community 33 - "types.ts"
Cohesion: 0.03
Nodes (69): H-4: componentes con más dependencias, Módulo compartido (ui, forms, errores, tipos, lib), BusinessOption, FREQUENCY_LABEL, AccessRow, InvitationRow(), INVITE_STATUS, FieldErrors (+61 more)

### Community 34 - "queries.ts"
Cohesion: 0.05
Nodes (99): AnalyticsLayout(), BusinessesPage(), metadata, BusinessSettingsPage(), metadata, Section(), ClientPage(), metadata (+91 more)

### Community 35 - "invoice-quick.tsx"
Cohesion: 0.15
Nodes (17): Actions(), AddPaymentButton(), CellEditor(), Common, nameOf(), PaidForm(), amount(), shown() (+9 more)

### Community 36 - "public.currencies"
Cohesion: 0.05
Nodes (79): getPortalPayments(), public.currencies, audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment (+71 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "zod"
Cohesion: 0.20
Nodes (9): zod, GET(), notFound(), TABLES, getPortalInvoices(), PortalQuery, PortalInvoice, PortalInvoices (+1 more)

### Community 39 - "analytics/page.tsx"
Cohesion: 0.05
Nodes (85): CurrencyReportPage(), money(), HUES, KINDS, metadata, chartFor(), DetailPage(), metadata (+77 more)

### Community 40 - "app/layout.tsx"
Cohesion: 0.21
Nodes (9): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), NativeBridge(), PwaRegister() (+1 more)

### Community 41 - "ImportWizard"
Cohesion: 0.28
Nodes (8): add(), readText(), autoMap(), guessKind(), score(), parseCsv(), endCell(), endRecord()

### Community 42 - "cn"
Cohesion: 0.07
Nodes (53): delta(), Client, ClientBreakdown(), pctText(), Row(), Delta(), KEEP, TABS (+45 more)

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

### Community 47 - "payment-form.tsx"
Cohesion: 0.22
Nodes (13): AllocationDraft, decimalsOf(), draftsToInput(), emptyDraft(), PaymentForm(), changeAmount(), changeClient(), changeCurrency() (+5 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.12
Nodes (37): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+29 more)

### Community 49 - "auth.ts"
Cohesion: 0.09
Nodes (28): Uso de Supabase Auth, Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), @supabase/supabase-js@^2.121.0, @supabase/supabase-js, GET(), CLOSED, InvitationPage(), metadata (+20 more)

### Community 50 - "invoice-history.ts"
Cohesion: 0.33
Nodes (8): activityEvents(), activityTitle(), CHANNEL, day(), InvoiceEvent, invoiceHistory(), Source, InvoiceActivity

### Community 51 - "agency-links.tsx"
Cohesion: 0.10
Nodes (28): LinkEndClientDialog(), newDefaults, BusinessOption, ClientFormDialog(), empty(), fromClient(), Props, useSimilarClients() (+20 more)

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
Cohesion: 0.09
Nodes (30): CellField, EditableCell(), OpenCell, BusinessMark, byKey(), Column, COLUMNS, find() (+22 more)

### Community 56 - "Matriz de permisos por rol"
Cohesion: 0.21
Nodes (9): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+1 more)

### Community 57 - "invoice-editor.tsx"
Cohesion: 0.12
Nodes (22): buildPreview(), clientDefaults(), InvoiceEditor(), money(), pickClient(), section(), wrong(), Section (+14 more)

### Community 58 - "rates/route.ts"
Cohesion: 0.33
Nodes (7): digest(), dynamic, GET(), maxDuration, fetchUsdRates(), RATE_PROVIDER, urls()

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 60 - "Guía de Graphify del proyecto"
Cohesion: 0.18
Nodes (7): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql, Límite: el parser SQL crea nodos falsos y no llega a columnas

### Community 61 - "portal/page.tsx"
Cohesion: 0.11
Nodes (24): next, metadata, PortalInvoicePage(), metadata, PortalHome(), STATUS, metadata, PortalPaymentsPage() (+16 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "actions/invitations.ts"
Cohesion: 0.46
Nodes (7): passwordSchema, accept(), acceptAsCurrentUser(), acceptWithExistingAccount(), acceptWithNewAccount(), newAccountSchema, getInvitationPreview()

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "Skeleton"
Cohesion: 0.44
Nodes (5): Loading(), Block(), Loading(), Loading(), Skeleton()

### Community 67 - "devDependencies"
Cohesion: 0.13
Nodes (20): devDependencies, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~6.0.3 (+12 more)

### Community 68 - "public.revert_import"
Cohesion: 0.09
Nodes (15): H-5: save_service definido en las migraciones 4 y 5, private.rate_limits, private.hit_rate_limit(), public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.list_deliverables() (+7 more)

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

### Community 73 - "xlsx.ts"
Cohesion: 0.20
Nodes (11): EXPORT_COLUMNS, cell(), columnName(), esc(), excelDate(), Sheet, sheetNames(), sheetXml() (+3 more)

### Community 74 - "file/route.ts"
Cohesion: 0.22
Nodes (10): BASES, build(), clients(), denied(), GET(), monthly(), exportValue(), Cell (+2 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "supabase/proxy.ts"
Cohesion: 0.20
Nodes (10): @supabase/ssr@^0.12.7, @supabase/ssr, sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies() (+2 more)

### Community 78 - "app-frame.tsx"
Cohesion: 0.06
Nodes (65): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, motion, AuthLayout(), metadata, PortalLayout(), APP_NAME, Logo() (+57 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "period.ts"
Cohesion: 0.17
Nodes (20): addDays(), addMonths(), calendar(), capitalize(), daysBetween(), isDate(), iso(), lastDay() (+12 more)

### Community 82 - "invoices.ts"
Cohesion: 0.15
Nodes (18): submit(), save(), invoiceDraftSchema, invoiceMonthSchema, QuickEditInput, quickEditSchema, taxRateSchema, createInvoiceLink() (+10 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.25
Nodes (10): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+2 more)

### Community 84 - "quick-edit.ts"
Cohesion: 0.16
Nodes (22): remaining(), appliedAmount(), compareAmounts(), divRound(), fromUnits(), subtractAmounts(), suggestSplit(), sumAmounts() (+14 more)

### Community 86 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

### Community 88 - "ringPath"
Cohesion: 0.39
Nodes (7): at(), donutArcs(), ringPath(), a0(), a1(), big(), pad()

### Community 89 - "export-list.tsx"
Cohesion: 0.18
Nodes (12): ExportList(), button(), download(), What, Col, ExportParam, EXPORTS, RATE (+4 more)

### Community 90 - "createClient"
Cohesion: 0.12
Nodes (58): APIs y servicios, toggle(), link(), toggle(), save(), ActionResult, createClient(), changePassword() (+50 more)

### Community 91 - "url-filters.tsx"
Cohesion: 0.22
Nodes (8): radix-ui, BASIS_OPTIONS, PeriodChange, PeriodPicker(), UrlSelect, useUrlFilters(), ROW_KINDS, Period

### Community 92 - "invitation-forms.tsx"
Cohesion: 0.53
Nodes (4): AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), useSubmit()

### Community 93 - "toCsv"
Cohesion: 0.53
Nodes (3): csvCell(), toCsv(), importReportCsv()

### Community 94 - "recent-movements.tsx"
Cohesion: 0.11
Nodes (27): FILTERS, Found, RecentMovements(), column(), toggle(), Row(), MovementStatus(), MovementTable() (+19 more)

### Community 95 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 100 - "native.test.ts"
Cohesion: 0.20
Nodes (13): download(), canShareFile(), InvoiceFile, openShareSheet(), clearShared(), deepLinkPath(), fileNameFrom(), Listener (+5 more)

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 103 - "unit/quick-edit.test.ts"
Cohesion: 0.21
Nodes (10): changeIssue(), setPeriod(), addDays(), Dates, datesFrom(), monthRange(), moveIssue(), QuickCan (+2 more)

### Community 104 - "db/sharing.test.ts"
Cohesion: 0.33
Nodes (6): activity(), draft(), finish(), issued(), log(), start()

### Community 105 - "import-wizard.tsx"
Cohesion: 0.33
Nodes (9): downloadCsv(), FileCard(), ImportWizard(), change(), update(), LoadedFile, missingColumns(), templateCsv() (+1 more)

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
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `Donut de desglose de gastos (planificado)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 778 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.clients` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `(app)/payments/page.tsx`, `agency-links.tsx`, `harness.ts`, `public.revert_import`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Badge` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `public.clients`, `Modelo de datos documentado`, `Bitácora y fases`, `public.businesses`, `README · Sistema Financiero 2027`, `public.currencies`, `ref_node_path`, `app-frame.tsx`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `invoice-share.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05106382978723404 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `harness.ts` to `invoice-share.tsx`, `rpc`, `import-wizard.tsx`, `allocation-editor.tsx`, `invoice-document.ts`, `restore.mjs`, `schemas.ts`, `rates/route.ts`, `portal/page.tsx`, `ref_node_path`, `devDependencies`, `audit.ts`, `invoices.test.ts`, `xlsx.ts`, `db/import.test.ts`, `app-frame.tsx`, `quick-edit.ts`, `ringPath`, `toCsv`, `recent-movements.tsx`, `native.test.ts`, `generated-rates.test.ts`, `unit/quick-edit.test.ts`, `db/sharing.test.ts`, `periods-movements.test.ts`, `db/quick-edit.test.ts`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.05996212918156953 - nodes in this community are weakly interconnected._