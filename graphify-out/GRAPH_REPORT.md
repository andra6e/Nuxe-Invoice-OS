# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 377 files · ~293,222 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2984 nodes · 11020 edges · 105 communities (94 shown, 11 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8a88e856`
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
- cn
- Configuración TypeScript
- README · Sistema Financiero 2027
- Prompt maestro
- import-wizard.tsx
- Design system
- Reglas financieras
- dependencies
- Button
- invoice-messages.ts
- expenses/page.tsx
- invoice-document.ts
- Scripts de npm
- xlsx.ts
- Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro
- public.invoices
- restore.mjs
- profile-forms.tsx
- postcss.config.mjs
- schemas.ts
- types.ts
- queries.ts
- invoice-quick.tsx
- public.payments
- Fase 08 · Portal
- 20261226000015_import.sql
- analytics/currencies/page.tsx
- app/layout.tsx
- autoMap
- trend-chart.tsx
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- NativeSelect
- sharing.ts
- login/page.tsx
- invoice-history.ts
- InvoiceShare
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- invoice-table.tsx
- Matriz de permisos por rol
- invoice-editor.tsx
- rates/route.ts
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- analytics/page.tsx
- Fase 09 · Hardening
- actions/invitations.ts
- Fase 10 · Migración
- StepProps
- format.ts
- devDependencies
- public.revert_import
- audit.ts
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- ToastApi
- file/route.ts
- notion-lines.mjs
- db/import.test.ts
- supabase/proxy.ts
- app-frame.tsx
- Fase 11 · iOS (preparación)
- props
- receipts/route.ts
- payments.ts
- Fase 03 · Facturación
- ringPath
- invitation-forms.tsx
- createClient
- expense-form.tsx
- toCsv
- recent-movements.tsx
- auth.ts
- Package.swift
- README.md
- vercel.json
- native.test.ts
- db/portal.test.ts
- generated-rates.test.ts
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
9. `lucide-react` - 99 edges
10. `public.invoices` - 95 edges

## Surprising Connections (you probably didn't know these)
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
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

## Communities (105 total, 11 thin omitted)

### Community 0 - "Panel"
Cohesion: 0.07
Nodes (71): BusinessesPage(), metadata, ClientPage(), metadata, ClientsPage(), first(), metadata, ORDER (+63 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.26
Nodes (16): APIs y servicios, submit(), submit(), expenseCategorySchema, confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+8 more)

### Community 2 - "invoice-share.tsx"
Cohesion: 0.11
Nodes (34): CopyStep(), copy(), Done(), EmailStep(), openMail(), remember(), send(), copy() (+26 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.06
Nodes (79): Mapa de arquitectura (estado real del código), Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Triggers de la base (auditoría, updated_at, agencias, catálogo) (+71 more)

### Community 4 - "20261226000010_currency.sql"
Cohesion: 0.12
Nodes (10): exchange_rates_one_override, expense_disbursements_rate, payment_allocations_rate, private.expense_disbursed(), private.explicit_rate(), private.report_currency(), private.usable_rates(), public.get_fx_report() (+2 more)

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
Cohesion: 0.10
Nodes (30): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+22 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.14
Nodes (26): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+18 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.07
Nodes (50): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+42 more)

### Community 12 - "cn"
Cohesion: 0.11
Nodes (50): H-4: componentes con más dependencias, @hookform/resolvers, lucide-react, radix-ui, react, react-hook-form, AccentPicker(), ACCENTS (+42 more)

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
Cohesion: 0.10
Nodes (21): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, @phosphor-icons/react@^2.1.10 (+13 more)

### Community 20 - "Button"
Cohesion: 0.16
Nodes (45): NotFound(), LoginForm(), NewPasswordForm(), RecoverForm(), NumberingDialog(), TaxRateDialog(), CategoryDialog(), MethodDialog() (+37 more)

### Community 21 - "invoice-messages.ts"
Cohesion: 0.15
Nodes (23): formatAmount(), amount(), DEFAULT_MESSAGES, DIAL, fill(), fillSubject(), InvoiceMessages, isVariable() (+15 more)

### Community 22 - "expenses/page.tsx"
Cohesion: 0.07
Nodes (56): ExpensesPage(), metadata, STATUS, TYPES, ASC_FIRST, InvoicesPage(), metadata, metadata (+48 more)

