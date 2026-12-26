# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 315 files · ~235,690 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 8, .storyboard 1, .plist 1)

## Summary
- 2480 nodes · 8871 edges · 105 communities (98 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 94 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9657dfa1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- PanelHeader
- dbErrorMessage
- app/layout.tsx
- Tablas base y permisos SQL
- app-frame.tsx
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
- Diagnóstico v1 y migración
- invoice-document.ts
- Scripts de npm
- 20261226000015_import.sql
- Referencia visual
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
- cn
- .application
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- zodFieldErrors
- invitacion/[token]/page.tsx
- react
- user-menu.tsx
- (app)/payments/page.tsx
- mobile/package.json
- harness.ts
- Fase 07 · Analytics
- profile-forms.tsx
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
- fail
- devDependencies
- public.save_service
- db/portal.test.ts
- invoices.test.ts
- benchmark-db.mjs
- Despliegue, copias y recuperación
- skeleton.tsx
- zod
- notion-lines.mjs
- db/import.test.ts
- native.ts
- client-access.tsx
- Fase 11 · iOS (preparación)
- period.ts
- unit/import.test.ts
- receipts/route.ts
- overview/page.tsx
- database.ts
- rates/route.ts
- payment-actions.tsx
- next
- createClient
- audit.ts
- App iOS
- income-donut.tsx
- portal/layout.tsx
- server/portal.ts
- Package.swift
- README.md
- vercel.json
- members.ts
- context.ts
- generated-rates.test.ts
- CommandPalette
- invoice-document.test.ts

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

## Communities (105 total, 7 thin omitted)

### Community 0 - "PanelHeader"
Cohesion: 0.09
Nodes (51): BusinessesPage(), metadata, ClientPage(), metadata, ClientsPage(), first(), metadata, SearchParams (+43 more)

### Community 1 - "dbErrorMessage"
Cohesion: 0.34
Nodes (16): APIs y servicios, submit(), submit(), confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement(), recordExpense() (+8 more)

### Community 2 - "app/layout.tsx"
Cohesion: 0.23
Nodes (7): geistMono, geistSans, generateViewport(), inNativeApp(), metadata, RootLayout(), PwaRegister()

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.07
Nodes (74): Mapa de arquitectura (estado real del código), H-2: Resumen consulta Supabase directamente, Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell (+66 more)

### Community 4 - "app-frame.tsx"
Cohesion: 0.17
Nodes (20): Shell: barra lateral, selector de negocio, paleta y temas, radix-ui, AppLayout(), AppFrame(), AppFrameProps, MobileNav(), Command, isActive() (+12 more)

### Community 5 - "public.businesses"
Cohesion: 0.09
Nodes (56): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses, agency_clients_end, audit (+48 more)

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
Cohesion: 0.06
Nodes (56): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+48 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.22
Nodes (9): @supabase/ssr, sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+1 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.13
Nodes (19): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), scripts/check-bundle.mjs: control de secretos en el bundle (+11 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.12
Nodes (30): Fase 0 Discovery, Fase 1 Foundation, Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado), Fase 6 Monedas (planificado) (+22 more)

