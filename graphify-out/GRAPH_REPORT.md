# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 278 files · ~198,141 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .woff2 1)

## Summary
- 2119 nodes · 7890 edges · 81 communities (75 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 92 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7d0cdf0c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- (app)/payments/page.tsx
- ok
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
- README · Sistema Financiero 2027
- Prompt maestro
- Dependencias de la app
- Design system
- Reglas financieras
- Dependencias de desarrollo
- Button
- allocation-editor.tsx
- Diagnóstico v1 y migración
- invoice-document.ts
- Scripts de npm
- PROGRESS.md
- Referencia visual
- 20261226000006_invoices.sql
- restore.mjs
- services-manager.tsx
- postcss.config.mjs
- schemas.ts
- types.ts
- queries.ts
- database.ts
- public.currencies
- Fase 08 · Portal
- client-access.tsx
- overview/page.tsx
- createClient
- renderInvoiceHtml
- lucide-react
- period.ts
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- zodFieldErrors
- invitacion/[token]/page.tsx
- cn
- expenses.ts
- Panel
- trend-chart.tsx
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
- InvoiceEditor
- receipts/route.ts
- benchmark-db.mjs
- fail
- audit.ts
- public.save_service
- db/portal.test.ts
- invoices.test.ts
- tabs.tsx
- Despliegue, copias y recuperación
- skeleton.tsx
- services.ts
- check-bundle.mjs
- invoice-document.test.ts
- ToastApi

## God Nodes (most connected - your core abstractions)
1. `Button()` - 136 edges
2. `createClient()` - 115 edges
3. `next` - 103 edges
4. `Panel()` - 93 edges
5. `PanelHeader()` - 92 edges
6. `cn()` - 86 edges
7. `lucide-react` - 82 edges
8. `public.businesses` - 82 edges
9. `Input()` - 73 edges
10. `formatMoney()` - 73 edges

## Surprising Connections (you probably didn't know these)
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `Componentes y módulos afectados` --references--> `getSetupSteps()`  [INFERRED]
  docs/development/phases/PHASE_07.md → src/server/queries.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cierre de fase: bitácora, mapa de arquitectura y grafo** — docs_development_development_log_protocolo_por_fase, docs_development_architecture_map, docs_development_graphify_guide_actualizacion_del_grafo, docs_development_architecture_map_puente_app_base_de_datos [EXTRACTED 1.00]
- **Separación entre período de servicio, emisión y caja (planificado)** — docs_decisions_d_027, docs_financial_rules_bases_de_reconocimiento, docs_financial_rules_fechas_de_negocio, docs_financial_rules_metricas [EXTRACTED 1.00]
- **Acceso mínimo: el Team Member no ve importes ni datos de contacto** — docs_decisions_d_029, docs_decisions_d_037, docs_permissions_team_member, docs_permissions_reglas_de_aislamiento [INFERRED 0.85]
- **Escrituras de dinero seguras: funciones SQL, idempotencia y auditoría** — docs_decisions_d_003, docs_decisions_d_021, docs_decisions_d_022, docs_database_idempotency_keys, docs_database_audit_logs [INFERRED 0.85]
- **Guarda de precios de servicios de punta a punta** — docs_development_phases_phase_02_guarda_de_precio_de_servicios, supabase_migrations_20261226000005_service_price_guard_public_save_service, src_server_actions_services_createservice, src_server_actions_services_updateservice, src_components_services_services_manager [INFERRED 0.85]
- **Flujo de aceptación de invitación** — src_server_invitations_getinvitationpreview, supabase_migrations_20261226000003_api_public_invitation_preview, src_server_actions_invitations_acceptwithnewaccount, supabase_migrations_20261226000003_api_public_accept_invitation, docs_development_phases_phase_01_autenticacion_por_invitacion [INFERRED 0.95]

## Communities (81 total, 6 thin omitted)

### Community 0 - "(app)/payments/page.tsx"
Cohesion: 0.08
Nodes (36): metadata, PaymentPage(), money(), SearchParams, metadata, NewPaymentPage(), SearchParams, first() (+28 more)

### Community 1 - "ok"
Cohesion: 0.13
Nodes (22): toggle(), link(), save(), clientBillingSchema, clientInviteSchema, memberAccessSchema, createClientRecord(), createEndClient() (+14 more)

### Community 2 - "app/layout.tsx"
Cohesion: 0.22
Nodes (6): geistMono, geistSans, metadata, RootLayout(), viewport, PwaRegister()

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.06
Nodes (77): Mapa de arquitectura (estado real del código), Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Triggers de la base (auditoría, updated_at, agencias, catálogo) (+69 more)

### Community 4 - "app-frame.tsx"
Cohesion: 0.06
Nodes (67): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación (+59 more)

### Community 5 - "Clientes y servicios (Fase 2)"
Cohesion: 0.10
Nodes (47): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses, public.save_business(), agency_clients_end (+39 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.10
Nodes (35): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+27 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.08
Nodes (14): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+6 more)

### Community 8 - "rpc"
Cohesion: 0.11
Nodes (24): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+16 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.15
Nodes (26): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+18 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.06
Nodes (59): getFxReport(), public.currencies, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list (+51 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.22
Nodes (9): @supabase/ssr, sessionCookieOptions, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+1 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.12
Nodes (21): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+13 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.13
Nodes (29): Fase 0 Discovery, Fase 1 Foundation, Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado), Fase 6 Monedas (planificado) (+21 more)

### Community 16 - "Dependencias de la app"
Cohesion: 0.08
Nodes (24): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, puppeteer-core@^26.3.0 (+16 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.13
Nodes (16): Tablas expense_categories y vendors (planificado), Tabla expense_disbursements (planificado), Tabla expenses (planificado), Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado) (+8 more)

### Community 19 - "Dependencias de desarrollo"
Cohesion: 0.10
Nodes (26): devDependencies, eslint@^10.17.0, eslint-config-next@^16.5.3, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4 (+18 more)

### Community 20 - "Button"
Cohesion: 0.14
Nodes (47): NotFound(), PrintButton(), LoginForm(), NewPasswordForm(), RecoverForm(), NumberingDialog(), TaxRateDialog(), CategoryDialog() (+39 more)

### Community 21 - "allocation-editor.tsx"
Cohesion: 0.11
Nodes (43): ExpenseActions(), Open, PayDialog(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField() (+35 more)

### Community 22 - "Diagnóstico v1 y migración"
Cohesion: 0.26
Nodes (7): Brechas B1–B13 de la v1 frente al prompt maestro, Datos de origen de Notion (111 facturas, numeración irregular), Diagnóstico del estado actual (Fase 0), Entorno local sin Docker ni Supabase CLI, nuxe-facturas (v1 en producción), Riesgos detectados en Fase 0, Fase 10 Migración (planificado)

### Community 23 - "invoice-document.ts"
Cohesion: 0.12
Nodes (20): puppeteer-core, DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument, PAGE_HEIGHT (+12 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "PROGRESS.md"
Cohesion: 0.36
Nodes (6): scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3

### Community 26 - "Referencia visual"
Cohesion: 0.25
Nodes (7): Gráfico de dona con desglose de gastos por categoría (referencia de terceros), Gráfico de flujo financiero: ingresos frente a gastos con selector de periodo (referencia de terceros), Barra lateral de iconos y cabecera con búsqueda y exportación (referencia de terceros), Referencia visual de dashboard (diseño de terceros, no es esta aplicación), Tabla de transacciones recientes con filtro y estados (referencia de terceros), Tarjetas KPI con barra segmentada y variación mensual (referencia de terceros), Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.10
Nodes (33): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+25 more)

### Community 28 - "restore.mjs"
Cohesion: 0.11
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "services-manager.tsx"
Cohesion: 0.13
Nodes (22): BusinessOption, ClientFormDialog(), empty(), fromClient(), Props, useSimilarClients(), CLIENT_STATUS_LABEL, CLIENT_STATUSES (+14 more)

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (56): amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, ClientBillingInput, ClientInput, ClientInviteInput, clientListParamsSchema (+48 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (73): H-2: Resumen consulta Supabase directamente, Módulo compartido (ui, forms, errores, tipos, lib), EditExpensePage(), metadata, metadata, RecurringPage(), RecurringManager(), AnalyticsSection (+65 more)

### Community 34 - "queries.ts"
Cohesion: 0.06
Nodes (48): next, DeliverablesPage(), first(), metadata, SearchParams, metadata, VendorsPage(), EditInvoicePage() (+40 more)

### Community 35 - "database.ts"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 36 - "public.currencies"
Cohesion: 0.11
Nodes (38): getPayment(), audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique (+30 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.15
Nodes (13): APIs y servicios, Archivos creados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal, Funcionalidades implementadas (+5 more)

### Community 38 - "client-access.tsx"
Cohesion: 0.13
Nodes (16): H-4: componentes con más dependencias, InviteClientDialog(), decimalsOf(), ExpenseForm(), CreatedInvite, InviteLink(), AccessRow, InvitationRow() (+8 more)

### Community 39 - "overview/page.tsx"
Cohesion: 0.09
Nodes (51): CurrencyReportPage(), KINDS, metadata, DetailPage(), metadata, Cells, csv(), denied() (+43 more)

### Community 40 - "createClient"
Cohesion: 0.20
Nodes (18): zod, GET(), notFound(), TABLES, submit(), assertPublicEnv(), publicEnv, createClient() (+10 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.15
Nodes (23): Archivos modificados, formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal() (+15 more)

### Community 42 - "lucide-react"
Cohesion: 0.11
Nodes (34): lucide-react, BusinessesPage(), metadata, ClientPage(), metadata, ClientsPage(), first(), metadata (+26 more)

### Community 43 - "period.ts"
Cohesion: 0.20
Nodes (18): addDays(), addMonths(), calendar(), daysBetween(), isDate(), iso(), lastDay(), MONTHS (+10 more)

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
Cohesion: 0.17
Nodes (17): Uso de Supabase Auth, GET(), loginSchema, newPasswordSchema, organizationSchema, profileSchema, recoverSchema, safeNext() (+9 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.13
Nodes (32): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), server-only, GET(), maxDuration, CLOSED, InvitationPage(), metadata, GET() (+24 more)

### Community 49 - "cn"
Cohesion: 0.11
Nodes (38): @hookform/resolvers, react, react-hook-form, AccentPicker(), ACCENTS, formatNumber(), NumberingPanel(), BusinessSettingsForm() (+30 more)

### Community 50 - "expenses.ts"
Cohesion: 0.34
Nodes (16): APIs y servicios, submit(), submit(), confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement(), recordExpense() (+8 more)

### Community 51 - "Panel"
Cohesion: 0.14
Nodes (22): BusinessSettingsPage(), metadata, metadata, NewExpensePage(), Dashboard(), OverviewPage(), Recent(), SetupPanel() (+14 more)

### Community 52 - "trend-chart.tsx"
Cohesion: 0.23
Nodes (10): PAD, TrendChart(), money(), path(), x(), y(), monthLabel(), MONTHS (+2 more)

### Community 53 - "harness.ts"
Cohesion: 0.37
Nodes (11): vitest, addMember(), ANON, as(), createTestDb(), createUser(), seedOrganization(), select() (+3 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+7 more)

### Community 55 - "Input"
Cohesion: 0.17
Nodes (14): metadata, ProfilePage(), metadata, PortalAccountPage(), AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), useSubmit() (+6 more)

### Community 56 - "auth.ts"
Cohesion: 0.18
Nodes (12): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+4 more)

### Community 57 - "formatMoney"
Cohesion: 0.07
Nodes (46): money(), money(), money(), money(), first(), InvoicesPage(), metadata, SearchParams (+38 more)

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

### Community 63 - "InvoiceEditor"
Cohesion: 0.16
Nodes (11): buildPreview(), clientDefaults(), emptyLine(), InvoiceEditor(), money(), pickClient(), setPeriod(), monthRange() (+3 more)

### Community 64 - "receipts/route.ts"
Cohesion: 0.24
Nodes (10): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+2 more)

### Community 65 - "benchmark-db.mjs"
Cohesion: 0.20
Nodes (9): @electric-sql/pglite@^0.6.4, @electric-sql/pglite, ALL, as(), bus, cases, INVOICES, one() (+1 more)

### Community 66 - "fail"
Cohesion: 0.20
Nodes (15): Puntos centrales del sistema, ActionResult, businessSettingsSchema, passwordSchema, createBusiness(), updateBusiness(), previewRateImpact(), setExchangeRate() (+7 more)

### Community 67 - "audit.ts"
Cohesion: 0.24
Nodes (8): AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL, VALUE_LABEL, contentSecurityPolicy()

### Community 68 - "public.save_service"
Cohesion: 0.11
Nodes (10): H-5: save_service definido en las migraciones 4 y 5, public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.list_deliverables(), public.preview_rate_impact(), public.get_report_rows() (+2 more)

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
Nodes (7): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, Despliegue, copias y recuperación

### Community 73 - "skeleton.tsx"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), Skeleton()

### Community 74 - "services.ts"
Cohesion: 0.32
Nodes (7): toggle(), serviceSchema, createService(), payload(), setServiceActive(), updateService(), uuid

### Community 75 - "check-bundle.mjs"
Cohesion: 0.29
Nodes (5): findings, patterns, secrets, STATIC_DIR, walk()

### Community 76 - "invoice-document.test.ts"
Cohesion: 0.33
Nodes (4): get(), november, october, save()

## Knowledge Gaps
- **22 isolated node(s):** `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `Donut de desglose de gastos (planificado)` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 524 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `Clientes y servicios (Fase 2)` to `(app)/payments/page.tsx`, `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `services-manager.tsx`, `harness.ts`, `public.save_service`?**
  _High betweenness centrality (0.143) - this node is a cross-community bridge._
- **What connects `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `(app)/payments/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.080338266384778 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `app-frame.tsx`, `Clientes y servicios (Fase 2)`, `Modelo de datos documentado`, `Bitácora y fases`, `public.businesses`, `check-bundle.mjs`, `SUPABASE_SECRET_KEY solo en el servidor`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Should `ok` be split into smaller, more focused modules?**
  _Cohesion score 0.13405797101449277 - nodes in this community are weakly interconnected._
- **Why does `next` connect `queries.ts` to `(app)/payments/page.tsx`, `ok`, `app/layout.tsx`, `app-frame.tsx`, `supabase/proxy.ts`, `Dependencias de la app`, `Dependencias de desarrollo`, `Button`, `allocation-editor.tsx`, `services-manager.tsx`, `types.ts`, `client-access.tsx`, `overview/page.tsx`, `createClient`, `lucide-react`, `next.config.ts`, `zodFieldErrors`, `invitacion/[token]/page.tsx`, `cn`, `expenses.ts`, `Panel`, `Input`, `auth.ts`, `formatMoney`, `payments.ts`, `fail`, `tabs.tsx`, `services.ts`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.06019377447948877 - nodes in this community are weakly interconnected._