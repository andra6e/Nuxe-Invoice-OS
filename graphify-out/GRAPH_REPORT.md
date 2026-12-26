# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 375 files · ~290,637 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2989 nodes · 10976 edges · 114 communities (105 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `59df6041`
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
- invoice-lines.tsx
- expenses/page.tsx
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
- zod
- analytics/page.tsx
- app/layout.tsx
- ImportWizard
- cn
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- payment-actions.tsx
- auth.ts
- login/page.tsx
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
- command-palette.tsx
- Fase 10 · Migración
- ref_node_path
- (app)/invoices/[id]/page.tsx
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
- paginateDocument
- invoices.ts
- receipts/route.ts
- payments.ts
- Fase 03 · Facturación
- native.test.ts
- ringPath
- portal/layout.tsx
- createClient
- react
- pagination.test.ts
- toCsv
- recent-movements.tsx
- eslint
- Package.swift
- README.md
- vercel.json
- native.test.ts
- engines
- generated-rates.test.ts
- InvoiceLines
- db/sharing.test.ts
- unit/sharing.test.ts
- periods-movements.test.ts
- 20261226000020_invoice_sharing.sql
- db/quick-edit.test.ts
- catalog.ts
- invoice.test.ts
- renderInvoiceHtml
- database.ts
- App iOS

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

## Communities (114 total, 9 thin omitted)

