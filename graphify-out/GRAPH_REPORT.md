# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 355 files · ~272,584 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2799 nodes · 10129 edges · 115 communities (106 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 93 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a223abc2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Panel
- dbErrorMessage
- export-list.tsx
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
- expense-actions.tsx
- (app)/payments/page.tsx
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
- next
- queries.ts
- public.currencies
- Fase 08 · Portal
- invoice-quick.tsx
- formatMoney
- Matriz de permisos por rol
- renderInvoiceHtml
- trend-chart.tsx
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- login/page.tsx
- invitacion/[token]/page.tsx
- catalog.ts
- invitation-forms.tsx
- expense-form.tsx
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- ProfileForm
- auth.ts
- invoice-editor.tsx
- paginateDocument
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- portal/page.tsx
- Fase 09 · Hardening
- react
- Fase 10 · Migración
- ref_node_path
- fail
- devDependencies
- public.save_service
- db/portal.test.ts
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- file/route.ts
- agency-links.tsx
- notion-lines.mjs
- db/import.test.ts
- supabase/proxy.ts
- app-frame.tsx
- Fase 11 · iOS (preparación)
- invoice-table.tsx
- import-report.tsx
- receipts/route.ts
- payments.ts
- Fase 03 · Facturación
- rates/route.ts
- panel.tsx
- (app)/invoices/[id]/page.tsx
- createClient
- audit.ts
- user-menu.tsx
- InvoiceLines
- format.ts
- portal/layout.tsx
- Package.swift
- README.md
- vercel.json
- native.ts
- eslint
- generated-rates.test.ts
- app/layout.tsx
- zod
- getImport
- periods-movements.test.ts
- package.json
- db/quick-edit.test.ts
- TrendChart
- members.ts
- database.ts
- native.test.ts
- settings.ts
- H-1: normalize() duplicado

## God Nodes (most connected - your core abstractions)
1. `Button()` - 152 edges
2. `cn()` - 134 edges
3. `createClient()` - 125 edges
4. `next` - 117 edges
5. `Panel()` - 104 edges
6. `formatMoney()` - 104 edges
7. `public.businesses` - 102 edges
8. `PanelHeader()` - 95 edges
9. `lucide-react` - 95 edges
10. `public.currencies` - 91 edges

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

## Communities (115 total, 9 thin omitted)

### Community 0 - "Panel"
Cohesion: 0.07
Nodes (65): BusinessSettingsPage(), metadata, Section(), ClientPage(), metadata, ClientsPage(), first(), metadata (+57 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.34
Nodes (16): APIs y servicios, submit(), submit(), createClient(), confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+8 more)