### Community 23 - "invoice-document.ts"
Cohesion: 0.05
Nodes (71): puppeteer-core@^26.3.0, puppeteer-core, InvoiceLines(), add(), duplicate(), focusLine(), remove(), swap() (+63 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "xlsx.ts"
Cohesion: 0.18
Nodes (12): Cell, cell(), CellType, columnName(), esc(), excelDate(), Sheet, sheetNames() (+4 more)

### Community 27 - "public.invoices"
Cohesion: 0.06
Nodes (70): public.currencies, audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client (+62 more)

### Community 28 - "restore.mjs"
Cohesion: 0.07
Nodes (25): config, data, dir, files, project, rows, findings, patterns (+17 more)

### Community 29 - "profile-forms.tsx"
Cohesion: 0.26
Nodes (10): metadata, ProfilePage(), metadata, PortalAccountPage(), PasswordForm(), PasswordValues, ProfileForm(), ProfileValues (+2 more)

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (87): CLIENT_STATUS_LABEL, CLIENT_STATUSES, CLIENT_TYPES, ClientStatus, ClientType, SERVICE_CATEGORIES, SERVICE_CATEGORY_LABEL, SERVICE_UNIT_LABEL (+79 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (76): H-2: Resumen consulta Supabase directamente, Módulo compartido (ui, forms, errores, tipos, lib), metadata, PaymentPage(), SearchParams, metadata, NewPaymentPage(), SearchParams (+68 more)

### Community 34 - "queries.ts"
Cohesion: 0.05
Nodes (65): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), next, ExportsPage(), metadata, AnalyticsLayout(), BusinessSettingsPage(), metadata, Section() (+57 more)

### Community 35 - "invoice-quick.tsx"
Cohesion: 0.22
Nodes (16): Actions(), AddPaymentButton(), CellEditor(), Common, nameOf(), PaidForm(), amount(), shown() (+8 more)

### Community 36 - "public.payments"
Cohesion: 0.08
Nodes (48): getPortalPayments(), audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique (+40 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "20261226000015_import.sql"
Cohesion: 0.08
Nodes (28): public.invoice_sequences, public.set_invoice_sequence(), audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number (+20 more)

### Community 39 - "analytics/currencies/page.tsx"
Cohesion: 0.06
Nodes (53): CurrencyReportPage(), HUES, KINDS, metadata, chartFor(), DetailPage(), metadata, Cells (+45 more)

### Community 40 - "app/layout.tsx"
Cohesion: 0.23
Nodes (7): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister()

### Community 41 - "autoMap"
Cohesion: 0.27
Nodes (9): add(), readText(), autoMap(), guessKind(), score(), parseCsv(), endCell(), endRecord() (+1 more)

### Community 42 - "trend-chart.tsx"
Cohesion: 0.08
Nodes (44): money(), money(), money(), money(), Client, ClientBreakdown(), pctText(), Row() (+36 more)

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
Cohesion: 0.11
Nodes (42): ExpenseActions(), Open, PayDialog(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField() (+34 more)

### Community 48 - "sharing.ts"
Cohesion: 0.10
Nodes (43): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+35 more)

### Community 49 - "login/page.tsx"
Cohesion: 0.19
Nodes (11): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+3 more)

### Community 50 - "invoice-history.ts"
Cohesion: 0.29
Nodes (9): activityEvents(), activityTitle(), CHANNEL, day(), InvoiceEvent, invoiceHistory(), Source, InvoiceActivity (+1 more)

### Community 51 - "InvoiceShare"
Cohesion: 0.31
Nodes (7): DownloadButton(), download(), InvoiceActions(), InvoiceShare(), useInvoicePdf(), fetchInvoiceFile(), saveFile()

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
Cohesion: 0.05
Nodes (51): Loading(), Block(), Loading(), Loading(), changeIssue(), setPeriod(), CellField, EditableCell() (+43 more)

### Community 56 - "Matriz de permisos por rol"
Cohesion: 0.21
Nodes (9): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+1 more)

### Community 57 - "invoice-editor.tsx"
Cohesion: 0.09
Nodes (32): downloadCsv(), FileCard(), ImportWizard(), change(), update(), LoadedFile, buildPreview(), clientDefaults() (+24 more)

### Community 58 - "rates/route.ts"
Cohesion: 0.29
Nodes (8): digest(), dynamic, GET(), maxDuration, isPublicPath(), fetchUsdRates(), RATE_PROVIDER, urls()

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 60 - "Guía de Graphify del proyecto"
Cohesion: 0.18
Nodes (7): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql, Límite: el parser SQL crea nodos falsos y no llega a columnas