### Community 0 - "Panel"
Cohesion: 0.07
Nodes (63): BusinessesPage(), ClientPage(), metadata, ClientsPage(), first(), metadata, ORDER, Owed() (+55 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.19
Nodes (20): APIs y servicios, submit(), submit(), disbursementSchema, expenseCategorySchema, expenseSchema, recurringExpenseSchema, vendorSchema (+12 more)

### Community 2 - "invoice-share.tsx"
Cohesion: 0.05
Nodes (71): DownloadButton(), download(), InvoiceActions(), Open, CopyStep(), copy(), Done(), EmailStep() (+63 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.06
Nodes (73): Mapa de arquitectura (estado real del código), H-2: Resumen consulta Supabase directamente, Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell (+65 more)

### Community 4 - "20261226000010_currency.sql"
Cohesion: 0.10
Nodes (14): private.apply_allocations(), private.receipt_path_input(), exchange_rates_one_override, expense_disbursements_rate, payment_allocations_rate, private.apply_allocations(), private.expense_disbursed(), private.explicit_rate() (+6 more)

### Community 5 - "public.businesses"
Cohesion: 0.08
Nodes (65): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses, public.currencies, public.save_business() (+57 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.10
Nodes (35): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+27 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.07
Nodes (16): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Tablas expense_categories y vendors (planificado) (+8 more)

### Community 8 - "rpc"
Cohesion: 0.09
Nodes (32): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+24 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.13
Nodes (26): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+18 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.07
Nodes (53): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+45 more)

### Community 12 - "Button"
Cohesion: 0.12
Nodes (50): @hookform/resolvers, react-hook-form, metadata, ProfilePage(), metadata, PortalAccountPage(), LoginForm(), NewPasswordForm() (+42 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.16
Nodes (18): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), scripts/check-bundle.mjs: control de secretos en el bundle (+10 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.11
Nodes (32): Tabla public_invoice_links (planificado), Fase 0 Discovery, Fase 1 Foundation, Fase 10 Migración (planificado), Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado) (+24 more)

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
Cohesion: 0.09
Nodes (22): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, radix-ui@^1.10.0 (+14 more)

### Community 20 - "Button"
Cohesion: 0.09
Nodes (47): NotFound(), PrintButton(), NumberingDialog(), BillingDialog(), ConfirmDialog(), ExpenseActions(), Open, PayDialog() (+39 more)

### Community 21 - "invoice-lines.tsx"
Cohesion: 0.14
Nodes (15): motion, Form, ITEM_TYPE_LABEL, Line, LineErrors, SETTINGS_LINKS, SettingsLink, Collapse() (+7 more)

### Community 22 - "expenses/page.tsx"
Cohesion: 0.11
Nodes (27): ExpensesPage(), metadata, STATUS, TYPES, InvoicesPage(), metadata, MovementsPage(), OPTIONS (+19 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.17
Nodes (20): DOCUMENT_FONT_PATH, DocumentPayment, documentPayment(), DocumentState, ENTITIES, InvoiceDocument, PAGE_HEIGHT, PAGE_WIDTH (+12 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "user-menu.tsx"
Cohesion: 0.32
Nodes (15): Row(), StatusMenu(), ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem() (+7 more)

### Community 27 - "public.invoices"
Cohesion: 0.05
Nodes (60): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+52 more)

### Community 28 - "restore.mjs"
Cohesion: 0.10
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.09
Nodes (14): private.generated_ops(), public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.sync_exchange_rates(), services_one_default, private.client_ops(), private.invoice_scope() (+6 more)

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (70): AllocationInput, amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, businessSettingsSchema, ClientBillingInput, clientBillingSchema (+62 more)

### Community 33 - "types.ts"
Cohesion: 0.03
Nodes (62): Módulo compartido (ui, forms, errores, tipos, lib), RoleKey, ActivityKind, AllocationStatus, AuditEntry, AuditPage, BasisMetrics, Business (+54 more)

### Community 34 - "queries.ts"
Cohesion: 0.05
Nodes (81): next, AnalyticsLayout(), metadata, BusinessSettingsPage(), metadata, Section(), EditExpensePage(), metadata (+73 more)

### Community 35 - "invoice-quick.tsx"
Cohesion: 0.22
Nodes (17): Actions(), AddPaymentButton(), CellEditor(), Common, ConfirmDialog(), nameOf(), PaidForm(), amount() (+9 more)

### Community 36 - "public.payments"
Cohesion: 0.10
Nodes (44): getPortalPayments(), audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique (+36 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "zod"
Cohesion: 0.33
Nodes (5): getPortalInvoices(), PortalQuery, PortalInvoice, PortalInvoices, PortalPayments

### Community 39 - "analytics/page.tsx"
Cohesion: 0.05
Nodes (83): CurrencyReportPage(), money(), HUES, KINDS, metadata, chartFor(), DetailPage(), metadata (+75 more)

### Community 40 - "app/layout.tsx"
Cohesion: 0.22
Nodes (8): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister(), isNativeAgent()

### Community 41 - "ImportWizard"
Cohesion: 0.24
Nodes (9): add(), readText(), autoMap(), guessKind(), score(), missingColumns(), parseCsv(), endCell() (+1 more)

### Community 42 - "cn"
Cohesion: 0.08
Nodes (43): Client, ClientBreakdown(), pctText(), Row(), Delta(), Donut(), Slice, SliceState (+35 more)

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

### Community 47 - "payment-actions.tsx"
Cohesion: 0.19
Nodes (26): RateChoice, AllocationDraft, AllocationEditor(), autoSplit(), remaining(), decimalsOf(), draftsToInput(), emptyDraft() (+18 more)

### Community 48 - "auth.ts"
Cohesion: 0.08
Nodes (51): Uso de Supabase Auth, Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), server-only, GET(), maxDuration, GET(), CLOSED, InvitationPage() (+43 more)

### Community 49 - "login/page.tsx"
Cohesion: 0.19
Nodes (11): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+3 more)

### Community 50 - "invoice-history.ts"
Cohesion: 0.29
Nodes (9): activityEvents(), activityTitle(), CHANNEL, day(), InvoiceEvent, invoiceHistory(), Source, InvoiceActivity (+1 more)

### Community 51 - "agency-links.tsx"
Cohesion: 0.19
Nodes (16): H-4: componentes con más dependencias, LinkEndClientDialog(), newDefaults, BusinessOption, ClientFormDialog(), empty(), fromClient(), Props (+8 more)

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
Cohesion: 0.06
Nodes (56): Loading(), Block(), Loading(), Loading(), PeriodPicker(), CellField, EditableCell(), OpenCell (+48 more)

### Community 56 - "Matriz de permisos por rol"
Cohesion: 0.21
Nodes (9): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+1 more)

### Community 57 - "invoice-editor.tsx"
Cohesion: 0.11
Nodes (24): buildPreview(), clientDefaults(), InvoiceEditor(), changeIssue(), money(), pickClient(), section(), setPeriod() (+16 more)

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
Nodes (29): lucide-react, AuditPage(), AuditRow(), DETAIL, first(), metadata, metadata, PortalInvoicePage() (+21 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "command-palette.tsx"
Cohesion: 0.15
Nodes (14): H-1: normalize() duplicado, normalize(), Command, CommandPalette(), normalize(), navItems(), themeSchema, cookieOpts (+6 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "(app)/invoices/[id]/page.tsx"
Cohesion: 0.18
Nodes (14): InvoicePage(), money(), maxDuration, metadata, Notice(), metadata, PublicInvoicePage(), InvoiceFrame() (+6 more)

### Community 67 - "devDependencies"
Cohesion: 0.13
Nodes (20): devDependencies, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~6.0.3 (+12 more)

### Community 68 - "public.revert_import"
Cohesion: 0.07
Nodes (17): H-5: save_service definido en las migraciones 4 y 5, private.rate_limits, private.bootstrap_owner(), private.hit_rate_limit(), public.save_service(), public.save_service(), public.public_invoice_by_token(), private.receipt_allowed() (+9 more)

### Community 69 - "audit.ts"
Cohesion: 0.29
Nodes (7): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL

### Community 70 - "invoices.test.ts"
Cohesion: 0.33
Nodes (8): draft(), getInvoice(), issue(), line(), newClient(), newEndClient(), save(), shared()

### Community 71 - "benchmark-db.mjs"
Cohesion: 0.20
Nodes (9): @electric-sql/pglite@^0.6.4, @electric-sql/pglite, ALL, as(), bus, cases, INVOICES, one() (+1 more)

### Community 72 - "Despliegue, copias y recuperación"
Cohesion: 0.25
Nodes (8): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, 7. Corte: pasar de la v1 al sistema nuevo, Despliegue, copias y recuperación

### Community 73 - "xlsx.ts"
Cohesion: 0.20
Nodes (11): EXPORT_COLUMNS, cell(), columnName(), esc(), excelDate(), Sheet, sheetNames(), sheetXml() (+3 more)

### Community 74 - "file/route.ts"
Cohesion: 0.13
Nodes (17): BASES, build(), clients(), denied(), GET(), monthly(), Col, ExportParam (+9 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "supabase/proxy.ts"
Cohesion: 0.18
Nodes (11): @supabase/ssr@^0.12.7, @supabase/ssr, contentSecurityPolicy(), sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession() (+3 more)

### Community 78 - "app-frame.tsx"
Cohesion: 0.17
Nodes (20): Shell: barra lateral, selector de negocio, paleta y temas, AppFrame(), AppFrameProps, MobileNav(), MoreLink(), tab(), isActive(), mobileItems() (+12 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "paginateDocument"
Cohesion: 0.40
Nodes (15): paginateDocument(), bodyHeight(), continuedGroup(), fits(), heightOf(), isFresh(), newPage(), openTable() (+7 more)

### Community 82 - "invoices.ts"
Cohesion: 0.11
Nodes (23): submit(), save(), DATE_FIELDS, DATE_PARAMS, DateParam, InvoiceDateField, InvoiceFilters, SORT_PARAMS (+15 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.18
Nodes (13): zod, GET(), notFound(), TABLES, json(), POST(), detectReceiptType(), RECEIPT_ACCEPT (+5 more)

### Community 84 - "payments.ts"
Cohesion: 0.24
Nodes (14): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, paymentSchema, reasonSchema, allocatePayment(), done() (+6 more)

### Community 86 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

### Community 87 - "native.test.ts"
Cohesion: 0.33
Nodes (3): dynamic, GET(), NativePlugins

### Community 88 - "ringPath"
Cohesion: 0.39
Nodes (7): at(), donutArcs(), ringPath(), a0(), a1(), big(), pad()

### Community 89 - "portal/layout.tsx"
Cohesion: 0.22
Nodes (10): AuthLayout(), metadata, PortalLayout(), APP_NAME, Logo(), LOGO_PATHS, Wordmark(), ITEMS (+2 more)

### Community 90 - "createClient"
Cohesion: 0.12
Nodes (54): Puntos centrales del sistema, toggle(), link(), toggle(), save(), ActionResult, createClient(), changePassword() (+46 more)

### Community 91 - "react"
Cohesion: 0.08
Nodes (39): radix-ui, react, ExportList(), button(), download(), What, InviteClientDialog(), BusinessOption (+31 more)

### Community 92 - "pagination.test.ts"
Cohesion: 0.17
Nodes (9): puppeteer-core@^26.3.0, puppeteer-core, DocumentItem, LOCAL_BROWSERS, item(), Layout, layout(), payment (+1 more)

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
Cohesion: 0.24
Nodes (13): download(), NativeBridge(), canShareFile(), InvoiceFile, openShareSheet(), clearShared(), deepLinkPath(), fileNameFrom() (+5 more)

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 103 - "InvoiceLines"
Cohesion: 0.24
Nodes (11): InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap(), undo(), insertAt() (+3 more)

### Community 104 - "db/sharing.test.ts"
Cohesion: 0.33
Nodes (6): activity(), draft(), finish(), issued(), log(), start()

### Community 105 - "unit/sharing.test.ts"
Cohesion: 0.24
Nodes (11): emailMessageSchema, invoiceMessagesSchema, Email, emailReady(), EmailResult, emailSender(), html(), providerError() (+3 more)

### Community 106 - "periods-movements.test.ts"
Cohesion: 0.39
Nodes (5): call(), draft(), id, issue(), pay()

### Community 107 - "20261226000020_invoice_sharing.sql"
Cohesion: 0.26
Nodes (10): guard, invoice_activity_invoice, invoice_activity_key, private.business_json(), private.guard_invoice_activity(), public.finish_invoice_email(), public.invoice_activity, public.list_invoice_activity() (+2 more)

### Community 108 - "db/quick-edit.test.ts"
Cohesion: 0.22
Nodes (10): as(), select(), draft(), edit(), get(), issued(), Item, payments() (+2 more)

### Community 109 - "catalog.ts"
Cohesion: 0.17
Nodes (10): CLIENT_STATUS_LABEL, CLIENT_STATUSES, CLIENT_TYPES, ClientStatus, ClientType, SERVICE_CATEGORIES, SERVICE_CATEGORY_LABEL, SERVICE_UNITS (+2 more)

### Community 110 - "invoice.test.ts"
Cohesion: 0.32
Nodes (10): CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal(), rescale(), sumAmounts() (+2 more)

### Community 111 - "renderInvoiceHtml"
Cohesion: 0.38
Nodes (10): esc(), groupByEndClient(), renderInvoiceHtml(), amount(), isPositive(), party(), row(), section() (+2 more)

### Community 112 - "database.ts"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 113 - "App iOS"
Cohesion: 0.29
Nodes (7): 1. Cómo funciona, 2. Requisitos, 3. Compilar, 4. Enlaces que abren la app, 5. Antes de publicar, 6. Prueba en el dispositivo, App iOS

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `Donut de desglose de gastos (planificado)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 776 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `harness.ts`, `portal/page.tsx`, `public.revert_import`, `catalog.ts`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Panel` be split into smaller, more focused modules?**
  _Cohesion score 0.07400194741966894 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `harness.ts` to `rpc`, `import-wizard.tsx`, `restore.mjs`, `schemas.ts`, `payment-actions.tsx`, `invoice-table.tsx`, `invoice-editor.tsx`, `rates/route.ts`, `portal/page.tsx`, `ref_node_path`, `devDependencies`, `invoices.test.ts`, `xlsx.ts`, `db/import.test.ts`, `supabase/proxy.ts`, `app-frame.tsx`, `native.test.ts`, `ringPath`, `pagination.test.ts`, `toCsv`, `recent-movements.tsx`, `generated-rates.test.ts`, `db/sharing.test.ts`, `unit/sharing.test.ts`, `periods-movements.test.ts`, `db/quick-edit.test.ts`, `invoice.test.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `invoice-share.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05266106442577031 - nodes in this community are weakly interconnected._
- **Why does `next` connect `queries.ts` to `Panel`, `dbErrorMessage`, `invoice-share.tsx`, `Button`, `dependencies`, `Button`, `invoice-lines.tsx`, `expenses/page.tsx`, `user-menu.tsx`, `schemas.ts`, `invoice-quick.tsx`, `analytics/page.tsx`, `app/layout.tsx`, `cn`, `next.config.ts`, `payment-actions.tsx`, `auth.ts`, `login/page.tsx`, `agency-links.tsx`, `invoice-table.tsx`, `invoice-editor.tsx`, `portal/page.tsx`, `command-palette.tsx`, `(app)/invoices/[id]/page.tsx`, `devDependencies`, `file/route.ts`, `supabase/proxy.ts`, `app-frame.tsx`, `invoices.ts`, `payments.ts`, `portal/layout.tsx`, `createClient`, `react`, `recent-movements.tsx`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06358111266947171 - nodes in this community are weakly interconnected._