### Community 2 - "export-list.tsx"
Cohesion: 0.18
Nodes (12): ExportList(), button(), download(), What, Col, ExportParam, EXPORTS, RATE (+4 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.07
Nodes (77): Mapa de arquitectura (estado real del código), Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Triggers de la base (auditoría, updated_at, agencias, catálogo) (+69 more)

### Community 4 - "xlsx.ts"
Cohesion: 0.20
Nodes (11): EXPORT_COLUMNS, cell(), columnName(), esc(), excelDate(), Sheet, sheetNames(), sheetXml() (+3 more)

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
Cohesion: 0.06
Nodes (67): public.currencies, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment (+59 more)

### Community 12 - "Input"
Cohesion: 0.18
Nodes (34): LoginForm(), NewPasswordForm(), RecoverForm(), NumberingDialog(), TaxRateDialog(), BusinessSettingsForm(), CategoryDialog(), MethodDialog() (+26 more)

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
Cohesion: 0.09
Nodes (33): add(), build(), check(), readText(), autoMap(), Compared, CsvReport, DateOrder (+25 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, class-variance-authority@^0.7.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, radix-ui@^1.10.0, react@^19.3.1 (+10 more)

### Community 20 - "Button"
Cohesion: 0.12
Nodes (38): NotFound(), BillingDialog(), ConfirmDialog(), VoidDisbursementButton(), VoidExpenseDialog(), GenerateRecurringButton(), useIdempotencyKey(), useRun() (+30 more)

### Community 21 - "expense-actions.tsx"
Cohesion: 0.12
Nodes (39): ExpenseActions(), Open, PayDialog(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField() (+31 more)

### Community 22 - "(app)/payments/page.tsx"
Cohesion: 0.08
Nodes (34): DeliverablesPage(), first(), metadata, SearchParams, InvoicesPage(), KINDS, metadata, MovementsPage() (+26 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.13
Nodes (21): DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument, PAGE_HEIGHT, PAGE_WIDTH (+13 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.10
Nodes (24): audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number, import_rows_once, invoices_import (+16 more)

### Community 27 - "public.invoices"
Cohesion: 0.07
Nodes (55): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+47 more)

### Community 28 - "restore.mjs"
Cohesion: 0.09
Nodes (21): @electric-sql/pglite@^0.6.4, @electric-sql/pglite, data, dir, files, project, rows, orphans (+13 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.09
Nodes (13): public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.save_service(), public.sync_exchange_rates(), services_one_default, private.invoice_scope(), public.get_generated() (+5 more)

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (69): AllocationInput, amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, ClientBillingInput, ClientInput, ClientInviteInput (+61 more)

### Community 33 - "types.ts"
Cohesion: 0.05
Nodes (44): Módulo compartido (ui, forms, errores, tipos, lib), RoleKey, PortalQuery, AllocationStatus, AuditEntry, BasisMetrics, Client, ClientBusiness (+36 more)

### Community 34 - "next"
Cohesion: 0.07
Nodes (56): lucide-react, next, AnalyticsLayout(), BusinessesPage(), metadata, EditExpensePage(), metadata, metadata (+48 more)

### Community 35 - "queries.ts"
Cohesion: 0.06
Nodes (33): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), H-2: Resumen consulta Supabase directamente, AnalyticsSection, ClientListQuery, ExpenseListQuery, InvoiceListQuery, PaymentListQuery, ReportQuery (+25 more)

### Community 36 - "public.currencies"
Cohesion: 0.07
Nodes (49): getPortalPayments(), getPayment(), public.set_invoice_sequence(), audit, check_totals, guard, guard_void, payment_allocations_invoice (+41 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "invoice-quick.tsx"
Cohesion: 0.15
Nodes (25): Actions(), AddPaymentButton(), CellEditor(), Common, ConfirmDialog(), nameOf(), PaidForm(), shown() (+17 more)

### Community 39 - "formatMoney"
Cohesion: 0.05
Nodes (81): CurrencyReportPage(), money(), HUES, KINDS, metadata, chartFor(), DetailPage(), metadata (+73 more)

### Community 40 - "Matriz de permisos por rol"
Cohesion: 0.21
Nodes (9): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+1 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.17
Nodes (21): formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal(), rescale() (+13 more)

### Community 42 - "trend-chart.tsx"
Cohesion: 0.11
Nodes (23): motion, KEEP, TABS, Key, PAD, Point, ViewToggle(), FilterLinks() (+15 more)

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
Cohesion: 0.17
Nodes (13): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+5 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.20
Nodes (22): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, createAdminClient() (+14 more)

### Community 49 - "catalog.ts"
Cohesion: 0.17
Nodes (10): CLIENT_STATUS_LABEL, CLIENT_STATUSES, CLIENT_TYPES, ClientStatus, ClientType, SERVICE_CATEGORIES, SERVICE_CATEGORY_LABEL, SERVICE_UNITS (+2 more)

### Community 50 - "invitation-forms.tsx"
Cohesion: 0.38
Nodes (8): CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), SwitchAccountButton(), useSubmit()

### Community 51 - "expense-form.tsx"
Cohesion: 0.16
Nodes (14): decimalsOf(), BusinessOption, FREQUENCY_LABEL, AccessDialog(), AccessRow, InvitationRow(), INVITE_STATUS, MembersManager() (+6 more)

### Community 52 - "mobile/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @capacitor/app@9.0.3, @capacitor/core@9.2.1, @capacitor/filesystem@9.0.0, @capacitor/ios@9.2.1, @capacitor/share@9.0.3, devDependencies, @capacitor/cli@9.2.1 (+16 more)

### Community 53 - "harness.ts"
Cohesion: 0.28
Nodes (13): vitest, addMember(), ANON, createTestDb(), createUser(), seedOrganization(), SERVICE, TestDb (+5 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+6 more)

### Community 55 - "ProfileForm"
Cohesion: 0.23
Nodes (11): metadata, ProfilePage(), metadata, PortalAccountPage(), PasswordForm(), PasswordValues, ProfileForm(), ProfileValues (+3 more)

### Community 56 - "auth.ts"
Cohesion: 0.24
Nodes (11): Uso de Supabase Auth, GET(), assertPublicEnv(), publicEnv, recoverSchema, safeNext(), changePassword(), requestPasswordReset() (+3 more)

### Community 57 - "invoice-editor.tsx"
Cohesion: 0.13
Nodes (22): buildPreview(), clientDefaults(), InvoiceEditor(), changeIssue(), money(), pickClient(), section(), setPeriod() (+14 more)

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
Cohesion: 0.20
Nodes (14): metadata, PortalInvoicePage(), metadata, PortalHome(), STATUS, metadata, InvoiceStatusBadge(), safeUrl() (+6 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "react"
Cohesion: 0.14
Nodes (23): @hookform/resolvers, react, react-hook-form, AccentPicker(), ACCENTS, formSchema, FormValues, METHOD_KIND_LABEL (+15 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "fail"
Cohesion: 0.13
Nodes (25): submit(), save(), DATE_FIELDS, DATE_PARAMS, DateParam, InvoiceDateField, InvoiceFilters, SORT_PARAMS (+17 more)

### Community 67 - "devDependencies"
Cohesion: 0.12
Nodes (16): devDependencies, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~6.0.3 (+8 more)

### Community 68 - "public.save_service"
Cohesion: 0.08
Nodes (15): H-5: save_service definido en las migraciones 4 y 5, private.rate_limits, private.hit_rate_limit(), public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.list_deliverables() (+7 more)

### Community 69 - "db/portal.test.ts"
Cohesion: 0.24
Nodes (8): draft(), inv, invite(), invoice(), keys(), list(), pay(), portalUser()

### Community 70 - "invoices.test.ts"
Cohesion: 0.33
Nodes (8): draft(), getInvoice(), issue(), line(), newClient(), newEndClient(), save(), shared()

### Community 71 - "benchmark-db.mjs"
Cohesion: 0.29
Nodes (7): ALL, as(), bus, cases, INVOICES, one(), range

### Community 72 - "Despliegue, copias y recuperación"
Cohesion: 0.12
Nodes (15): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, 7. Corte: pasar de la v1 al sistema nuevo, Despliegue, copias y recuperación (+7 more)

### Community 73 - "file/route.ts"
Cohesion: 0.23
Nodes (10): BASES, build(), clients(), denied(), monthly(), exportValue(), Cell, getExport() (+2 more)

### Community 74 - "agency-links.tsx"
Cohesion: 0.21
Nodes (14): H-4: componentes con más dependencias, newDefaults, BusinessOption, ClientFormDialog(), empty(), fromClient(), Props, useSimilarClients() (+6 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "supabase/proxy.ts"
Cohesion: 0.18
Nodes (11): @supabase/ssr@^0.12.7, @supabase/ssr, sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies() (+3 more)

### Community 78 - "app-frame.tsx"
Cohesion: 0.13
Nodes (24): Shell: barra lateral, selector de negocio, paleta y temas, radix-ui, AppFrame(), AppFrameProps, MobileNav(), MoreLink(), tab(), Command (+16 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "invoice-table.tsx"
Cohesion: 0.07
Nodes (47): Loading(), Loading(), PeriodChange, PeriodPicker(), CellField, EditableCell(), OpenCell, BusinessMark (+39 more)

### Community 82 - "import-report.tsx"
Cohesion: 0.17
Nodes (16): ImportDetailPage(), metadata, metadata, Notice(), Compare(), cell(), CompareRow, DETAIL (+8 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.25
Nodes (10): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+2 more)

### Community 84 - "payments.ts"
Cohesion: 0.27
Nodes (15): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, paymentSchema, reasonSchema, allocatePayment(), done() (+7 more)

### Community 86 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

### Community 87 - "rates/route.ts"
Cohesion: 0.33
Nodes (7): digest(), dynamic, GET(), maxDuration, fetchUsdRates(), RATE_PROVIDER, urls()

### Community 88 - "panel.tsx"
Cohesion: 0.11
Nodes (28): metadata, C, Donut(), Slice, toSlices(), EXPENSE, expenseHue(), hue() (+20 more)

### Community 89 - "(app)/invoices/[id]/page.tsx"
Cohesion: 0.14
Nodes (19): EditInvoicePage(), metadata, InvoicePage(), money(), metadata, Notice(), InvoiceFrame(), goTo() (+11 more)

### Community 90 - "createClient"
Cohesion: 0.09
Nodes (36): Puntos centrales del sistema, toggle(), link(), toggle(), ActionResult, businessSettingsSchema, clientBillingSchema, exchangeRateSchema (+28 more)

### Community 91 - "audit.ts"
Cohesion: 0.24
Nodes (8): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL, contentSecurityPolicy()

### Community 92 - "user-menu.tsx"
Cohesion: 0.22
Nodes (20): Row(), StatusMenu(), ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem() (+12 more)

### Community 93 - "InvoiceLines"
Cohesion: 0.18
Nodes (15): Form, InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap(), undo() (+7 more)

### Community 94 - "format.ts"
Cohesion: 0.21
Nodes (11): movementHref(), MovementTable(), movementTitle(), origin(), rateText(), Status(), CurrencyCode, formatRate() (+3 more)

### Community 95 - "portal/layout.tsx"
Cohesion: 0.22
Nodes (10): AuthLayout(), metadata, PortalLayout(), APP_NAME, Logo(), LOGO_PATHS, Wordmark(), ITEMS (+2 more)

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 100 - "native.ts"
Cohesion: 0.30
Nodes (10): download(), NativeBridge(), clearShared(), deepLinkPath(), fileNameFrom(), Listener, nativePlugins(), safeFileName() (+2 more)

### Community 101 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 103 - "app/layout.tsx"
Cohesion: 0.22
Nodes (8): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister(), isNativeAgent()

### Community 104 - "zod"
Cohesion: 0.24
Nodes (11): zod, GET(), notFound(), TABLES, passwordSchema, accept(), acceptAsCurrentUser(), acceptWithExistingAccount() (+3 more)

### Community 106 - "periods-movements.test.ts"
Cohesion: 0.39
Nodes (5): call(), draft(), id, issue(), pay()

### Community 107 - "package.json"
Cohesion: 0.15
Nodes (12): clsx@^2.1.1, puppeteer-core@^26.3.0, react-dom@^19.3.1, engines, node, name, private, type (+4 more)

### Community 108 - "db/quick-edit.test.ts"
Cohesion: 0.22
Nodes (10): as(), select(), draft(), edit(), get(), issued(), Item, payments() (+2 more)

### Community 109 - "TrendChart"
Cohesion: 0.24
Nodes (7): Chip(), TrendChart(), line(), money(), x(), y(), useTween()

### Community 110 - "members.ts"
Cohesion: 0.24
Nodes (9): save(), clientInviteSchema, memberAccessSchema, createInvitation(), inviteClientUser(), inviteLink(), revokeInvitation(), setClientAccess() (+1 more)

### Community 111 - "database.ts"
Cohesion: 0.20
Nodes (9): CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables, TablesInsert (+1 more)

### Community 112 - "native.test.ts"
Cohesion: 0.33
Nodes (3): dynamic, GET(), NativePlugins

### Community 113 - "settings.ts"
Cohesion: 0.33
Nodes (5): organizationSchema, profileSchema, updateOrganization(), updateProfile(), THEME_COOKIE

### Community 114 - "H-1: normalize() duplicado"
Cohesion: 1.00
Nodes (3): H-1: normalize() duplicado, normalize(), normalize()

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `Donut de desglose de gastos (planificado)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 742 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `(app)/payments/page.tsx`, `catalog.ts`, `harness.ts`, `public.save_service`?**
  _High betweenness centrality (0.137) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Panel` be split into smaller, more focused modules?**
  _Cohesion score 0.07317073170731707 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `harness.ts` to `xlsx.ts`, `rpc`, `import-wizard.tsx`, `expense-actions.tsx`, `invoice-document.ts`, `restore.mjs`, `schemas.ts`, `invoice-quick.tsx`, `formatMoney`, `renderInvoiceHtml`, `portal/page.tsx`, `ref_node_path`, `devDependencies`, `db/portal.test.ts`, `invoices.test.ts`, `db/import.test.ts`, `app-frame.tsx`, `invoice-table.tsx`, `rates/route.ts`, `audit.ts`, `format.ts`, `generated-rates.test.ts`, `periods-movements.test.ts`, `package.json`, `db/quick-edit.test.ts`, `native.test.ts`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06585314538186408 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `public.businesses`, `Modelo de datos documentado`, `Bitácora y fases`, `public.businesses`, `README · Sistema Financiero 2027`, `ref_node_path`, `app-frame.tsx`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `public.businesses` be split into smaller, more focused modules?**
  _Cohesion score 0.12156448202959831 - nodes in this community are weakly interconnected._