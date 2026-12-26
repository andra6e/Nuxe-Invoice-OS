# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 202 files · ~145,095 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .woff2 1)

## Summary
- 1622 nodes · 6014 edges · 52 communities (48 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 90 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Formularios y campos UI
- createClient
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
- Sesión y contexto
- Diagnóstico v1 y migración
- invoice-document.ts
- Scripts de npm
- Progreso
- Referencia visual
- 20261226000006_invoices.sql
- Lint
- ToastApi
- postcss.config.mjs
- schemas.ts
- types.ts
- invoices/page.tsx
- server.ts
- public.currencies
- Panel
- public.save_service
- Badge
- Fase 03 · Facturación
- expenses/page.tsx
- expenses.ts
- auth.ts
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- payments.ts
- expenses/[id]/page.tsx
- receipts/route.ts
- payments/new/page.tsx
- engines

## God Nodes (most connected - your core abstractions)
1. `Button()` - 113 edges
2. `createClient()` - 102 edges
3. `next` - 83 edges
4. `cn()` - 75 edges
5. `Panel()` - 72 edges
6. `PanelHeader()` - 71 edges
7. `lucide-react` - 65 edges
8. `FormError()` - 64 edges
9. `Input()` - 64 edges
10. `public.businesses` - 64 edges

## Surprising Connections (you probably didn't know these)
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts
- `Primer acceso: bootstrap del Owner` --references--> `private.bootstrap_owner()`  [EXTRACTED]
  README.md → supabase/migrations/20261226000003_api.sql
- `APIs y servicios` --references--> `recordExpense()`  [INFERRED]
  docs/development/phases/PHASE_05.md → src/server/actions/expenses.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cierre de fase: bitácora, mapa de arquitectura y grafo** — docs_development_development_log_protocolo_por_fase, docs_development_architecture_map, docs_development_graphify_guide_actualizacion_del_grafo, docs_development_architecture_map_puente_app_base_de_datos [EXTRACTED 1.00]
- **Separación entre período de servicio, emisión y caja (planificado)** — docs_decisions_d_027, docs_financial_rules_bases_de_reconocimiento, docs_financial_rules_fechas_de_negocio, docs_financial_rules_metricas [EXTRACTED 1.00]
- **Acceso mínimo: el Team Member no ve importes ni datos de contacto** — docs_decisions_d_029, docs_decisions_d_037, docs_permissions_team_member, docs_permissions_reglas_de_aislamiento [INFERRED 0.85]
- **Escrituras de dinero seguras: funciones SQL, idempotencia y auditoría** — docs_decisions_d_003, docs_decisions_d_021, docs_decisions_d_022, docs_database_idempotency_keys, docs_database_audit_logs [INFERRED 0.85]
- **Guarda de precios de servicios de punta a punta** — docs_development_phases_phase_02_guarda_de_precio_de_servicios, supabase_migrations_20261226000005_service_price_guard_public_save_service, src_server_actions_services_createservice, src_server_actions_services_updateservice, src_components_services_services_manager [INFERRED 0.85]
- **Flujo de aceptación de invitación** — src_server_invitations_getinvitationpreview, supabase_migrations_20261226000003_api_public_invitation_preview, src_server_actions_invitations_acceptwithnewaccount, supabase_migrations_20261226000003_api_public_accept_invitation, docs_development_phases_phase_01_autenticacion_por_invitacion [INFERRED 0.95]

## Communities (52 total, 4 thin omitted)

### Community 0 - "Formularios y campos UI"
Cohesion: 0.05
Nodes (148): H-4: componentes con más dependencias, @hookform/resolvers, lucide-react, react, react-hook-form, metadata, ProfilePage(), NotFound() (+140 more)

### Community 1 - "createClient"
Cohesion: 0.15
Nodes (47): submit(), toggle(), link(), toggle(), save(), ActionResult, clientSchema, endClientSchema (+39 more)

### Community 2 - "requireAppContext"
Cohesion: 0.10
Nodes (33): next, BusinessesPage(), metadata, metadata, VendorsPage(), metadata, ServicesPage(), CurrenciesPage() (+25 more)

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.07
Nodes (64): Mapa de arquitectura (estado real del código), H-2: Resumen consulta Supabase directamente, Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo Negocios, Módulo Resumen, Módulo Servicios (+56 more)

### Community 4 - "Shell y navegación"
Cohesion: 0.07
Nodes (57): H-1: normalize() duplicado, Shell: barra lateral, selector de negocio, paleta y temas, radix-ui, AppLayout(), Loading(), AuthLayout(), geistMono, geistSans (+49 more)

### Community 5 - "Clientes y servicios (Fase 2)"
Cohesion: 0.15
Nodes (31): Módulo Clientes, Triggers de la base (auditoría, updated_at, agencias, catálogo), Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, agency_clients_end, audit, business_clients_client (+23 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.10
Nodes (35): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+27 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.08
Nodes (13): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Tabla invoice_sequences (planificado) (+5 more)

### Community 8 - "Pruebas de base de datos"
Cohesion: 0.11
Nodes (37): vitest, findings, patterns, secrets, STATIC_DIR, walk(), newClient(), disburse() (+29 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.13
Nodes (26): Instrucciones para agentes (AGENTS.md), Recordatorios de actualización de Next.js (agentUpgrade), H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Incidencia: faltaba tree-sitter-sql, Guía de Graphify del proyecto, Actualización del grafo al cerrar cada fase, Instalación de graphifyy con el extra sql (+18 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.10
Nodes (42): public.businesses, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment (+34 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.24
Nodes (9): @supabase/ssr@^0.12.7, @supabase/ssr, isPublicPath(), PUBLIC_EXACT, PUBLIC_PREFIXES, updateSession(), withCookies(), config (+1 more)

### Community 13 - "Configuración TypeScript"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 14 - "QA y matriz de permisos"
Cohesion: 0.15
Nodes (16): proxy.ts renueva la sesión (no es la seguridad real), Pendientes: revisión 1440/360, integración en staging y aprobación, Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso (+8 more)

### Community 15 - "Prompt maestro"
Cohesion: 0.13
Nodes (29): Fase 0 Discovery, Fase 1 Foundation, Fase 11 iOS (planificado), Fase 2 Clientes y servicios, Fase 3 Facturación (planificado), Fase 4 Pagos (planificado), Fase 5 Gastos (planificado), Fase 6 Monedas (planificado) (+21 more)

### Community 16 - "Dependencias de la app"
Cohesion: 0.09
Nodes (22): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, puppeteer-core@^26.3.0 (+14 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.13
Nodes (16): Tablas expense_categories y vendors (planificado), Tabla expense_disbursements (planificado), Tabla expenses (planificado), Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado) (+8 more)

### Community 19 - "Dependencias de desarrollo"
Cohesion: 0.12
Nodes (22): devDependencies, @electric-sql/pglite@^0.6.4, prettier@^3.10.3, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0 (+14 more)

### Community 20 - "README y producto"
Cohesion: 0.20
Nodes (12): Alcance del MVP (Fases 1 a 9), Criterios de calidad de producto, Especificación de producto, Estrategia de Contenido (negocio), Glosario de dominio, Mapa de navegación y pantallas, Nuxe Productions (negocio de edición de video), Puesta en marcha con el Owner (organización Nuxe y dos negocios) (+4 more)

### Community 21 - "Sesión y contexto"
Cohesion: 0.21
Nodes (10): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+2 more)

### Community 22 - "Diagnóstico v1 y migración"
Cohesion: 0.24
Nodes (7): Brechas B1–B13 de la v1 frente al prompt maestro, Datos de origen de Notion (111 facturas, numeración irregular), Diagnóstico del estado actual (Fase 0), Entorno local sin Docker ni Supabase CLI, nuxe-facturas (v1 en producción), Riesgos detectados en Fase 0, Fase 10 Migración (planificado)

### Community 23 - "invoice-document.ts"
Cohesion: 0.05
Nodes (63): GET(), maxDuration, EditInvoicePage(), metadata, GET(), maxDuration, metadata, PublicInvoicePage() (+55 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.20
Nodes (10): scripts, build, check:bundle, dev, format, lint, start, test (+2 more)

### Community 25 - "Progreso"
Cohesion: 0.24
Nodes (7): Funciones transaccionales de facturas, pagos y gastos (planificado), scripts/check-bundle.mjs: control de secretos en el bundle, Fase 1 entregada, Incidente: clave secreta pegada en .env.example, Progreso, Pruebas de punta a punta en staging, Siguientes pasos: revisión, despliegue y Fase 3

### Community 26 - "Referencia visual"
Cohesion: 0.25
Nodes (7): Gráfico de dona con desglose de gastos por categoría (referencia de terceros), Gráfico de flujo financiero: ingresos frente a gastos con selector de periodo (referencia de terceros), Barra lateral de iconos y cabecera con búsqueda y exportación (referencia de terceros), Referencia visual de dashboard (diseño de terceros, no es esta aplicación), Tabla de transacciones recientes con filtro y estados (referencia de terceros), Tarjetas KPI con barra segmentada y variación mensual (referencia de terceros), Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.07
Nodes (32): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+24 more)

### Community 28 - "Lint"
Cohesion: 0.40
Nodes (4): eslint@^10.17.0, eslint-config-next@^16.5.3, eslint, eslint-config-next

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (62): AllocationInput, amountText, BusinessInput, businessSchema, BusinessSettingsInput, businessSettingsSchema, ClientInput, clientListParamsSchema (+54 more)

### Community 33 - "types.ts"
Cohesion: 0.06
Nodes (48): Módulo compartido (ui, forms, errores, tipos, lib), metadata, RecurringPage(), RecurringManager(), ClientListQuery, ExpenseListQuery, InvoiceListQuery, listRecurringExpenses() (+40 more)

### Community 34 - "invoices/page.tsx"
Cohesion: 0.11
Nodes (28): InvoicePage(), money(), metadata, Notice(), metadata, PaymentPage(), money(), SearchParams (+20 more)

### Community 35 - "server.ts"
Cohesion: 0.09
Nodes (31): Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), server-only@^0.0.1, server-only, zod, CLOSED, metadata, GET(), notFound() (+23 more)

### Community 36 - "public.currencies"
Cohesion: 0.10
Nodes (41): public.currencies, public.get_invoice(), public.invoice_taxes, public.invoices, audit, check_totals, guard, guard_void (+33 more)

### Community 37 - "Panel"
Cohesion: 0.17
Nodes (24): BusinessSettingsPage(), metadata, metadata, NewExpensePage(), metadata, NewInvoicePage(), SearchParams, metadata (+16 more)

### Community 38 - "public.save_service"
Cohesion: 0.33
Nodes (3): H-5: save_service definido en las migraciones 4 y 5, public.save_service(), public.save_service()

### Community 39 - "Badge"
Cohesion: 0.16
Nodes (22): ClientPage(), metadata, ClientsPage(), first(), metadata, SearchParams, AppError(), AgencyLinks() (+14 more)

### Community 40 - "Fase 03 · Facturación"
Cohesion: 0.13
Nodes (15): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 03 · Facturación (+7 more)

### Community 41 - "expenses/page.tsx"
Cohesion: 0.09
Nodes (36): DeliverablesPage(), first(), metadata, SearchParams, ExpensesPage(), first(), metadata, SearchParams (+28 more)

### Community 42 - "expenses.ts"
Cohesion: 0.26
Nodes (16): APIs y servicios, submit(), submit(), expenseCategorySchema, confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+8 more)

### Community 43 - "auth.ts"
Cohesion: 0.18
Nodes (13): Uso de Supabase Auth, @supabase/supabase-js@^2.121.0, @supabase/supabase-js, GET(), InvitationPage(), SwitchAccountButton(), loginSchema, newPasswordSchema (+5 more)

### Community 44 - "Fase 04 · Pagos"
Cohesion: 0.13
Nodes (14): Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 04 · Pagos, Funcionalidades implementadas (+6 more)

### Community 45 - "next.config.ts"
Cohesion: 0.40
Nodes (3): chromium, secretUrlHeaders, securityHeaders

### Community 46 - "Fase 05 · Gastos"
Cohesion: 0.13
Nodes (14): Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias, Fase 05 · Gastos, Funcionalidades implementadas (+6 more)

### Community 47 - "payments.ts"
Cohesion: 0.26
Nodes (13): APIs y servicios, allocationInputSchema, feeSchema, paymentMethodSchema, reasonSchema, allocatePayment(), done(), recordPayment() (+5 more)

### Community 48 - "expenses/[id]/page.tsx"
Cohesion: 0.26
Nodes (10): EditExpensePage(), metadata, ExpensePage(), money(), metadata, COST_TYPE_LABEL, ExpenseStateBadge(), getExpense() (+2 more)

### Community 49 - "receipts/route.ts"
Cohesion: 0.27
Nodes (9): json(), POST(), detectReceiptType(), RECEIPT_ACCEPT, RECEIPT_FOLDERS, RECEIPT_MAX_BYTES, ReceiptFolder, receiptPath() (+1 more)

### Community 50 - "payments/new/page.tsx"
Cohesion: 0.43
Nodes (6): metadata, NewPaymentPage(), SearchParams, getPaymentOptions(), hidden(), listOpenInvoices()

## Knowledge Gaps
- **22 isolated node(s):** `F5 Gasto con desembolsos (planificado)`, `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 363 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `Clientes y servicios (Fase 2)` to `Formularios y campos UI`, `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Pruebas de base de datos`, `Bitácora y fases`, `public.save_service`, `expenses/page.tsx`?**
  _High betweenness centrality (0.155) - this node is a cross-community bridge._
- **What connects `F5 Gasto con desembolsos (planificado)`, `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Formularios y campos UI` be split into smaller, more focused modules?**
  _Cohesion score 0.051721590069454704 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `Shell y navegación`, `Clientes y servicios (Fase 2)`, `Modelo de datos documentado`, `Pruebas de base de datos`, `Bitácora y fases`, `public.businesses`, `QA y matriz de permisos`, `README y producto`, `public.currencies`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Should `createClient` be split into smaller, more focused modules?**
  _Cohesion score 0.14747474747474748 - nodes in this community are weakly interconnected._
- **Why does `public.businesses` connect `public.businesses` to `Tablas base y permisos SQL`, `Clientes y servicios (Fase 2)`, `20261226000006_invoices.sql`, `public.currencies`, `public.save_service`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `requireAppContext` be split into smaller, more focused modules?**
  _Cohesion score 0.09528214616096208 - nodes in this community are weakly interconnected._