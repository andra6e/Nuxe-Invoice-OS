# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 338 files · ~255,774 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2664 nodes · 9596 edges · 111 communities (102 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 90 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5655aa4c`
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
- cn
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- actions/invitations.ts
- invitacion/[token]/page.tsx
- agency-links.tsx
- server.ts
- react
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- Input
- login/page.tsx
- formatMoney
- paginateDocument
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- lucide-react
- Fase 09 · Hardening
- invoice-editor.tsx
- Fase 10 · Migración
- ref_node_path
- 20261226000012_portal.sql
- devDependencies
- public.save_service
- db/portal.test.ts
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- file/route.ts
- zodFieldErrors
- notion-lines.mjs
- db/import.test.ts
- native.ts
- app-frame.tsx
- Fase 11 · iOS (preparación)
- invoice-table.tsx
- native.test.ts
- receipts/route.ts
- eslint
- xlsx.ts
- rates/route.ts
- profile-forms.tsx
- sidebar.tsx
- fail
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
- motion.ts
- services.ts
- context.ts
- periods-movements.test.ts
- App iOS
- portal/layout.tsx
- Tabla expenses (planificado)
- engines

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
10. `public.currencies` - 88 edges

## Surprising Connections (you probably didn't know these)
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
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

## Communities (111 total, 9 thin omitted)

### Community 0 - "Panel"
Cohesion: 0.09
Nodes (48): Debtors(), BusinessesPage(), metadata, ClientPage(), metadata, ClientsPage(), first(), metadata (+40 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.34
Nodes (16): APIs y servicios, submit(), submit(), createClient(), confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+8 more)

### Community 2 - "app/layout.tsx"
Cohesion: 0.22
Nodes (8): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister(), isNativeAgent()

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.07
Nodes (71): Mapa de arquitectura (estado real del código), Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Triggers de la base (auditoría, updated_at, agencias, catálogo) (+63 more)

### Community 4 - "user-menu.tsx"
Cohesion: 0.38
Nodes (14): Row(), ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem(), DropdownLabel() (+6 more)

### Community 5 - "public.businesses"
Cohesion: 0.12
Nodes (39): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, agency_clients_end, audit, business_clients_client (+31 more)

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
Cohesion: 0.06
Nodes (59): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+51 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.18
Nodes (11): @supabase/ssr@^0.12.7, @supabase/ssr, sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies() (+3 more)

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
Cohesion: 0.09
Nodes (26): build(), check(), Compared, CsvReport, DateOrder, Field, FieldType, IMPORT_FIELDS (+18 more)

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
Nodes (25): NotFound(), PrintButton(), ConfirmDialog(), VoidDisbursementButton(), VoidExpenseDialog(), decimalsOf(), ExpenseForm(), GenerateRecurringButton() (+17 more)

