# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 306 files · ~227,709 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .storyboard 1, .plist 1)

## Summary
- 2411 nodes · 8717 edges · 102 communities (93 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e272fc28`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- formatMoney
- createClient
- app/layout.tsx
- Tablas base y permisos SQL
- app-frame.tsx
- Clientes y servicios (Fase 2)
- Modelo de datos documentado
- Decisiones y arquitectura
- rpc
- Bitácora y fases
- Integración continua
- public.businesses
- supabase/proxy.ts
- Configuración TypeScript
- PROGRESS.md
- Prompt maestro
- import-wizard.tsx
- Design system
- Reglas financieras
- dependencies
- Button
- expense-actions.tsx
- Diagnóstico v1 y migración
- invoice-document.ts
- Scripts de npm
- 20261226000015_import.sql
- Referencia visual
- 20261226000006_invoices.sql
- restore.mjs
- services-manager.tsx
- postcss.config.mjs
- schemas.ts
- types.ts
- queries.ts
- user-menu.tsx
- public.currencies
- Fase 08 · Portal
- expense-form.tsx
- overview/page.tsx
- Matriz de permisos por rol
- renderInvoiceHtml
- Badge
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- zodFieldErrors
- invitacion/[token]/page.tsx
- cn
- Fase 03 · Facturación
- (app)/payments/page.tsx
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- profile-forms.tsx
- auth.ts
- next
- paginateDocument
- Fase 06 · Monedas
- Guía de Graphify del proyecto
- payments.ts
- Fase 09 · Hardening
- InvoiceEditor
- Fase 10 · Migración
- benchmark-db.mjs
- actions/invitations.ts
- devDependencies
- public.save_service
- db/portal.test.ts
- invoices.test.ts
- tabs.tsx
- Despliegue, copias y recuperación
- skeleton.tsx
- services.ts
- notion-lines.mjs
- db/import.test.ts
- native.ts
- ToastApi
- Fase 11 · iOS (preparación)
- period.ts
- package.json
- receipts/route.ts
- Panel
- database.ts
- native.test.ts
- context.ts
- rates-manager.tsx
- ok
- audit.ts
- App iOS
- eslint
- server.ts
- server/portal.ts
- Package.swift
- README.md
- CommandPalette
- portal/layout.tsx
- Command

## God Nodes (most connected - your core abstractions)
1. `Button()` - 141 edges
2. `createClient()` - 120 edges
3. `next` - 108 edges
4. `Panel()` - 99 edges
5. `PanelHeader()` - 98 edges
6. `public.businesses` - 95 edges
7. `cn()` - 90 edges
8. `lucide-react` - 87 edges
9. `public.currencies` - 77 edges
10. `formatMoney()` - 76 edges

## Surprising Connections (you probably didn't know these)
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `Componentes y módulos afectados` --references--> `getSetupSteps()`  [INFERRED]
  docs/development/phases/PHASE_07.md → src/server/queries.ts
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

## Communities (102 total, 9 thin omitted)

### Community 0 - "formatMoney"
Cohesion: 0.09
Nodes (46): money(), ExpensePage(), money(), metadata, ExpensesPage(), first(), metadata, SearchParams (+38 more)

### Community 1 - "createClient"
Cohesion: 0.20
Nodes (35): APIs y servicios, submit(), submit(), submit(), save(), createClient(), confirmExpense(), done() (+27 more)

### Community 2 - "app/layout.tsx"
Cohesion: 0.22
Nodes (8): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister(), isNativeAgent()

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.06
Nodes (75): Mapa de arquitectura (estado real del código), H-2: Resumen consulta Supabase directamente, Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell (+67 more)

### Community 4 - "app-frame.tsx"
Cohesion: 0.20
Nodes (19): Shell: barra lateral, selector de negocio, paleta y temas, AuthLayout(), AppFrame(), AppFrameProps, MobileNav(), isActive(), mobileItems(), NAV_MAIN (+11 more)

### Community 5 - "Clientes y servicios (Fase 2)"
Cohesion: 0.12
Nodes (42): Módulo Clientes, Módulo Servicios, Triggers de la base (auditoría, updated_at, agencias, catálogo), Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses, agency_clients_end (+34 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.09
Nodes (39): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+31 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.08
Nodes (13): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+5 more)

### Community 8 - "rpc"
Cohesion: 0.11
Nodes (23): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+15 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.17
Nodes (20): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+12 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.07
Nodes (52): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+44 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.18
Nodes (11): @supabase/ssr@^0.12.7, @supabase/ssr, contentSecurityPolicy(), sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession() (+3 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "PROGRESS.md"
Cohesion: 0.36
Nodes (7): scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3, Puerta de salida de cada fase

### Community 15 - "Prompt maestro"
Cohesion: 0.12
Nodes (30): Fase 0 Discovery, Fase 1 Foundation, Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado), Fase 6 Monedas (planificado) (+22 more)

### Community 16 - "import-wizard.tsx"
Cohesion: 0.06
Nodes (64): PAD, TrendChart(), money(), path(), x(), y(), Compare(), cell() (+56 more)

### Community 17 - "Design system"
Cohesion: 0.10
Nodes (24): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+16 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, next@^16.5.3, radix-ui@^1.10.0, react@^19.3.1 (+10 more)

### Community 20 - "Button"
Cohesion: 0.17
Nodes (48): NotFound(), NumberingDialog(), TaxRateDialog(), BusinessSettingsForm(), CategoryDialog(), MethodDialog(), NewBusinessDialog(), LinkEndClientDialog() (+40 more)

### Community 21 - "expense-actions.tsx"
Cohesion: 0.12
Nodes (40): ExpenseActions(), Open, PayDialog(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField() (+32 more)

### Community 22 - "Diagnóstico v1 y migración"
Cohesion: 0.22
Nodes (8): Brechas B1–B13 de la v1 frente al prompt maestro, Datos de origen de Notion (111 facturas, numeración irregular), Diagnóstico del estado actual (Fase 0), Entorno local sin Docker ni Supabase CLI, nuxe-facturas (v1 en producción), Riesgos detectados en Fase 0, Fase 10 Migración (planificado), Capas de prueba

### Community 23 - "invoice-document.ts"
Cohesion: 0.11
Nodes (25): puppeteer-core@^26.3.0, puppeteer-core, DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument (+17 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.08
Nodes (27): public.invoice_sequences, public.set_invoice_sequence(), audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number (+19 more)

### Community 26 - "Referencia visual"
Cohesion: 0.25
Nodes (7): Gráfico de dona con desglose de gastos por categoría (referencia de terceros), Gráfico de flujo financiero: ingresos frente a gastos con selector de periodo (referencia de terceros), Barra lateral de iconos y cabecera con búsqueda y exportación (referencia de terceros), Referencia visual de dashboard (diseño de terceros, no es esta aplicación), Tabla de transacciones recientes con filtro y estados (referencia de terceros), Tarjetas KPI con barra segmentada y variación mensual (referencia de terceros), Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.08
Nodes (55): public.currencies, audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client (+47 more)

### Community 28 - "restore.mjs"
Cohesion: 0.07
Nodes (25): config, data, dir, files, project, rows, findings, patterns (+17 more)

### Community 29 - "services-manager.tsx"
Cohesion: 0.10
Nodes (24): BusinessOption, empty(), fromClient(), Props, useSimilarClients(), CLIENT_STATUS_LABEL, CLIENT_STATUSES, CLIENT_TYPE_LABEL (+16 more)

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (58): AllocationInput, amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, ClientBillingInput, ClientInput, ClientInviteInput (+50 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (59): H-4: componentes con más dependencias, Módulo compartido (ui, forms, errores, tipos, lib), METHOD_KIND_LABEL, AccessRow, INVITE_STATUS, RoleKey, AllocationStatus, AuditEntry (+51 more)

### Community 34 - "queries.ts"
Cohesion: 0.06
Nodes (60): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), EditExpensePage(), metadata, metadata, RecurringPage(), metadata, VendorsPage(), EditInvoicePage() (+52 more)

### Community 35 - "user-menu.tsx"
Cohesion: 0.36
Nodes (14): ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem(), DropdownLabel(), DropdownRadioGroup (+6 more)

### Community 36 - "public.currencies"
Cohesion: 0.09
Nodes (45): getPortalPayments(), exchange_rates_lookup, public.exchange_rates, audit, check_totals, guard, guard_void, payment_allocations_invoice (+37 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "expense-form.tsx"
Cohesion: 0.17
Nodes (11): decimalsOf(), ExpenseForm(), BusinessOption, FREQUENCY_LABEL, ReceiptInput(), FieldErrors, CostType, ExpenseDetail (+3 more)

### Community 39 - "overview/page.tsx"
Cohesion: 0.09
Nodes (52): CurrencyReportPage(), money(), KINDS, metadata, DetailPage(), metadata, Cells, csv() (+44 more)

### Community 40 - "Matriz de permisos por rol"
Cohesion: 0.16
Nodes (13): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+5 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.17
Nodes (21): formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal(), rescale() (+13 more)

### Community 42 - "Badge"
Cohesion: 0.15
Nodes (18): BusinessesPage(), metadata, ClientPage(), metadata, ClientsPage(), first(), metadata, SearchParams (+10 more)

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

### Community 47 - "zodFieldErrors"
Cohesion: 0.20
Nodes (15): Uso de Supabase Auth, GET(), organizationSchema, profileSchema, recoverSchema, safeNext(), changePassword(), requestPasswordReset() (+7 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.18
Nodes (21): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+13 more)

### Community 49 - "cn"
Cohesion: 0.11
Nodes (41): @hookform/resolvers, lucide-react, react, react-hook-form, LoginForm(), NewPasswordForm(), RecoverForm(), AccentPicker() (+33 more)

### Community 50 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

### Community 51 - "(app)/payments/page.tsx"
Cohesion: 0.09
Nodes (34): DeliverablesPage(), first(), metadata, SearchParams, first(), InvoicesPage(), metadata, SearchParams (+26 more)

### Community 52 - "mobile/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @capacitor/app@9.0.3, @capacitor/core@9.2.1, @capacitor/filesystem@9.0.0, @capacitor/ios@9.2.1, @capacitor/share@9.0.3, devDependencies, @capacitor/cli@9.2.1 (+16 more)

### Community 53 - "harness.ts"
Cohesion: 0.25
Nodes (16): vitest, Actor, addMember(), ANON, as(), createTestDb(), createUser(), seedOrganization() (+8 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+6 more)

### Community 55 - "profile-forms.tsx"
Cohesion: 0.23
Nodes (11): metadata, ProfilePage(), metadata, PortalAccountPage(), PasswordForm(), PasswordValues, ProfileForm(), ProfileValues (+3 more)

### Community 56 - "auth.ts"
Cohesion: 0.23
Nodes (9): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), AuthCard() (+1 more)

### Community 57 - "next"
Cohesion: 0.13
Nodes (16): next, metadata, PortalInvoicePage(), metadata, PortalHome(), STATUS, metadata, PortalPaymentsPage() (+8 more)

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
Cohesion: 0.21
Nodes (16): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, paymentSchema, reasonSchema, allocatePayment(), done() (+8 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "InvoiceEditor"
Cohesion: 0.18
Nodes (10): buildPreview(), clientDefaults(), emptyLine(), InvoiceEditor(), pickClient(), setPeriod(), monthRange(), toFormValues() (+2 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 10 · Migración (+6 more)

### Community 65 - "benchmark-db.mjs"
Cohesion: 0.20
Nodes (9): @electric-sql/pglite@^0.6.4, @electric-sql/pglite, ALL, as(), bus, cases, INVOICES, one() (+1 more)

### Community 66 - "actions/invitations.ts"
Cohesion: 0.25
Nodes (15): CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), SwitchAccountButton(), useSubmit() (+7 more)

### Community 67 - "devDependencies"
Cohesion: 0.12
Nodes (16): devDependencies, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~6.0.3 (+8 more)

### Community 68 - "public.save_service"
Cohesion: 0.11
Nodes (11): H-5: save_service definido en las migraciones 4 y 5, private.bootstrap_owner(), public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.list_deliverables(), public.preview_rate_impact() (+3 more)

### Community 69 - "db/portal.test.ts"
Cohesion: 0.24
Nodes (8): draft(), inv, invite(), invoice(), keys(), list(), pay(), portalUser()

### Community 70 - "invoices.test.ts"
Cohesion: 0.33
Nodes (8): draft(), getInvoice(), issue(), line(), newClient(), newEndClient(), save(), shared()

### Community 71 - "tabs.tsx"
Cohesion: 0.47
Nodes (4): AnalyticsLayout(), AnalyticsTabs(), KEEP, TABS

### Community 72 - "Despliegue, copias y recuperación"
Cohesion: 0.25
Nodes (8): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, 7. Corte: pasar de la v1 al sistema nuevo, Despliegue, copias y recuperación

### Community 73 - "skeleton.tsx"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), Skeleton()

### Community 74 - "services.ts"
Cohesion: 0.32
Nodes (7): toggle(), serviceSchema, createService(), payload(), setServiceActive(), updateService(), uuid

### Community 75 - "notion-lines.mjs"
Cohesion: 0.12
Nodes (11): done, entries, file, found, head, lines, pages, previous (+3 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "native.ts"
Cohesion: 0.28
Nodes (11): downloadCsv(), download(), NativeBridge(), clearShared(), deepLinkPath(), fileNameFrom(), Listener, nativePlugins() (+3 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "period.ts"
Cohesion: 0.31
Nodes (13): addDays(), addMonths(), calendar(), daysBetween(), isDate(), iso(), lastDay(), MONTHS (+5 more)

### Community 82 - "package.json"
Cohesion: 0.15
Nodes (12): motion@^15.0.3, react-dom@^19.3.1, @supabase/supabase-js@^2.121.0, engines, node, name, private, type (+4 more)

### Community 83 - "receipts/route.ts"
Cohesion: 0.24
Nodes (10): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+2 more)

### Community 84 - "Panel"
Cohesion: 0.10
Nodes (33): BusinessSettingsPage(), metadata, metadata, NewExpensePage(), metadata, NewInvoicePage(), SearchParams, Dashboard() (+25 more)

### Community 86 - "database.ts"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 87 - "native.test.ts"
Cohesion: 0.25
Nodes (3): dynamic, GET(), NativePlugins

### Community 88 - "context.ts"
Cohesion: 0.24
Nodes (8): metadata, NoAccessPage(), themeSchema, cookieOpts, setOrganization(), getMe, ORG_COOKIE, SCOPE_COOKIE

### Community 89 - "rates-manager.tsx"
Cohesion: 0.39
Nodes (6): DialogState, day(), isStaleRate(), rateAge(), STALE_RATE_DAYS, ExchangeRate

### Community 90 - "ok"
Cohesion: 0.13
Nodes (21): toggle(), link(), ActionResult, businessSettingsSchema, clientBillingSchema, createBusiness(), updateBusiness(), createClientRecord() (+13 more)

### Community 91 - "audit.ts"
Cohesion: 0.28
Nodes (7): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL

### Community 92 - "App iOS"
Cohesion: 0.29
Nodes (7): 1. Cómo funciona, 2. Requisitos, 3. Compilar, 4. Enlaces que abren la app, 5. Antes de publicar, 6. Prueba en el dispositivo, App iOS

### Community 93 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 94 - "server.ts"
Cohesion: 0.21
Nodes (11): zod, GET(), notFound(), TABLES, assertPublicEnv(), publicEnv, clientInviteSchema, memberAccessSchema (+3 more)

### Community 95 - "server/portal.ts"
Cohesion: 0.40
Nodes (4): PortalQuery, PortalInvoice, PortalInvoices, PortalPayments

### Community 99 - "CommandPalette"
Cohesion: 0.33
Nodes (5): H-1: normalize() duplicado, normalize(), CommandPalette(), normalize(), setTheme()

### Community 100 - "portal/layout.tsx"
Cohesion: 0.43
Nodes (5): metadata, PortalLayout(), ITEMS, PortalNav(), Toaster()

## Knowledge Gaps
- **24 isolated node(s):** `WebKit`, `PackageDescription`, `F6 Anulación con motivo (planificado)`, `Donut de desglose de gastos (planificado)`, `Gráfico de flujo financiero (planificado)` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 630 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `Clientes y servicios (Fase 2)` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `services-manager.tsx`, `(app)/payments/page.tsx`, `harness.ts`, `public.save_service`?**
  _High betweenness centrality (0.155) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `F6 Anulación con motivo (planificado)` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `formatMoney` be split into smaller, more focused modules?**
  _Cohesion score 0.09074410163339383 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `formatMoney`, `createClient`, `app/layout.tsx`, `app-frame.tsx`, `supabase/proxy.ts`, `import-wizard.tsx`, `dependencies`, `Button`, `expense-actions.tsx`, `services-manager.tsx`, `types.ts`, `queries.ts`, `user-menu.tsx`, `expense-form.tsx`, `overview/page.tsx`, `Badge`, `next.config.ts`, `zodFieldErrors`, `invitacion/[token]/page.tsx`, `cn`, `(app)/payments/page.tsx`, `profile-forms.tsx`, `auth.ts`, `payments.ts`, `actions/invitations.ts`, `tabs.tsx`, `services.ts`, `package.json`, `Panel`, `context.ts`, `rates-manager.tsx`, `ok`, `server.ts`, `portal/layout.tsx`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.0584893751314959 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `app-frame.tsx`, `Clientes y servicios (Fase 2)`, `Modelo de datos documentado`, `Bitácora y fases`, `20261226000006_invoices.sql`, `restore.mjs`, `public.currencies`, `invitacion/[token]/page.tsx`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Should `Clientes y servicios (Fase 2)` be split into smaller, more focused modules?**
  _Cohesion score 0.12322695035460993 - nodes in this community are weakly interconnected._