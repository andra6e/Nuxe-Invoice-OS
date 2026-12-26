# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 235 files · ~179,668 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .woff2 1)

## Summary
- 1910 nodes · 7148 edges · 78 communities (70 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 91 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `089cfd1c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Input
- fail
- session.ts
- Tablas base y permisos SQL
- app-frame.tsx
- Clientes y servicios (Fase 2)
- Modelo de datos documentado
- Decisiones y arquitectura
- Pruebas de base de datos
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
- README y producto
- allocation-editor.tsx
- Diagnóstico v1 y migración
- invoice-document.ts
- Scripts de npm
- PROGRESS.md
- Referencia visual
- 20261226000006_invoices.sql
- Lint
- ToastApi
- postcss.config.mjs
- schemas.ts
- types.ts
- requireAppContext
- database.ts
- public.currencies
- cn
- public.save_service
- Panel
- [slug]/settings/page.tsx
- public.exchange_rates
- queries.ts
- server.ts
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- catalog.ts
- zod
- Button
- expenses.ts
- client-form-dialog.tsx
- report-params.ts
- user-menu.tsx
- Fase 07 · Analytics
- payments.ts
- sin-acceso/page.tsx
- invoices/[id]/page.tsx
- Fase 03 · Facturación
- Fase 06 · Monedas
- paginateDocument
- recurring/page.tsx
- renderInvoiceHtml
- pagination.test.ts
- check-bundle.mjs
- invoice.test.ts
- server.ts
- [id]/document/route.ts
- public.get_fx_report
- CommandPalette
- settings/layout.tsx
- tabs.tsx
- invoices/[id]/edit/page.tsx
- skeleton.tsx
- monthRange
- Command

## God Nodes (most connected - your core abstractions)
1. `Button()` - 130 edges
2. `createClient()` - 107 edges
3. `next` - 94 edges
4. `Panel()` - 83 edges
5. `PanelHeader()` - 82 edges
6. `cn()` - 82 edges
7. `public.businesses` - 76 edges
8. `lucide-react` - 75 edges
9. `Input()` - 70 edges
10. `FormError()` - 66 edges

## Surprising Connections (you probably didn't know these)
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `Componentes y módulos afectados` --references--> `getSetupSteps()`  [INFERRED]
  docs/development/phases/PHASE_07.md → src/server/queries.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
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

## Communities (78 total, 8 thin omitted)

### Community 0 - "Input"
Cohesion: 0.12
Nodes (40): H-4: componentes con más dependencias, @hookform/resolvers, lucide-react, next, react, react-hook-form, metadata, ProfilePage() (+32 more)

### Community 1 - "fail"
Cohesion: 0.12
Nodes (41): submit(), toggle(), link(), toggle(), save(), clientBillingSchema, serviceSchema, updateBusiness() (+33 more)

### Community 2 - "session.ts"
Cohesion: 0.12
Nodes (18): metadata, NoAccessPage(), geistMono, geistSans, metadata, viewport, themeSchema, cookieOpts (+10 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.08
Nodes (60): Mapa de arquitectura (estado real del código), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Puntos centrales del sistema, Triggers de la base (auditoría, updated_at, agencias, catálogo) (+52 more)

### Community 4 - "app-frame.tsx"
Cohesion: 0.18
Nodes (21): Shell: barra lateral, selector de negocio, paleta y temas, radix-ui, AppLayout(), AuthLayout(), AppFrame(), AppFrameProps, MobileNav(), isActive() (+13 more)

### Community 5 - "Clientes y servicios (Fase 2)"
Cohesion: 0.14
Nodes (34): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, getClientBilling(), agency_clients_end, audit (+26 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.10
Nodes (35): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+27 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.07
Nodes (16): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Tabla expense_disbursements (planificado) (+8 more)

### Community 8 - "Pruebas de base de datos"
Cohesion: 0.09
Nodes (47): vitest, analytics(), client, expense(), invoice(), pay(), rows(), newClient() (+39 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.12
Nodes (26): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql (+18 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.07
Nodes (51): public.currencies, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment (+43 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.24
Nodes (9): @supabase/ssr@^0.12.7, @supabase/ssr, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+1 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.15
Nodes (16): proxy.ts renueva la sesión (no es la seguridad real), Pendientes: revisión 1440/360, integración en staging y aprobación, Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso (+8 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.12
Nodes (31): Tablas expense_categories y vendors (planificado), Tabla expenses (planificado), Fase 0 Discovery, Fase 1 Foundation, Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado) (+23 more)

### Community 16 - "Dependencias de la app"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, next@^16.5.3, radix-ui@^1.10.0, react@^19.3.1 (+12 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "Dependencias de desarrollo"
Cohesion: 0.10
Nodes (24): devDependencies, @electric-sql/pglite@^0.6.4, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0 (+16 more)

### Community 20 - "README y producto"
Cohesion: 0.20
Nodes (12): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), Puesta en marcha con el Owner (organización Nuxe y dos negocios) (+4 more)

### Community 21 - "allocation-editor.tsx"
Cohesion: 0.08
Nodes (44): json(), POST(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField(), rateInput() (+36 more)

### Community 22 - "Diagnóstico v1 y migración"
Cohesion: 0.26
Nodes (7): Brechas B1–B13 de la v1 frente al prompt maestro, Datos de origen de Notion (111 facturas, numeración irregular), Diagnóstico del estado actual (Fase 0), Entorno local sin Docker ni Supabase CLI, nuxe-facturas (v1 en producción), Riesgos detectados en Fase 0, Fase 10 Migración (planificado)

### Community 23 - "invoice-document.ts"
Cohesion: 0.20
Nodes (16): DOCUMENT_FONT_PATH, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument, PAGE_HEIGHT, PAGE_WIDTH, PREVIEW_GAP (+8 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.18
Nodes (11): scripts, build, check:bundle, db:hashes, dev, format, lint, start (+3 more)

### Community 25 - "PROGRESS.md"
Cohesion: 0.36
Nodes (6): scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3

### Community 26 - "Referencia visual"
Cohesion: 0.25
Nodes (7): Gráfico de dona con desglose de gastos por categoría (referencia de terceros), Gráfico de flujo financiero: ingresos frente a gastos con selector de periodo (referencia de terceros), Barra lateral de iconos y cabecera con búsqueda y exportación (referencia de terceros), Referencia visual de dashboard (diseño de terceros, no es esta aplicación), Tabla de transacciones recientes con filtro y estados (referencia de terceros), Tarjetas KPI con barra segmentada y variación mensual (referencia de terceros), Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.08
Nodes (43): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+35 more)

### Community 28 - "Lint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (57): amountText, BusinessInput, BusinessSettingsInput, ClientBillingInput, ClientInput, clientListParamsSchema, clientSchema, ClientUpdateInput (+49 more)

### Community 33 - "types.ts"
Cohesion: 0.05
Nodes (36): Módulo compartido (ui, forms, errores, tipos, lib), RoleKey, AllocationStatus, BasisMetrics, Client, ClientBusiness, ClientLink, Deliverable (+28 more)

### Community 34 - "requireAppContext"
Cohesion: 0.07
Nodes (47): DeliverablesPage(), first(), metadata, SearchParams, metadata, NewExpensePage(), metadata, VendorsPage() (+39 more)

### Community 35 - "database.ts"
Cohesion: 0.20
Nodes (9): CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables, TablesInsert (+1 more)

### Community 36 - "public.currencies"
Cohesion: 0.16
Nodes (29): audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique, payments_client (+21 more)

### Community 37 - "cn"
Cohesion: 0.22
Nodes (13): metadata, ServicesPage(), color(), ExpenseDonut(), FILL, Slice, KpiCard(), ServicesManager() (+5 more)

### Community 38 - "public.save_service"
Cohesion: 0.22
Nodes (7): H-5: save_service definido en las migraciones 4 y 5, public.save_service(), public.save_service(), private.receipt_allowed(), public.save_payment_method(), public.get_payment(), public.list_deliverables()

### Community 39 - "Panel"
Cohesion: 0.07
Nodes (79): CurrencyReportPage(), money(), KINDS, metadata, DetailPage(), metadata, AnalyticsPage(), money() (+71 more)

### Community 40 - "[slug]/settings/page.tsx"
Cohesion: 0.31
Nodes (10): BusinessSettingsPage(), metadata, formatNumber(), NumberingPanel(), TaxRatesPanel(), ExpenseCategoriesPanel(), PaymentMethodsPanel(), getBillingSettings() (+2 more)

### Community 41 - "public.exchange_rates"
Cohesion: 0.09
Nodes (16): Lógica financiera existente (monedas, tasas, precios), exchange_rates_lookup, public.exchange_rates, public.set_exchange_rate(), private.apply_allocations(), private.receipt_path_input(), exchange_rates_one_override, expense_disbursements_rate (+8 more)

### Community 42 - "queries.ts"
Cohesion: 0.06
Nodes (34): H-2: Resumen consulta Supabase directamente, AnalyticsSection, ClientListQuery, ExpenseListQuery, getMembers(), InvoiceListQuery, listDeliverables(), listExpenses() (+26 more)

### Community 43 - "server.ts"
Cohesion: 0.24
Nodes (12): Uso de Supabase Auth, @supabase/supabase-js, GET(), loginSchema, newPasswordSchema, recoverSchema, safeNext(), changePassword() (+4 more)

### Community 44 - "Fase 04 · Pagos"
Cohesion: 0.14
Nodes (14): Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 04 · Pagos, Funcionalidades implementadas (+6 more)

### Community 45 - "next.config.ts"
Cohesion: 0.40
Nodes (3): chromium, secretUrlHeaders, securityHeaders

### Community 46 - "Fase 05 · Gastos"
Cohesion: 0.13
Nodes (15): Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 05 · Gastos, Funcionalidades implementadas (+7 more)

### Community 47 - "catalog.ts"
Cohesion: 0.14
Nodes (13): CLIENT_STATUS_LABEL, CLIENT_STATUSES, CLIENT_TYPE_LABEL, CLIENT_TYPES, ClientStatus, ClientType, COUNTRY_CODES, SERVICE_CATEGORIES (+5 more)

### Community 48 - "zod"
Cohesion: 0.18
Nodes (21): zod, CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), SwitchAccountButton() (+13 more)

### Community 49 - "Button"
Cohesion: 0.10
Nodes (67): NumberingDialog(), TaxRateDialog(), CategoryDialog(), MethodDialog(), NewBusinessDialog(), LinkEndClientDialog(), BillingDialog(), BillingForm() (+59 more)

### Community 50 - "expenses.ts"
Cohesion: 0.25
Nodes (19): APIs y servicios, GET(), notFound(), TABLES, submit(), submit(), createClient(), confirmExpense() (+11 more)

### Community 51 - "client-form-dialog.tsx"
Cohesion: 0.16
Nodes (21): ClientPage(), metadata, ClientsPage(), first(), metadata, SearchParams, AgencyLinks(), ClientBillingPanel() (+13 more)

### Community 52 - "report-params.ts"
Cohesion: 0.07
Nodes (51): Cells, csv(), denied(), GET(), summary(), CurrenciesPage(), metadata, BASIS_OPTIONS (+43 more)

### Community 53 - "user-menu.tsx"
Cohesion: 0.33
Nodes (15): ScopeOption, ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem(), DropdownLabel() (+7 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.12
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+7 more)

### Community 55 - "payments.ts"
Cohesion: 0.25
Nodes (14): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, reasonSchema, allocatePayment(), done(), loadOpenInvoices() (+6 more)

### Community 56 - "sin-acceso/page.tsx"
Cohesion: 0.26
Nodes (8): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), AuthCard()

### Community 57 - "invoices/[id]/page.tsx"
Cohesion: 0.15
Nodes (16): InvoicePage(), money(), metadata, Notice(), clientDefaults(), emptyLine(), InvoiceEditor(), money() (+8 more)

### Community 58 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.13
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 60 - "paginateDocument"
Cohesion: 0.40
Nodes (15): paginateDocument(), bodyHeight(), continuedGroup(), fits(), heightOf(), isFresh(), newPage(), openTable() (+7 more)

### Community 61 - "recurring/page.tsx"
Cohesion: 0.24
Nodes (10): EditExpensePage(), metadata, metadata, RecurringPage(), getExpense(), getExpenseOptions(), getPayment(), hidden() (+2 more)

### Community 62 - "renderInvoiceHtml"
Cohesion: 0.35
Nodes (11): esc(), groupByEndClient(), renderInvoiceHtml(), amount(), isPositive(), party(), row(), section() (+3 more)

### Community 63 - "pagination.test.ts"
Cohesion: 0.17
Nodes (9): puppeteer-core@^26.3.0, puppeteer-core, DocumentItem, LOCAL_BROWSERS, item(), Layout, layout(), payment (+1 more)

### Community 64 - "check-bundle.mjs"
Cohesion: 0.22
Nodes (5): findings, patterns, secrets, STATIC_DIR, walk()

### Community 65 - "invoice.test.ts"
Cohesion: 0.21
Nodes (13): buildPreview(), formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal() (+5 more)

### Community 66 - "server.ts"
Cohesion: 0.19
Nodes (12): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), server-only, ActionResult, assertPublicEnv(), publicEnv, businessSchema, businessSettingsSchema, memberAccessSchema (+4 more)

### Community 67 - "[id]/document/route.ts"
Cohesion: 0.26
Nodes (10): GET(), maxDuration, GET(), maxDuration, documentPayment(), documentResponse(), invoiceFile(), openPublicInvoice (+2 more)

### Community 68 - "public.get_fx_report"
Cohesion: 0.15
Nodes (4): getFxReport(), public.get_fx_report(), public.preview_rate_impact(), public.get_report_rows()

### Community 69 - "CommandPalette"
Cohesion: 0.33
Nodes (5): H-1: normalize() duplicado, normalize(), CommandPalette(), normalize(), setTheme()

### Community 70 - "settings/layout.tsx"
Cohesion: 0.47
Nodes (4): motion@^15.0.3, motion, SettingsLayout(), SettingsTabs()

### Community 71 - "tabs.tsx"
Cohesion: 0.47
Nodes (4): AnalyticsLayout(), AnalyticsTabs(), KEEP, TABS

### Community 72 - "invoices/[id]/edit/page.tsx"
Cohesion: 0.60
Nodes (4): EditInvoicePage(), metadata, getInvoice(), getInvoiceOptions()

## Knowledge Gaps
- **22 isolated node(s):** `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `Donut de desglose de gastos (planificado)` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 438 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `Clientes y servicios (Fase 2)` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Pruebas de base de datos`, `Bitácora y fases`, `requireAppContext`, `public.save_service`, `catalog.ts`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **What connects `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Input` be split into smaller, more focused modules?**
  _Cohesion score 0.1185515873015873 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `app-frame.tsx`, `Clientes y servicios (Fase 2)`, `Modelo de datos documentado`, `Bitácora y fases`, `public.businesses`, `README · Sistema Financiero 2027`, `README y producto`, `public.exchange_rates`, `check-bundle.mjs`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `fail` be split into smaller, more focused modules?**
  _Cohesion score 0.12473572938689217 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Input` to `fail`, `session.ts`, `app-frame.tsx`, `supabase/proxy.ts`, `Dependencias de la app`, `Dependencias de desarrollo`, `schemas.ts`, `requireAppContext`, `cn`, `Panel`, `[slug]/settings/page.tsx`, `server.ts`, `next.config.ts`, `zod`, `Button`, `expenses.ts`, `client-form-dialog.tsx`, `report-params.ts`, `user-menu.tsx`, `payments.ts`, `sin-acceso/page.tsx`, `invoices/[id]/page.tsx`, `recurring/page.tsx`, `server.ts`, `[id]/document/route.ts`, `settings/layout.tsx`, `tabs.tsx`, `invoices/[id]/edit/page.tsx`, `(app)/settings/page.tsx`, `app/page.tsx`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `session.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11594202898550725 - nodes in this community are weakly interconnected._