### Community 16 - "import-wizard.tsx"
Cohesion: 0.14
Nodes (19): LoadedFile, Compared, CsvReport, DateOrder, Field, FieldType, IMPORT_FIELDS, ImportKind (+11 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, radix-ui@^1.10.0 (+16 more)

### Community 20 - "Button"
Cohesion: 0.17
Nodes (51): LoginForm(), NewPasswordForm(), RecoverForm(), AccentPicker(), NumberingDialog(), TaxRateDialog(), BusinessSettingsForm(), CategoryDialog() (+43 more)

### Community 21 - "expense-actions.tsx"
Cohesion: 0.10
Nodes (43): Módulo compartido (ui, forms, errores, tipos, lib), ExpenseActions(), Open, PayDialog(), decimalsOf(), ExpenseForm(), chosenRate(), defaultRate() (+35 more)

### Community 22 - "Diagnóstico v1 y migración"
Cohesion: 0.22
Nodes (8): Brechas B1–B13 de la v1 frente al prompt maestro, Datos de origen de Notion (111 facturas, numeración irregular), Diagnóstico del estado actual (Fase 0), Entorno local sin Docker ni Supabase CLI, nuxe-facturas (v1 en producción), Riesgos detectados en Fase 0, Fase 10 Migración (planificado), Capas de prueba

### Community 23 - "invoice-document.ts"
Cohesion: 0.12
Nodes (22): puppeteer-core@^26.3.0, puppeteer-core, DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument (+14 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.12
Nodes (21): audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number, import_rows_once, invoices_import (+13 more)

### Community 26 - "Referencia visual"
Cohesion: 0.25
Nodes (7): Gráfico de dona con desglose de gastos por categoría (referencia de terceros), Gráfico de flujo financiero: ingresos frente a gastos con selector de periodo (referencia de terceros), Barra lateral de iconos y cabecera con búsqueda y exportación (referencia de terceros), Referencia visual de dashboard (diseño de terceros, no es esta aplicación), Tabla de transacciones recientes con filtro y estados (referencia de terceros), Tarjetas KPI con barra segmentada y variación mensual (referencia de terceros), Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.10
Nodes (16): guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list, private.guard_business_client() (+8 more)

### Community 28 - "restore.mjs"
Cohesion: 0.11
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "20261226000016_generated_rates.sql"
Cohesion: 0.11
Nodes (8): private.generated_ops(), private.line_ops(), public.get_debtors(), public.get_generated(), public.rate_sync_plan(), public.save_service(), public.sync_exchange_rates(), services_one_default

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (59): AllocationInput, amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, ClientBillingInput, ClientInput, ClientInviteInput (+51 more)

### Community 33 - "types.ts"
Cohesion: 0.03
Nodes (61): METHOD_KIND_LABEL, BusinessOption, FREQUENCY_LABEL, ClientStatus, ClientType, ServiceUnit, RoleKey, AllocationStatus (+53 more)

### Community 34 - "queries.ts"
Cohesion: 0.07
Nodes (57): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), BusinessSettingsPage(), metadata, EditExpensePage(), metadata, metadata, NewExpensePage(), metadata (+49 more)

### Community 35 - "ImportWizard"
Cohesion: 0.18
Nodes (17): FileCard(), ImportWizard(), add(), build(), change(), check(), update(), readText() (+9 more)

### Community 36 - "public.currencies"
Cohesion: 0.07
Nodes (68): getPortalPayments(), public.currencies, audit, public.create_public_link(), public.delete_invoice_draft(), public.get_invoice(), public.invoice_snapshots, public.invoices (+60 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

### Community 39 - "overview/page.tsx"
Cohesion: 0.09
Nodes (49): lucide-react, CurrencyReportPage(), money(), KINDS, metadata, DetailPage(), metadata, Cells (+41 more)

### Community 40 - "Matriz de permisos por rol"
Cohesion: 0.16
Nodes (13): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+5 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.16
Nodes (22): formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal(), rescale() (+14 more)

### Community 42 - "cn"
Cohesion: 0.15
Nodes (20): AnalyticsLayout(), ImportDetailPage(), metadata, Notice(), AnalyticsTabs(), KEEP, TABS, KpiCard() (+12 more)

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
Cohesion: 0.15
Nodes (25): Uso de Supabase Auth, GET(), CLOSED, InvitationPage(), metadata, SwitchAccountButton(), assertPublicEnv(), publicEnv (+17 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.19
Nodes (23): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+15 more)

### Community 49 - "react"
Cohesion: 0.07
Nodes (39): @hookform/resolvers, react, react-hook-form, NotFound(), ACCENTS, formSchema, FormValues, newDefaults (+31 more)

### Community 50 - "user-menu.tsx"
Cohesion: 0.39
Nodes (13): ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem(), DropdownLabel(), DropdownRadioGroup (+5 more)

### Community 51 - "(app)/payments/page.tsx"
Cohesion: 0.10
Nodes (29): ExpensesPage(), first(), metadata, SearchParams, STATUS, TYPES, first(), metadata (+21 more)

### Community 52 - "mobile/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @capacitor/app@9.0.3, @capacitor/core@9.2.1, @capacitor/filesystem@9.0.0, @capacitor/ios@9.2.1, @capacitor/share@9.0.3, devDependencies, @capacitor/cli@9.2.1 (+16 more)

### Community 53 - "harness.ts"
Cohesion: 0.37
Nodes (11): vitest, addMember(), ANON, as(), createTestDb(), createUser(), seedOrganization(), select() (+3 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+6 more)

### Community 55 - "profile-forms.tsx"
Cohesion: 0.16
Nodes (15): metadata, ProfilePage(), metadata, PortalAccountPage(), AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), useSubmit() (+7 more)

### Community 56 - "auth.ts"
Cohesion: 0.19
Nodes (11): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+3 more)