### Community 21 - "expense-actions.tsx"
Cohesion: 0.09
Nodes (50): ExpenseActions(), Open, PayDialog(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField() (+42 more)

### Community 22 - "invoices/page.tsx"
Cohesion: 0.10
Nodes (33): ExpensesPage(), ASC_FIRST, InvoicesPage(), metadata, KINDS, metadata, MovementsPage(), OPTIONS (+25 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.12
Nodes (23): puppeteer-core@^26.3.0, puppeteer-core, DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument (+15 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.09
Nodes (25): public.invoice_sequences, public.set_invoice_sequence(), audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number (+17 more)

### Community 27 - "public.invoices"
Cohesion: 0.08
Nodes (58): public.currencies, audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client (+50 more)

### Community 28 - "restore.mjs"
Cohesion: 0.10
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.09
Nodes (11): public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.save_service(), public.sync_exchange_rates(), services_one_default, private.invoice_scope(), public.get_generated() (+3 more)

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (61): allocationInputSchema, amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, ClientBillingInput, ClientInput, ClientInviteInput (+53 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (69): H-2: Resumen consulta Supabase directamente, Módulo compartido (ui, forms, errores, tipos, lib), ClientStatus, ClientType, ServiceUnit, RoleKey, PortalQuery, AnalyticsSection (+61 more)

### Community 34 - "queries.ts"
Cohesion: 0.06
Nodes (62): AnalyticsLayout(), BusinessSettingsPage(), metadata, Section(), metadata, NewExpensePage(), metadata, RecurringPage() (+54 more)

### Community 35 - "ImportWizard"
Cohesion: 0.27
Nodes (9): add(), readText(), autoMap(), guessKind(), score(), parseCsv(), endCell(), endRecord() (+1 more)

### Community 36 - "public.currencies"
Cohesion: 0.09
Nodes (42): getPortalPayments(), audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique (+34 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "Fase 03 · Facturación"
Cohesion: 0.13
Nodes (15): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+7 more)

### Community 39 - "overview/page.tsx"
Cohesion: 0.09
Nodes (51): CurrencyReportPage(), KINDS, metadata, DetailPage(), metadata, Cells, csv(), denied() (+43 more)

### Community 40 - "Matriz de permisos por rol"
Cohesion: 0.16
Nodes (13): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+5 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.17
Nodes (21): formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal(), rescale() (+13 more)

### Community 42 - "cn"
Cohesion: 0.06
Nodes (46): ImportDetailPage(), metadata, KEEP, TABS, Chip(), Key, PAD, Point (+38 more)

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
Cohesion: 0.14
Nodes (24): Uso de Supabase Auth, CLOSED, InvitationPage(), metadata, metadata, RecoverPage(), metadata, ResetPage() (+16 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.17
Nodes (25): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration (+17 more)

### Community 49 - "agency-links.tsx"
Cohesion: 0.13
Nodes (23): H-4: componentes con más dependencias, @hookform/resolvers, react-hook-form, newDefaults, BusinessOption, empty(), fromClient(), Props (+15 more)

### Community 50 - "server.ts"
Cohesion: 0.15
Nodes (15): zod, GET(), notFound(), TABLES, save(), assertPublicEnv(), publicEnv, clientInviteSchema (+7 more)

### Community 51 - "react"
Cohesion: 0.09
Nodes (29): react, ExportList(), button(), download(), What, BusinessOption, FREQUENCY_LABEL, CreatedInvite (+21 more)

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
Cohesion: 0.15
Nodes (44): LoginForm(), NewPasswordForm(), RecoverForm(), AccentPicker(), ACCENTS, NumberingDialog(), TaxRateDialog(), BusinessSettingsForm() (+36 more)

### Community 56 - "login/page.tsx"
Cohesion: 0.29
Nodes (7): GET(), LoginPage(), metadata, NOTICES, PrivateDataCleaner(), safeNext(), signIn()

### Community 57 - "formatMoney"
Cohesion: 0.07
Nodes (51): next, money(), money(), money(), InvoicePage(), money(), metadata, Notice() (+43 more)

### Community 58 - "paginateDocument"
Cohesion: 0.40
Nodes (15): paginateDocument(), bodyHeight(), continuedGroup(), fits(), heightOf(), isFresh(), newPage(), openTable() (+7 more)

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 60 - "Guía de Graphify del proyecto"
Cohesion: 0.18
Nodes (7): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql, Límite: el parser SQL crea nodos falsos y no llega a columnas

### Community 61 - "lucide-react"
Cohesion: 0.16
Nodes (17): lucide-react, EditExpensePage(), metadata, ExpensePage(), money(), metadata, metadata, STATUS (+9 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "invoice-editor.tsx"
Cohesion: 0.07
Nodes (35): BASIS_OPTIONS, PeriodChange, PeriodPicker(), UrlSelect, useUrlFilters(), downloadCsv(), FileCard(), ImportWizard() (+27 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "20261226000012_portal.sql"
Cohesion: 0.24
Nodes (10): getClientAccess(), audit, client_users_org_client, client_users_user, invitations_client, private.portal_client_ids(), public.client_users, public.list_client_access() (+2 more)

### Community 67 - "devDependencies"
Cohesion: 0.13
Nodes (20): devDependencies, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~6.0.3 (+12 more)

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
Cohesion: 0.25
Nodes (8): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, 7. Corte: pasar de la v1 al sistema nuevo, Despliegue, copias y recuperación

### Community 73 - "file/route.ts"
Cohesion: 0.13
Nodes (18): BASES, build(), clients(), denied(), GET(), monthly(), Col, ExportParam (+10 more)

### Community 74 - "zodFieldErrors"
Cohesion: 0.11
Nodes (33): Puntos centrales del sistema, ActionResult, businessSettingsSchema, clientBillingSchema, exchangeRateSchema, organizationSchema, profileSchema, recoverSchema (+25 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "native.ts"
Cohesion: 0.30
Nodes (10): download(), NativeBridge(), clearShared(), deepLinkPath(), fileNameFrom(), Listener, nativePlugins(), safeFileName() (+2 more)

### Community 78 - "app-frame.tsx"
Cohesion: 0.22
Nodes (14): Problemas encontrados y soluciones, AppFrame(), AppFrameProps, MobileNav(), MoreLink(), tab(), isActive(), mobileItems() (+6 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "invoice-table.tsx"
Cohesion: 0.07
Nodes (43): Loading(), Loading(), BusinessMark, byKey(), Column, COLUMNS, find(), InvoiceTable() (+35 more)

### Community 82 - "native.test.ts"
Cohesion: 0.33
Nodes (3): dynamic, GET(), NativePlugins

### Community 83 - "receipts/route.ts"
Cohesion: 0.24
Nodes (10): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+2 more)

### Community 84 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 86 - "xlsx.ts"
Cohesion: 0.20
Nodes (11): EXPORT_COLUMNS, cell(), columnName(), esc(), excelDate(), Sheet, sheetNames(), sheetXml() (+3 more)

### Community 87 - "rates/route.ts"
Cohesion: 0.33
Nodes (7): digest(), dynamic, GET(), maxDuration, fetchUsdRates(), RATE_PROVIDER, urls()

### Community 88 - "profile-forms.tsx"
Cohesion: 0.22
Nodes (11): metadata, ProfilePage(), metadata, PortalAccountPage(), PasswordForm(), PasswordValues, ProfileForm(), ProfileValues (+3 more)

### Community 89 - "sidebar.tsx"
Cohesion: 0.21
Nodes (11): AuthLayout(), APP_NAME, Logo(), LOGO_PATHS, Wordmark(), NavItem, Sidebar(), group() (+3 more)

### Community 90 - "fail"
Cohesion: 0.16
Nodes (31): APIs y servicios, submit(), toggle(), link(), feeSchema, invoiceMonthSchema, taxRateSchema, linkEndClient() (+23 more)

### Community 91 - "audit.ts"
Cohesion: 0.24
Nodes (8): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL, contentSecurityPolicy()

### Community 92 - "command-palette.tsx"
Cohesion: 0.19
Nodes (9): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, radix-ui, normalize(), Command, CommandPalette(), normalize(), NavKey (+1 more)

### Community 93 - "InvoiceLines"
Cohesion: 0.24
Nodes (11): InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap(), undo(), insertAt() (+3 more)

### Community 94 - "PROGRESS.md"
Cohesion: 0.27
Nodes (8): scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3, Capas de prueba, Puerta de salida de cada fase

### Community 95 - "toCsv"
Cohesion: 0.31
Nodes (6): MONTHS, niceRange(), niceTicks(), csvCell(), toCsv(), donutArcs()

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

### Community 103 - "motion.ts"
Cohesion: 0.29
Nodes (6): motion, Collapse(), collapse, DUR, EASE, SLIDE

### Community 104 - "services.ts"
Cohesion: 0.32
Nodes (7): toggle(), serviceSchema, createService(), payload(), setServiceActive(), updateService(), uuid

### Community 105 - "context.ts"
Cohesion: 0.32
Nodes (7): themeSchema, cookieOpts, setOrganization(), setScope(), getMe, ORG_COOKIE, SCOPE_COOKIE

### Community 106 - "periods-movements.test.ts"
Cohesion: 0.39
Nodes (5): call(), draft(), id, issue(), pay()

### Community 107 - "App iOS"
Cohesion: 0.29
Nodes (7): 1. Cómo funciona, 2. Requisitos, 3. Compilar, 4. Enlaces que abren la app, 5. Antes de publicar, 6. Prueba en el dispositivo, App iOS

### Community 108 - "portal/layout.tsx"
Cohesion: 0.43
Nodes (5): metadata, PortalLayout(), ITEMS, PortalNav(), Toaster()

### Community 109 - "Tabla expenses (planificado)"
Cohesion: 0.33
Nodes (4): Tablas expense_categories y vendors (planificado), Tabla expense_disbursements (planificado), Tabla expenses (planificado), F5 Gasto con desembolsos (planificado)

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `F5 Gasto con desembolsos (planificado)`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 714 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `cn`, `agency-links.tsx`, `harness.ts`, `public.save_service`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `F5 Gasto con desembolsos (planificado)` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Panel` be split into smaller, more focused modules?**
  _Cohesion score 0.0912568306010929 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `public.businesses`, `Modelo de datos documentado`, `Bitácora y fases`, `public.invoices`, `ref_node_path`, `command-palette.tsx`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06951743908265648 - nodes in this community are weakly interconnected._
- **Why does `next` connect `formatMoney` to `Panel`, `dbErrorMessage`, `app/layout.tsx`, `user-menu.tsx`, `supabase/proxy.ts`, `dependencies`, `Button`, `expense-actions.tsx`, `invoices/page.tsx`, `queries.ts`, `overview/page.tsx`, `cn`, `next.config.ts`, `actions/invitations.ts`, `invitacion/[token]/page.tsx`, `agency-links.tsx`, `server.ts`, `react`, `Input`, `login/page.tsx`, `lucide-react`, `invoice-editor.tsx`, `devDependencies`, `file/route.ts`, `zodFieldErrors`, `app-frame.tsx`, `invoice-table.tsx`, `profile-forms.tsx`, `sidebar.tsx`, `fail`, `command-palette.tsx`, `movement-table.tsx`, `services.ts`, `context.ts`, `portal/layout.tsx`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `public.businesses` be split into smaller, more focused modules?**
  _Cohesion score 0.1202020202020202 - nodes in this community are weakly interconnected._