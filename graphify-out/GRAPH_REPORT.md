# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 208 files · ~155,551 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .woff2 2)

## Summary
- 1677 nodes · 6312 edges · 61 communities (56 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 89 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9bf6e5cf`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Formularios y campos UI
- fail
- requireAppContext
- Tablas base y permisos SQL
- Shell y navegación
- Clientes y servicios (Fase 2)
- Modelo de datos documentado
- Decisiones y arquitectura
- Pruebas de base de datos
- Bitácora y fases
- Integración continua
- public.businesses
- supabase/proxy.ts
- Configuración TypeScript
- QA y matriz de permisos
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
- README · Sistema Financiero 2027
- Referencia visual
- 20261226000006_invoices.sql
- Lint
- ToastApi
- postcss.config.mjs
- schemas.ts
- types.ts
- formatMoney
- database.ts
- public.currencies
- Panel
- public.save_service
- Badge
- queries.ts
- expenses/page.tsx
- deliverables/page.tsx
- server.ts
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- catalog.ts
- zod
- Badge
- expenses.ts
- IMPLEMENTATION_PLAN.md
- Mapa de arquitectura (estado real del código)
- createClient
- public.memberships
- payments.ts
- sin-acceso/page.tsx
- [slug]/settings/page.tsx
- reconcile/page.tsx
- @electric-sql/pglite
- private.hit_rate_limit

## God Nodes (most connected - your core abstractions)
1. `Button()` - 118 edges
2. `createClient()` - 104 edges
3. `next` - 83 edges
4. `cn()` - 75 edges
5. `Panel()` - 74 edges
6. `PanelHeader()` - 73 edges
7. `public.businesses` - 70 edges
8. `lucide-react` - 67 edges
9. `Input()` - 66 edges
10. `FormError()` - 66 edges

## Surprising Connections (you probably didn't know these)
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `Primer acceso: bootstrap del Owner` --references--> `private.bootstrap_owner()`  [EXTRACTED]
  README.md → supabase/migrations/20261226000003_api.sql
- `H-2: Resumen consulta Supabase directamente` --references--> `getSetupSteps()`  [EXTRACTED]
  docs/development/ARCHITECTURE_MAP.md → src/app/(app)/overview/page.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cierre de fase: bitácora, mapa de arquitectura y grafo** — docs_development_development_log_protocolo_por_fase, docs_development_architecture_map, docs_development_graphify_guide_actualizacion_del_grafo, docs_development_architecture_map_puente_app_base_de_datos [EXTRACTED 1.00]
- **Separación entre período de servicio, emisión y caja (planificado)** — docs_decisions_d_027, docs_financial_rules_bases_de_reconocimiento, docs_financial_rules_fechas_de_negocio, docs_financial_rules_metricas [EXTRACTED 1.00]
- **Acceso mínimo: el Team Member no ve importes ni datos de contacto** — docs_decisions_d_029, docs_decisions_d_037, docs_permissions_team_member, docs_permissions_reglas_de_aislamiento [INFERRED 0.85]
- **Escrituras de dinero seguras: funciones SQL, idempotencia y auditoría** — docs_decisions_d_003, docs_decisions_d_021, docs_decisions_d_022, docs_database_idempotency_keys, docs_database_audit_logs [INFERRED 0.85]
- **Guarda de precios de servicios de punta a punta** — docs_development_phases_phase_02_guarda_de_precio_de_servicios, supabase_migrations_20261226000005_service_price_guard_public_save_service, src_server_actions_services_createservice, src_server_actions_services_updateservice, src_components_services_services_manager [INFERRED 0.85]
- **Flujo de aceptación de invitación** — src_server_invitations_getinvitationpreview, supabase_migrations_20261226000003_api_public_invitation_preview, src_server_actions_invitations_acceptwithnewaccount, supabase_migrations_20261226000003_api_public_accept_invitation, docs_development_phases_phase_01_autenticacion_por_invitacion [INFERRED 0.95]

## Communities (61 total, 5 thin omitted)

### Community 0 - "Formularios y campos UI"
Cohesion: 0.06
Nodes (123): H-4: componentes con más dependencias, @hookform/resolvers, react, react-hook-form, Loading(), metadata, ProfilePage(), NotFound() (+115 more)

### Community 1 - "fail"
Cohesion: 0.18
Nodes (33): toggle(), link(), toggle(), save(), ActionResult, changePassword(), requestPasswordReset(), createBusiness() (+25 more)

### Community 2 - "requireAppContext"
Cohesion: 0.12
Nodes (27): metadata, VendorsPage(), AppLayout(), metadata, ServicesPage(), CurrenciesPage(), metadata, SettingsLayout() (+19 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.12
Nodes (35): Módulo Ajustes, Fase 01 · Foundation, Alta de negocios con idempotencia, Autenticación por invitación, Prueba de mutación de seguridad, audit_logs_entity, audit_logs_org, business_members_user (+27 more)

### Community 4 - "Shell y navegación"
Cohesion: 0.05
Nodes (69): H-1: normalize() duplicado, Módulo Sesión y shell, Shell: barra lateral, selector de negocio, paleta y temas, Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados (+61 more)

### Community 5 - "Clientes y servicios (Fase 2)"
Cohesion: 0.14
Nodes (33): Módulo Clientes, Módulo Servicios, Triggers de la base (auditoría, updated_at, agencias, catálogo), Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, agency_clients_end, audit (+25 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.10
Nodes (36): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+28 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.09
Nodes (12): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+4 more)

### Community 8 - "Pruebas de base de datos"
Cohesion: 0.09
Nodes (41): vitest, findings, patterns, secrets, STATIC_DIR, walk(), newClient(), disburse() (+33 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.25
Nodes (19): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+11 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.09
Nodes (41): audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment, expenses_recurrence_date (+33 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.24
Nodes (9): @supabase/ssr@^0.12.7, @supabase/ssr, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+1 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "QA y matriz de permisos"
Cohesion: 0.21
Nodes (9): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+1 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.18
Nodes (17): F6 Anulación con motivo (planificado), §4.7 Analytics (planificado), §11 Automatizaciones futuras (planificado), §18 Checklist de lanzamiento (planificado), Dirección visual: replicar la referencia, §4.3 Facturación y caso de agencia (planificado), §4.6 Gastos devengados y pagados (planificado), §12 Migración desde Notion (planificado) (+9 more)

### Community 16 - "Dependencias de la app"
Cohesion: 0.10
Nodes (20): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, react@^19.3.1 (+12 more)

### Community 17 - "Design system"
Cohesion: 0.18
Nodes (11): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+3 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "Dependencias de desarrollo"
Cohesion: 0.11
Nodes (22): devDependencies, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~6.0.3 (+14 more)

### Community 20 - "README y producto"
Cohesion: 0.42
Nodes (8): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), Puesta en marcha con el Owner (organización Nuxe y dos negocios)

### Community 21 - "allocation-editor.tsx"
Cohesion: 0.13
Nodes (35): json(), POST(), AllocationDraft, AllocationEditor(), autoSplit(), remaining(), decimalsOf(), draftsToInput() (+27 more)

### Community 22 - "Diagnóstico v1 y migración"
Cohesion: 0.29
Nodes (7): Brechas B1–B13 de la v1 frente al prompt maestro, Datos de origen de Notion (111 facturas, numeración irregular), Diagnóstico del estado actual (Fase 0), Entorno local sin Docker ni Supabase CLI, nuxe-facturas (v1 en producción), Riesgos detectados en Fase 0, Fase 10 Migración (planificado)

### Community 23 - "invoice-document.ts"
Cohesion: 0.05
Nodes (76): puppeteer-core@^26.3.0, puppeteer-core, GET(), maxDuration, GET(), maxDuration, InvoiceFrame(), goTo() (+68 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.18
Nodes (11): scripts, build, check:bundle, db:hashes, dev, format, lint, start (+3 more)

### Community 25 - "README · Sistema Financiero 2027"
Cohesion: 0.13
Nodes (17): Pendientes: revisión 1440/360, integración en staging y aprobación, scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3, Capas de prueba (+9 more)

### Community 26 - "Referencia visual"
Cohesion: 0.25
Nodes (7): Gráfico de dona con desglose de gastos por categoría (referencia de terceros), Gráfico de flujo financiero: ingresos frente a gastos con selector de periodo (referencia de terceros), Barra lateral de iconos y cabecera con búsqueda y exportación (referencia de terceros), Referencia visual de dashboard (diseño de terceros, no es esta aplicación), Tabla de transacciones recientes con filtro y estados (referencia de terceros), Tarjetas KPI con barra segmentada y variación mensual (referencia de terceros), Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.10
Nodes (44): public.businesses, public.create_invitation(), audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice (+36 more)

### Community 28 - "Lint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (63): Puntos centrales del sistema, AllocationInput, amountText, BusinessInput, businessSchema, BusinessSettingsInput, businessSettingsSchema, ClientBillingInput (+55 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (51): RoleKey, AllocationStatus, Business, Client, ClientBilling, ClientBusiness, ClientDetail, ClientLink (+43 more)

### Community 34 - "formatMoney"
Cohesion: 0.11
Nodes (34): money(), InvoicePage(), money(), metadata, Notice(), first(), InvoicesPage(), metadata (+26 more)

### Community 35 - "database.ts"
Cohesion: 0.20
Nodes (9): CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables, TablesInsert (+1 more)

### Community 36 - "public.currencies"
Cohesion: 0.12
Nodes (37): Lógica financiera existente (monedas, tasas, precios), public.currencies, public.exchange_rates, public.set_exchange_rate(), audit, check_totals, guard, guard_void (+29 more)

### Community 37 - "Panel"
Cohesion: 0.20
Nodes (19): metadata, NewInvoicePage(), SearchParams, getSetupSteps(), metadata, OverviewPage(), SetupPanel(), Step (+11 more)

### Community 38 - "public.save_service"
Cohesion: 0.16
Nodes (7): H-5: save_service definido en las migraciones 4 y 5, private.bootstrap_owner(), public.save_service(), public.save_service(), public.set_invoice_sequence(), private.receipt_allowed(), public.save_payment_method()

### Community 39 - "Badge"
Cohesion: 0.17
Nodes (17): lucide-react, ClientPage(), metadata, ClientsPage(), first(), metadata, SearchParams, AgencyLinks() (+9 more)

### Community 40 - "queries.ts"
Cohesion: 0.11
Nodes (21): H-2: Resumen consulta Supabase directamente, next, EditExpensePage(), metadata, metadata, NewExpensePage(), metadata, RecurringPage() (+13 more)

### Community 41 - "expenses/page.tsx"
Cohesion: 0.18
Nodes (15): ExpensesPage(), first(), metadata, SearchParams, STATUS, TYPES, first(), metadata (+7 more)

### Community 42 - "deliverables/page.tsx"
Cohesion: 0.29
Nodes (8): DeliverablesPage(), first(), metadata, SearchParams, ListFilters(), STATUS_OPTIONS, invoiceListParamsSchema, listDeliverables()

### Community 43 - "server.ts"
Cohesion: 0.18
Nodes (15): Uso de Supabase Auth, Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), @supabase/supabase-js@^2.121.0, server-only, @supabase/supabase-js, GET(), assertPublicEnv(), publicEnv (+7 more)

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
Cohesion: 0.15
Nodes (11): CLIENT_STATUS_LABEL, CLIENT_STATUSES, CLIENT_TYPES, ClientStatus, ClientType, SERVICE_CATEGORIES, SERVICE_CATEGORY_LABEL, SERVICE_UNIT_LABEL (+3 more)

### Community 48 - "zod"
Cohesion: 0.18
Nodes (21): Módulo Acceso, zod, CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm() (+13 more)

### Community 49 - "Badge"
Cohesion: 0.18
Nodes (17): BusinessesPage(), metadata, AppError(), ExpensePage(), metadata, COST_TYPE_LABEL, ExpenseStateBadge(), AccessRow (+9 more)

### Community 50 - "expenses.ts"
Cohesion: 0.19
Nodes (20): APIs y servicios, submit(), submit(), disbursementSchema, expenseCategorySchema, expenseSchema, recurringExpenseSchema, vendorSchema (+12 more)

### Community 51 - "IMPLEMENTATION_PLAN.md"
Cohesion: 0.15
Nodes (18): Tablas expense_categories y vendors (planificado), Tabla expense_disbursements (planificado), Tabla expenses (planificado), Tabla public_invoice_links (planificado), Fase 0 Discovery, Fase 1 Foundation, Fase 11 iOS (planificado), Fase 2 Clientes y servicios (+10 more)

### Community 52 - "Mapa de arquitectura (estado real del código)"
Cohesion: 0.14
Nodes (11): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), Mapa de arquitectura (estado real del código), Módulo compartido (ui, forms, errores, tipos, lib), Módulo Negocios, Módulo Resumen, Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto (+3 more)

### Community 53 - "createClient"
Cohesion: 0.25
Nodes (15): GET(), notFound(), TABLES, submit(), createClient(), createInvoiceLink(), deleteInvoiceDraft(), done() (+7 more)

### Community 54 - "public.memberships"
Cohesion: 0.25
Nodes (12): memberships_user, public.memberships, public.role_permissions, private.business_ids(), private.has_org_permission(), private.has_permission(), private.org_ids(), private.org_ids_with() (+4 more)

### Community 55 - "payments.ts"
Cohesion: 0.24
Nodes (14): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, paymentSchema, reasonSchema, allocatePayment(), done() (+6 more)

### Community 56 - "sin-acceso/page.tsx"
Cohesion: 0.21
Nodes (10): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+2 more)

### Community 57 - "[slug]/settings/page.tsx"
Cohesion: 0.31
Nodes (10): BusinessSettingsPage(), metadata, formatNumber(), NumberingPanel(), TaxRatesPanel(), ExpenseCategoriesPanel(), PaymentMethodsPanel(), getBillingSettings() (+2 more)

### Community 58 - "reconcile/page.tsx"
Cohesion: 0.36
Nodes (7): balances(), first(), metadata, ReconcilePage(), SearchParams, paymentListParamsSchema, listPayments()

## Knowledge Gaps
- **22 isolated node(s):** `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Donut de desglose de gastos (planificado)`, `Gráfico de flujo financiero (planificado)`, `Sidebar de iconos` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 369 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `Clientes y servicios (Fase 2)` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Pruebas de base de datos`, `Bitácora y fases`, `public.save_service`, `Badge`, `catalog.ts`?**
  _High betweenness centrality (0.150) - this node is a cross-community bridge._
- **What connects `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Donut de desglose de gastos (planificado)` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Formularios y campos UI` be split into smaller, more focused modules?**
  _Cohesion score 0.0625756150020164 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `Shell y navegación`, `Clientes y servicios (Fase 2)`, `Modelo de datos documentado`, `Pruebas de base de datos`, `Bitácora y fases`, `README · Sistema Financiero 2027`, `20261226000006_invoices.sql`, `public.currencies`, `zod`, `Mapa de arquitectura (estado real del código)`, `public.memberships`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `requireAppContext` be split into smaller, more focused modules?**
  _Cohesion score 0.12091038406827881 - nodes in this community are weakly interconnected._
- **Why does `next` connect `queries.ts` to `Formularios y campos UI`, `fail`, `requireAppContext`, `Shell y navegación`, `supabase/proxy.ts`, `Dependencias de la app`, `Dependencias de desarrollo`, `allocation-editor.tsx`, `invoice-document.ts`, `formatMoney`, `Panel`, `Badge`, `expenses/page.tsx`, `deliverables/page.tsx`, `server.ts`, `next.config.ts`, `zod`, `Badge`, `expenses.ts`, `createClient`, `payments.ts`, `sin-acceso/page.tsx`, `[slug]/settings/page.tsx`, `reconcile/page.tsx`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.11522198731501057 - nodes in this community are weakly interconnected._