### Community 57 - "formatMoney"
Cohesion: 0.13
Nodes (29): money(), InvoicePage(), money(), metadata, Notice(), metadata, PortalInvoicePage(), metadata (+21 more)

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
Cohesion: 0.24
Nodes (14): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, paymentSchema, reasonSchema, allocatePayment(), done() (+6 more)

### Community 62 - "Fase 09 · Hardening"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 09 · Hardening (+6 more)

### Community 63 - "cn"
Cohesion: 0.14
Nodes (17): buildPreview(), clientDefaults(), emptyLine(), InvoiceEditor(), money(), pickClient(), setPeriod(), ITEM_TYPE_LABEL (+9 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Carga real (2026-12-26), Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos (+7 more)

### Community 65 - "ref_node_path"
Cohesion: 0.15
Nodes (6): config, findings, patterns, secrets, STATIC_DIR, walk()

### Community 66 - "fail"
Cohesion: 0.32
Nodes (13): submit(), taxRateSchema, createInvoiceLink(), deleteInvoiceDraft(), done(), issueInvoice(), revokeInvoiceLink(), saveInvoiceDraft() (+5 more)

### Community 67 - "devDependencies"
Cohesion: 0.10
Nodes (26): devDependencies, eslint@^10.17.0, eslint-config-next@^16.5.3, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4 (+18 more)

### Community 68 - "public.save_service"
Cohesion: 0.07
Nodes (16): H-5: save_service definido en las migraciones 4 y 5, private.rate_limits, private.hit_rate_limit(), public.save_service(), public.save_service(), private.receipt_allowed(), private.receipt_path_input(), public.save_payment_method() (+8 more)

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

### Community 73 - "skeleton.tsx"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), Skeleton()

### Community 74 - "zod"
Cohesion: 0.19
Nodes (11): zod, GET(), notFound(), TABLES, toggle(), serviceSchema, createService(), payload() (+3 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.09
Nodes (15): done, entries, file, found, head, lines, listed, pages (+7 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 77 - "native.ts"
Cohesion: 0.18
Nodes (15): dynamic, GET(), downloadCsv(), download(), NativeBridge(), clearShared(), deepLinkPath(), fileNameFrom() (+7 more)

### Community 78 - "client-access.tsx"
Cohesion: 0.11
Nodes (19): H-4: componentes con más dependencias, CreatedInvite, InviteLink(), AccessRow, InvitationRow(), INVITE_STATUS, DialogClose, useEscapeClosesListFirst() (+11 more)

### Community 79 - "Fase 11 · iOS (preparación)"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 11 · iOS (preparación) (+6 more)

### Community 81 - "period.ts"
Cohesion: 0.28
Nodes (14): addDays(), addMonths(), calendar(), daysBetween(), isDate(), iso(), lastDay(), MONTHS (+6 more)

### Community 82 - "unit/import.test.ts"
Cohesion: 0.27
Nodes (8): IMPORT_KINDS, KIND_FILE, monthOf(), parseAmount(), parseDate(), parseMonth(), toImportRows(), two()

### Community 83 - "receipts/route.ts"
Cohesion: 0.24
Nodes (10): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+2 more)

### Community 84 - "overview/page.tsx"
Cohesion: 0.08
Nodes (32): AnalyticsPage(), money(), metadata, Table(), Dashboard(), money(), metadata, OverviewPage() (+24 more)

### Community 86 - "database.ts"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 87 - "rates/route.ts"
Cohesion: 0.33
Nodes (7): digest(), dynamic, GET(), maxDuration, fetchUsdRates(), RATE_PROVIDER, urls()

### Community 88 - "payment-actions.tsx"
Cohesion: 0.24
Nodes (11): GenerateRecurringButton(), useIdempotencyKey(), useRun(), ImportActions(), AllocateDialog(), Open, PaymentActions(), ReverseAllocationButton() (+3 more)

### Community 89 - "next"
Cohesion: 0.12
Nodes (15): next, DeliverablesPage(), first(), metadata, SearchParams, first(), InvoicesPage(), metadata (+7 more)

### Community 90 - "createClient"
Cohesion: 0.11
Nodes (31): Puntos centrales del sistema, toggle(), link(), save(), ActionResult, businessSettingsSchema, clientBillingSchema, organizationSchema (+23 more)

### Community 91 - "audit.ts"
Cohesion: 0.24
Nodes (8): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL, contentSecurityPolicy()

### Community 92 - "App iOS"
Cohesion: 0.29
Nodes (7): 1. Cómo funciona, 2. Requisitos, 3. Compilar, 4. Enlaces que abren la app, 5. Antes de publicar, 6. Prueba en el dispositivo, App iOS

### Community 93 - "income-donut.tsx"
Cohesion: 0.33
Nodes (7): C, fill(), IncomeDonut(), IncomeSlice, short(), donutArcs(), spreadLabels()

### Community 94 - "portal/layout.tsx"
Cohesion: 0.31
Nodes (7): AuthLayout(), metadata, PortalLayout(), ITEMS, PortalNav(), Logo(), Toaster()

### Community 95 - "server/portal.ts"
Cohesion: 0.33
Nodes (5): getPortalInvoices(), PortalQuery, PortalInvoice, PortalInvoices, PortalPayments

### Community 99 - "vercel.json"
Cohesion: 0.40
Nodes (4): crons, framework, regions, $schema

### Community 100 - "members.ts"
Cohesion: 0.32
Nodes (7): clientInviteSchema, memberAccessSchema, createInvitation(), inviteClientUser(), inviteLink(), revokeInvitation(), setClientAccess()

### Community 101 - "context.ts"
Cohesion: 0.32
Nodes (7): themeSchema, cookieOpts, setOrganization(), setScope(), getMe, ORG_COOKIE, SCOPE_COOKIE

### Community 102 - "generated-rates.test.ts"
Cohesion: 0.29
Nodes (6): call(), client, draft(), issued(), march, service

### Community 103 - "CommandPalette"
Cohesion: 0.33
Nodes (5): H-1: normalize() duplicado, normalize(), CommandPalette(), normalize(), setTheme()

### Community 104 - "invoice-document.test.ts"
Cohesion: 0.29
Nodes (5): Actor, get(), november, october, save()

## Knowledge Gaps
- **24 isolated node(s):** `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `F6 Anulación con motivo (planificado)` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 659 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `public.businesses` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `react`, `(app)/payments/page.tsx`, `harness.ts`, `public.save_service`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **What connects `WebKit`, `PackageDescription`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PanelHeader` be split into smaller, more focused modules?**
  _Cohesion score 0.09394205443371378 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `app-frame.tsx`, `public.businesses`, `Modelo de datos documentado`, `Bitácora y fases`, `README · Sistema Financiero 2027`, `public.currencies`, `ref_node_path`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06615240766713418 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `harness.ts` to `app-frame.tsx`, `rpc`, `expense-actions.tsx`, `invoice-document.ts`, `restore.mjs`, `schemas.ts`, `overview/page.tsx`, `renderInvoiceHtml`, `formatMoney`, `ref_node_path`, `devDependencies`, `db/portal.test.ts`, `invoices.test.ts`, `db/import.test.ts`, `native.ts`, `unit/import.test.ts`, `rates/route.ts`, `audit.ts`, `income-donut.tsx`, `generated-rates.test.ts`, `invoice-document.test.ts`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `public.businesses` be split into smaller, more focused modules?**
  _Cohesion score 0.09207161125319693 - nodes in this community are weakly interconnected._