### Community 61 - "analytics/page.tsx"
Cohesion: 0.08
Nodes (40): Figure, FinancialPage(), delta(), late(), money(), plural(), metadata, AnalyticsPage() (+32 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "actions/invitations.ts"
Cohesion: 0.46
Nodes (7): passwordSchema, accept(), acceptAsCurrentUser(), acceptWithExistingAccount(), acceptWithNewAccount(), newAccountSchema, getInvitationPreview()

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 66 - "format.ts"
Cohesion: 0.09
Nodes (35): InvoicePage(), money(), maxDuration, metadata, Notice(), metadata, PortalInvoicePage(), metadata (+27 more)

### Community 67 - "devDependencies"
Cohesion: 0.10
Nodes (26): devDependencies, eslint@^10.17.0, eslint-config-next@^16.5.3, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4 (+18 more)

### Community 68 - "public.revert_import"
Cohesion: 0.10
Nodes (16): H-5: save_service definido en las migraciones 4 y 5, public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.get_payment(), public.list_deliverables(), public.preview_rate_impact() (+8 more)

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

### Community 74 - "file/route.ts"
Cohesion: 0.15
Nodes (16): BASES, build(), clients(), denied(), GET(), monthly(), Col, EXPORT_COLUMNS (+8 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "supabase/proxy.ts"
Cohesion: 0.19
Nodes (10): @supabase/ssr@^0.12.7, @supabase/ssr, sessionCookieOptions, PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+2 more)

### Community 78 - "app-frame.tsx"
Cohesion: 0.05
Nodes (69): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, @phosphor-icons/react, SettingsLayout(), AuthLayout(), metadata, PortalLayout(), APP_NAME (+61 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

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

### Community 89 - "invitation-forms.tsx"
Cohesion: 0.33
Nodes (9): CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), SwitchAccountButton(), useSubmit() (+1 more)

### Community 90 - "createClient"
Cohesion: 0.10
Nodes (68): Puntos centrales del sistema, submit(), toggle(), link(), save(), toggle(), save(), ActionResult (+60 more)

### Community 91 - "expense-form.tsx"
Cohesion: 0.10
Nodes (23): motion, ExportList(), button(), download(), What, decimalsOf(), ExpenseForm(), GenerateRecurringButton() (+15 more)

### Community 93 - "toCsv"
Cohesion: 0.53
Nodes (3): csvCell(), toCsv(), importReportCsv()

### Community 94 - "recent-movements.tsx"
Cohesion: 0.18
Nodes (20): FILTERS, Found, RecentMovements(), column(), toggle(), Row(), MovementStatus(), MovementTable() (+12 more)

### Community 95 - "auth.ts"
Cohesion: 0.18
Nodes (13): Uso de Supabase Auth, @supabase/supabase-js@^2.121.0, @supabase/supabase-js, GET(), assertPublicEnv(), publicEnv, loginSchema, recoverSchema (+5 more)

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 100 - "native.test.ts"
Cohesion: 0.18
Nodes (16): dynamic, GET(), download(), NativeBridge(), canShareFile(), openShareSheet(), clearShared(), deepLinkPath() (+8 more)

### Community 101 - "db/portal.test.ts"
Cohesion: 0.24
Nodes (8): draft(), inv, invite(), invoice(), keys(), list(), pay(), portalUser()

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 104 - "edit-issued.test.ts"
Cohesion: 0.33
Nodes (4): get(), issued(), pay(), save()

### Community 106 - "periods-movements.test.ts"
Cohesion: 0.39
Nodes (5): call(), draft(), id, issue(), pay()

### Community 107 - "20261226000020_invoice_sharing.sql"
Cohesion: 0.29
Nodes (10): guard, invoice_activity_invoice, invoice_activity_key, private.business_json(), private.guard_invoice_activity(), public.finish_invoice_email(), public.invoice_activity, public.list_invoice_activity() (+2 more)

### Community 108 - "db/quick-edit.test.ts"
Cohesion: 0.22
Nodes (10): as(), select(), draft(), edit(), get(), issued(), Item, payments() (+2 more)

### Community 112 - "database.ts"
Cohesion: 0.20
Nodes (9): CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables, TablesInsert (+1 more)

## Knowledge Gaps
- **19 isolated node(s):** `WebKit`, `PackageDescription`, `proxy.ts renueva la sesión (no es la seguridad real)`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 770 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `expenses/page.tsx`, `schemas.ts`, `harness.ts`, `public.revert_import`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `proxy.ts renueva la sesión (no es la seguridad real)` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Panel` be split into smaller, more focused modules?**
  _Cohesion score 0.06504702194357367 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `harness.ts` to `rpc`, `import-wizard.tsx`, `invoice-messages.ts`, `expenses/page.tsx`, `invoice-document.ts`, `xlsx.ts`, `restore.mjs`, `schemas.ts`, `invoice-table.tsx`, `rates/route.ts`, `analytics/page.tsx`, `format.ts`, `devDependencies`, `audit.ts`, `invoices.test.ts`, `db/import.test.ts`, `app-frame.tsx`, `ringPath`, `toCsv`, `native.test.ts`, `db/portal.test.ts`, `generated-rates.test.ts`, `edit-issued.test.ts`, `periods-movements.test.ts`, `db/quick-edit.test.ts`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `invoice-share.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11379800853485064 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `public.businesses`, `Modelo de datos documentado`, `Bitácora y fases`, `README · Sistema Financiero 2027`, `public.invoices`, `restore.mjs`, `app-frame.tsx`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06316831683168317 - nodes in this community are weakly interconnected._