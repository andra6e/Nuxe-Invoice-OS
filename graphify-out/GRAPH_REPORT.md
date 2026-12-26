# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 253 files · ~188,972 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .woff2 1)

## Summary
- 2016 nodes · 7601 edges · 60 communities (58 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 92 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bc97d596`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- next
- fail
- app/layout.tsx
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
- 20261226000012_portal.sql
- postcss.config.mjs
- schemas.ts
- types.ts
- queries.ts
- database.ts
- public.currencies
- Fase 08 · Portal
- Tabla expenses (planificado)
- overview/page.tsx
- zod
- public.exchange_rates
- Badge
- server/portal.ts
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- zod
- Button
- expenses.ts
- Panel
- trend-chart.tsx
- Fase 07 · Analytics
- auth.ts
- formatMoney
- Fase 06 · Monedas
- errors.ts
- public.get_fx_report
- tabs.tsx
- skeleton.tsx

## God Nodes (most connected - your core abstractions)
1. `Button()` - 136 edges
2. `createClient()` - 114 edges
3. `next` - 101 edges
4. `Panel()` - 91 edges
5. `PanelHeader()` - 90 edges
6. `cn()` - 86 edges
7. `lucide-react` - 81 edges
8. `public.businesses` - 81 edges
9. `Input()` - 73 edges
10. `formatMoney()` - 71 edges

## Surprising Connections (you probably didn't know these)
- `Componentes y módulos afectados` --references--> `getSetupSteps()`  [INFERRED]
  docs/development/phases/PHASE_07.md → src/server/queries.ts
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cierre de fase: bitácora, mapa de arquitectura y grafo** — docs_development_development_log_protocolo_por_fase, docs_development_architecture_map, docs_development_graphify_guide_actualizacion_del_grafo, docs_development_architecture_map_puente_app_base_de_datos [EXTRACTED 1.00]
- **Separación entre período de servicio, emisión y caja (planificado)** — docs_decisions_d_027, docs_financial_rules_bases_de_reconocimiento, docs_financial_rules_fechas_de_negocio, docs_financial_rules_metricas [EXTRACTED 1.00]
- **Acceso mínimo: el Team Member no ve importes ni datos de contacto** — docs_decisions_d_029, docs_decisions_d_037, docs_permissions_team_member, docs_permissions_reglas_de_aislamiento [INFERRED 0.85]
- **Escrituras de dinero seguras: funciones SQL, idempotencia y auditoría** — docs_decisions_d_003, docs_decisions_d_021, docs_decisions_d_022, docs_database_idempotency_keys, docs_database_audit_logs [INFERRED 0.85]
- **Guarda de precios de servicios de punta a punta** — docs_development_phases_phase_02_guarda_de_precio_de_servicios, supabase_migrations_20261226000005_service_price_guard_public_save_service, src_server_actions_services_createservice, src_server_actions_services_updateservice, src_components_services_services_manager [INFERRED 0.85]
- **Flujo de aceptación de invitación** — src_server_invitations_getinvitationpreview, supabase_migrations_20261226000003_api_public_invitation_preview, src_server_actions_invitations_acceptwithnewaccount, supabase_migrations_20261226000003_api_public_accept_invitation, docs_development_phases_phase_01_autenticacion_por_invitacion [INFERRED 0.95]

## Communities (60 total, 2 thin omitted)

### Community 0 - "next"
Cohesion: 0.10
Nodes (25): lucide-react, next, DeliverablesPage(), first(), metadata, SearchParams, metadata, first() (+17 more)

### Community 1 - "fail"
Cohesion: 0.13
Nodes (55): APIs y servicios, submit(), toggle(), link(), toggle(), save(), invoiceDraftSchema, taxRateSchema (+47 more)

### Community 2 - "app/layout.tsx"
Cohesion: 0.29
Nodes (4): geistMono, geistSans, metadata, viewport

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.08
Nodes (61): Mapa de arquitectura (estado real del código), H-2: Resumen consulta Supabase directamente, Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Sesión y shell, Puntos centrales del sistema (+53 more)

### Community 4 - "app-frame.tsx"
Cohesion: 0.06
Nodes (65): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación (+57 more)

### Community 5 - "Clientes y servicios (Fase 2)"
Cohesion: 0.09
Nodes (47): H-5: save_service definido en las migraciones 4 y 5, Módulo Clientes, Módulo Servicios, Triggers de la base (auditoría, updated_at, agencias, catálogo), Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, public.businesses (+39 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.10
Nodes (35): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+27 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.08
Nodes (14): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+6 more)

### Community 8 - "Pruebas de base de datos"
Cohesion: 0.07
Nodes (60): vitest, findings, patterns, secrets, STATIC_DIR, walk(), analytics(), client (+52 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.12
Nodes (26): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql (+18 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.06
Nodes (57): public.currencies, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment (+49 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.24
Nodes (9): @supabase/ssr@^0.12.7, @supabase/ssr, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+1 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "README · Sistema Financiero 2027"
Cohesion: 0.12
Nodes (20): proxy.ts renueva la sesión (no es la seguridad real), Pendientes: revisión 1440/360, integración en staging y aprobación, Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso (+12 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.13
Nodes (29): Fase 0 Discovery, Fase 1 Foundation, Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado), Fase 6 Monedas (planificado) (+21 more)

### Community 16 - "Dependencias de la app"
Cohesion: 0.10
Nodes (21): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, next@^16.5.3, radix-ui@^1.10.0, react@^19.3.1 (+13 more)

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
Cohesion: 0.42
Nodes (8): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), Puesta en marcha con el Owner (organización Nuxe y dos negocios)

### Community 21 - "allocation-editor.tsx"
Cohesion: 0.07
Nodes (56): json(), POST(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField(), rateInput() (+48 more)

### Community 22 - "Diagnóstico v1 y migración"
Cohesion: 0.23
Nodes (7): Brechas B1–B13 de la v1 frente al prompt maestro, Datos de origen de Notion (111 facturas, numeración irregular), Diagnóstico del estado actual (Fase 0), Entorno local sin Docker ni Supabase CLI, nuxe-facturas (v1 en producción), Riesgos detectados en Fase 0, Fase 10 Migración (planificado)

### Community 23 - "invoice-document.ts"
Cohesion: 0.05
Nodes (75): puppeteer-core@^26.3.0, puppeteer-core, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration (+67 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.18
Nodes (11): scripts, build, check:bundle, db:hashes, dev, format, lint, start (+3 more)

### Community 25 - "PROGRESS.md"
Cohesion: 0.43
Nodes (6): scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3

### Community 26 - "Referencia visual"
Cohesion: 0.25
Nodes (7): Gráfico de dona con desglose de gastos por categoría (referencia de terceros), Gráfico de flujo financiero: ingresos frente a gastos con selector de periodo (referencia de terceros), Barra lateral de iconos y cabecera con búsqueda y exportación (referencia de terceros), Referencia visual de dashboard (diseño de terceros, no es esta aplicación), Tabla de transacciones recientes con filtro y estados (referencia de terceros), Tarjetas KPI con barra segmentada y variación mensual (referencia de terceros), Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.09
Nodes (38): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+30 more)

### Community 28 - "Lint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 29 - "20261226000012_portal.sql"
Cohesion: 0.17
Nodes (12): audit, client_users_org_client, client_users_user, invitations_client, private.portal_client_ids(), private.portal_invoices(), public.accept_invitation(), public.client_users (+4 more)

### Community 32 - "schemas.ts"
Cohesion: 0.03
Nodes (68): AllocationInput, allocationInputSchema, amountText, BusinessInput, BusinessSettingsInput, ClientBillingInput, clientBillingSchema, ClientInput (+60 more)

### Community 33 - "types.ts"
Cohesion: 0.03
Nodes (57): Módulo compartido (ui, forms, errores, tipos, lib), RoleKey, AllocationStatus, BasisMetrics, Business, Client, ClientAccess, ClientBilling (+49 more)

### Community 34 - "queries.ts"
Cohesion: 0.06
Nodes (63): BusinessesPage(), metadata, EditExpensePage(), metadata, ExpensePage(), metadata, NewExpensePage(), metadata (+55 more)

### Community 35 - "database.ts"
Cohesion: 0.20
Nodes (9): CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables, TablesInsert (+1 more)

### Community 36 - "public.currencies"
Cohesion: 0.12
Nodes (33): audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique, payments_client (+25 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (13): APIs y servicios, Archivos creados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal, Funcionalidades implementadas (+5 more)

### Community 38 - "Tabla expenses (planificado)"
Cohesion: 0.33
Nodes (4): Tablas expense_categories y vendors (planificado), Tabla expense_disbursements (planificado), Tabla expenses (planificado), F5 Gasto con desembolsos (planificado)

### Community 39 - "overview/page.tsx"
Cohesion: 0.09
Nodes (53): CurrencyReportPage(), KINDS, metadata, DetailPage(), metadata, Cells, csv(), denied() (+45 more)

### Community 40 - "zod"
Cohesion: 0.50
Nodes (4): zod, GET(), notFound(), TABLES

### Community 41 - "public.exchange_rates"
Cohesion: 0.17
Nodes (10): Lógica financiera existente (monedas, tasas, precios), exchange_rates_lookup, public.exchange_rates, public.set_exchange_rate(), private.apply_allocations(), private.receipt_path_input(), exchange_rates_one_override, private.apply_allocations() (+2 more)

### Community 42 - "Badge"
Cohesion: 0.09
Nodes (35): AppError(), ExpensesPage(), first(), metadata, SearchParams, STATUS, TYPES, metadata (+27 more)

### Community 43 - "server/portal.ts"
Cohesion: 0.40
Nodes (4): PortalQuery, PortalInvoice, PortalInvoices, PortalPayments

### Community 44 - "Fase 04 · Pagos"
Cohesion: 0.14
Nodes (14): Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 04 · Pagos, Funcionalidades implementadas (+6 more)

### Community 45 - "next.config.ts"
Cohesion: 0.40
Nodes (3): chromium, secretUrlHeaders, securityHeaders

### Community 46 - "Fase 05 · Gastos"
Cohesion: 0.13
Nodes (15): Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 05 · Gastos, Funcionalidades implementadas (+7 more)

### Community 48 - "zod"
Cohesion: 0.17
Nodes (22): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), server-only, CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm() (+14 more)

### Community 49 - "Button"
Cohesion: 0.05
Nodes (147): H-4: componentes con más dependencias, motion@^15.0.3, @hookform/resolvers, motion, react, react-hook-form, metadata, ProfilePage() (+139 more)

### Community 50 - "expenses.ts"
Cohesion: 0.19
Nodes (20): APIs y servicios, submit(), submit(), disbursementSchema, expenseCategorySchema, expenseSchema, recurringExpenseSchema, vendorSchema (+12 more)

### Community 51 - "Panel"
Cohesion: 0.10
Nodes (36): BusinessSettingsPage(), metadata, ClientPage(), metadata, ClientsPage(), first(), metadata, SearchParams (+28 more)

### Community 52 - "trend-chart.tsx"
Cohesion: 0.23
Nodes (10): PAD, TrendChart(), money(), path(), x(), y(), monthLabel(), MONTHS (+2 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.13
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+6 more)

### Community 56 - "auth.ts"
Cohesion: 0.13
Nodes (19): Uso de Supabase Auth, @supabase/supabase-js, GET(), LoginPage(), metadata, NOTICES, metadata, RecoverPage() (+11 more)

### Community 57 - "formatMoney"
Cohesion: 0.08
Nodes (43): Archivos modificados, money(), money(), money(), InvoicePage(), money(), metadata, Notice() (+35 more)

### Community 59 - "Fase 06 · Monedas"
Cohesion: 0.13
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 06 · Monedas (+6 more)

### Community 66 - "errors.ts"
Cohesion: 0.32
Nodes (5): ActionResult, businessSettingsSchema, exchangeRateSchema, previewRateImpact(), DbError

### Community 68 - "public.get_fx_report"
Cohesion: 0.25
Nodes (3): public.preview_rate_impact(), public.get_report_rows(), public.portal_invoice()

### Community 71 - "tabs.tsx"
Cohesion: 0.47
Nodes (4): AnalyticsLayout(), AnalyticsTabs(), KEEP, TABS

### Community 73 - "skeleton.tsx"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), Skeleton()

## Knowledge Gaps
- **22 isolated node(s):** `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Donut de desglose de gastos (planificado)`, `Gráfico de flujo financiero (planificado)`, `Sidebar de iconos` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 468 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `Clientes y servicios (Fase 2)` to `next`, `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Pruebas de base de datos`, `Bitácora y fases`, `Button`?**
  _High betweenness centrality (0.130) - this node is a cross-community bridge._
- **What connects `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Donut de desglose de gastos (planificado)` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `next` be split into smaller, more focused modules?**
  _Cohesion score 0.0960960960960961 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `app-frame.tsx`, `Clientes y servicios (Fase 2)`, `Modelo de datos documentado`, `Pruebas de base de datos`, `Bitácora y fases`, `public.businesses`, `README · Sistema Financiero 2027`, `public.exchange_rates`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `fail` be split into smaller, more focused modules?**
  _Cohesion score 0.1326709526592636 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `fail`, `app/layout.tsx`, `app-frame.tsx`, `supabase/proxy.ts`, `Dependencias de la app`, `Dependencias de desarrollo`, `allocation-editor.tsx`, `invoice-document.ts`, `schemas.ts`, `queries.ts`, `overview/page.tsx`, `Badge`, `next.config.ts`, `zod`, `Button`, `expenses.ts`, `Panel`, `auth.ts`, `formatMoney`, `errors.ts`, `tabs.tsx`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.07525807525807526 - nodes in this community are weakly interconnected._