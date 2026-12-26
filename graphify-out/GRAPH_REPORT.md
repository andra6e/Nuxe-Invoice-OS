# Graph Report - Sistema de Facturacion  (2026-12-26)

## Corpus Check
- 291 files · ~223,056 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .woff2 1)

## Summary
- 2310 nodes · 8539 edges · 86 communities (80 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 94 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cb57dea6`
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
- README · Sistema Financiero 2027
- Prompt maestro
- import-wizard.tsx
- Design system
- Reglas financieras
- Dependencias de desarrollo
- Button
- allocation-editor.tsx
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
- 20261226000012_portal.sql
- public.currencies
- Fase 08 · Portal
- expense-form.tsx
- overview/page.tsx
- Matriz de permisos por rol
- renderInvoiceHtml
- Panel
- Fase 03 · Facturación
- Fase 04 · Pagos
- next.config.ts
- Fase 05 · Gastos
- zodFieldErrors
- invitacion/[token]/page.tsx
- cn
- expenses.ts
- user-menu.tsx
- import-report.tsx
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
- benchmark-db.mjs
- actions/invitations.ts
- members.ts
- public.save_service
- db/portal.test.ts
- invoices.test.ts
- tabs.tsx
- Despliegue, copias y recuperación
- skeleton.tsx
- services.ts
- notion-lines.mjs
- db/import.test.ts
- ToastApi
- members-manager.tsx
- portal/layout.tsx
- context.ts
- CommandPalette
- expense-donut.tsx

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
- `Archivos modificados` --references--> `safeUrl()`  [INFERRED]
  docs/development/phases/PHASE_08.md → src/lib/invoice-document.ts
- `Componentes y módulos afectados` --references--> `getSetupSteps()`  [INFERRED]
  docs/development/phases/PHASE_07.md → src/server/queries.ts
- `Problemas encontrados y soluciones` --references--> `mobileItems()`  [INFERRED]
  docs/development/phases/PHASE_03.md → src/components/shell/nav.ts
- `APIs y servicios` --references--> `loadOpenInvoices()`  [INFERRED]
  docs/development/phases/PHASE_04.md → src/server/actions/payments.ts
- `SUPABASE_SECRET_KEY solo en el servidor` --conceptually_related_to--> `createAdminClient()`  [INFERRED]
  README.md → src/lib/supabase/admin.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Cierre de fase: bitácora, mapa de arquitectura y grafo** — docs_development_development_log_protocolo_por_fase, docs_development_architecture_map, docs_development_graphify_guide_actualizacion_del_grafo, docs_development_architecture_map_puente_app_base_de_datos [EXTRACTED 1.00]
- **Separación entre período de servicio, emisión y caja (planificado)** — docs_decisions_d_027, docs_financial_rules_bases_de_reconocimiento, docs_financial_rules_fechas_de_negocio, docs_financial_rules_metricas [EXTRACTED 1.00]
- **Acceso mínimo: el Team Member no ve importes ni datos de contacto** — docs_decisions_d_029, docs_decisions_d_037, docs_permissions_team_member, docs_permissions_reglas_de_aislamiento [INFERRED 0.85]
- **Escrituras de dinero seguras: funciones SQL, idempotencia y auditoría** — docs_decisions_d_003, docs_decisions_d_021, docs_decisions_d_022, docs_database_idempotency_keys, docs_database_audit_logs [INFERRED 0.85]
- **Guarda de precios de servicios de punta a punta** — docs_development_phases_phase_02_guarda_de_precio_de_servicios, supabase_migrations_20261226000005_service_price_guard_public_save_service, src_server_actions_services_createservice, src_server_actions_services_updateservice, src_components_services_services_manager [INFERRED 0.85]
- **Flujo de aceptación de invitación** — src_server_invitations_getinvitationpreview, supabase_migrations_20261226000003_api_public_invitation_preview, src_server_actions_invitations_acceptwithnewaccount, supabase_migrations_20261226000003_api_public_accept_invitation, docs_development_phases_phase_01_autenticacion_por_invitacion [INFERRED 0.95]

## Communities (86 total, 6 thin omitted)

### Community 0 - "formatMoney"
Cohesion: 0.08
Nodes (50): money(), ExpensePage(), money(), metadata, ExpensesPage(), first(), metadata, SearchParams (+42 more)

### Community 1 - "createClient"
Cohesion: 0.14
Nodes (27): Puntos centrales del sistema, toggle(), link(), ActionResult, businessSchema, businessSettingsSchema, clientBillingSchema, createClient() (+19 more)

### Community 2 - "app/layout.tsx"
Cohesion: 0.22
Nodes (6): geistMono, geistSans, metadata, RootLayout(), viewport, PwaRegister()

### Community 3 - "Tablas base y permisos SQL"
Cohesion: 0.07
Nodes (71): Mapa de arquitectura (estado real del código), Capas: componentes → Server Actions → Supabase (RPC, RLS, triggers), H-2: Resumen consulta Supabase directamente, Lógica financiera existente (monedas, tasas, precios), Módulo Acceso, Módulo Ajustes, Módulo compartido (ui, forms, errores, tipos, lib), Módulo Negocios (+63 more)

### Community 4 - "app-frame.tsx"
Cohesion: 0.17
Nodes (20): Shell: barra lateral, selector de negocio, paleta y temas, radix-ui, AppLayout(), AppFrame(), AppFrameProps, MobileNav(), Command, isActive() (+12 more)

### Community 5 - "Clientes y servicios (Fase 2)"
Cohesion: 0.12
Nodes (39): Módulo Clientes, Módulo Servicios, Fase 02 · Clientes y servicios, Agencias y sus clientes finales sin perfiles duplicados, Catálogo de servicios por negocio con 11 servicios iniciales, agency_clients_end, audit, business_clients_client (+31 more)

### Community 6 - "Modelo de datos documentado"
Cohesion: 0.09
Nodes (39): Documentos dibujados desde invoice_snapshots (planificado), Flujo de una escritura: registrar un pago (planificado), Tabla agency_clients, Tabla audit_logs, Ayudantes private.* para RLS y permisos, Tabla business_clients, Tabla business_members, Tabla businesses (+31 more)

### Community 7 - "Decisiones y arquitectura"
Cohesion: 0.08
Nodes (13): Arquitectura (versión preliminar, Fase 0), Caché, paginación y metas Web Vitals, Capas: UI, módulos de dominio, servidor, librerías y base de datos, Entornos: Local (PGlite), Staging y Producción, PWA y móvil (planificado), Resumen de seguridad: RLS, cabeceras, límites y archivos, Tareas programadas con Vercel Cron (planificado), Funciones transaccionales de facturas, pagos y gastos (planificado) (+5 more)

### Community 8 - "rpc"
Cohesion: 0.11
Nodes (24): analytics(), client, expense(), invoice(), pay(), rows(), newClient(), disburse() (+16 more)

### Community 9 - "Bitácora y fases"
Cohesion: 0.18
Nodes (20): H-3: D-026 describe src/modules, que no existe, Bitácora de desarrollo, Índice de fases, Fase 03 · Facturación, Fase 04 · Pagos, Fase 05 · Gastos, Fase 06 · Monedas, Fase 07 · Analytics (+12 more)

### Community 10 - "Integración continua"
Cohesion: 0.09
Nodes (22): env, runs-on, steps, timeout-minutes, NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_TELEMETRY_DISABLED (+14 more)

### Community 11 - "public.businesses"
Cohesion: 0.06
Nodes (62): public.currencies, audit, check_totals, expense_categories_name_unique, expense_disbursements_expense, expense_disbursements_list, expenses_list, expenses_payment (+54 more)

### Community 12 - "supabase/proxy.ts"
Cohesion: 0.07
Nodes (28): @supabase/ssr@^0.12.7, @supabase/ssr, AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, AuditChange, auditValue(), describeChanges(), FIELD_LABEL (+20 more)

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
Cohesion: 0.07
Nodes (51): ImportPage(), metadata, downloadCsv(), FileCard(), ImportWizard(), add(), build(), change() (+43 more)

### Community 17 - "Design system"
Cohesion: 0.17
Nodes (12): Donut de desglose de gastos (planificado), Design system y especificación del dashboard, Especificación del dashboard /overview (planificado), Estados vacíos, de carga y de error, Gráfico de flujo financiero (planificado), Motion: duraciones, curvas y reduced-motion, Puntos de corte responsive, Sidebar de iconos (+4 more)

### Community 18 - "Reglas financieras"
Cohesion: 0.20
Nodes (12): Badges de estado de factura (planificado), Tres bases de reporte: servicio, emisión y caja (planificado), Estado mostrado de factura y gasto (planificado), Ejemplo de factura de agencia con varios clientes finales (planificado), Fechas que ubican cada hecho financiero (planificado), Fórmulas de importes y saldo de factura (planificado), Métricas de gestión (planificado), Reglas de multidivisa y tasas históricas (+4 more)

### Community 19 - "Dependencias de desarrollo"
Cohesion: 0.05
Nodes (50): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.29, lucide-react@^1.96.0, motion@^15.0.3, next@^16.5.3, radix-ui@^1.10.0 (+42 more)

### Community 20 - "Button"
Cohesion: 0.17
Nodes (38): NotFound(), NumberingDialog(), TaxRateDialog(), BillingDialog(), BillingForm(), ConfirmDialog(), ExpenseActions(), Open (+30 more)

### Community 21 - "allocation-editor.tsx"
Cohesion: 0.06
Nodes (58): json(), POST(), chosenRate(), defaultRate(), EMPTY_RATE, RateChoice, RateField(), rateInput() (+50 more)

### Community 22 - "Diagnóstico v1 y migración"
Cohesion: 0.22
Nodes (8): Brechas B1–B13 de la v1 frente al prompt maestro, Datos de origen de Notion (111 facturas, numeración irregular), Diagnóstico del estado actual (Fase 0), Entorno local sin Docker ni Supabase CLI, nuxe-facturas (v1 en producción), Riesgos detectados en Fase 0, Fase 10 Migración (planificado), Capas de prueba

### Community 23 - "invoice-document.ts"
Cohesion: 0.12
Nodes (23): puppeteer-core@^26.3.0, puppeteer-core, DOCUMENT_FONT_PATH, DocumentItem, DocumentPayment, DocumentState, ENTITIES, InvoiceDocument (+15 more)

### Community 24 - "Scripts de npm"
Cohesion: 0.13
Nodes (15): scripts, build, check:bundle, db:backup, db:bench, db:hashes, db:restore, dev (+7 more)

### Community 25 - "20261226000015_import.sql"
Cohesion: 0.06
Nodes (29): public.invoice_sequences, public.set_invoice_sequence(), audit, expenses_import, immutable, import_batches_list, import_rows_batch, import_rows_number (+21 more)

### Community 26 - "Referencia visual"
Cohesion: 0.25
Nodes (7): Gráfico de dona con desglose de gastos por categoría (referencia de terceros), Gráfico de flujo financiero: ingresos frente a gastos con selector de periodo (referencia de terceros), Barra lateral de iconos y cabecera con búsqueda y exportación (referencia de terceros), Referencia visual de dashboard (diseño de terceros, no es esta aplicación), Tabla de transacciones recientes con filtro y estados (referencia de terceros), Tarjetas KPI con barra segmentada y variación mensual (referencia de terceros), Icono de la aplicación: letra P turquesa y punto ámbar sobre fondo oscuro

### Community 27 - "20261226000006_invoices.sql"
Cohesion: 0.09
Nodes (42): audit, guard, guard_invoiced, immutable, invoice_items_end_client, invoice_items_invoice, invoices_client, invoices_list (+34 more)

### Community 28 - "restore.mjs"
Cohesion: 0.10
Nodes (19): data, dir, files, project, rows, orphans, project, orphanReceipts() (+11 more)

### Community 29 - "services-manager.tsx"
Cohesion: 0.12
Nodes (24): newDefaults, BusinessOption, ClientFormDialog(), empty(), fromClient(), Props, useSimilarClients(), CLIENT_STATUS_LABEL (+16 more)

### Community 32 - "schemas.ts"
Cohesion: 0.04
Nodes (57): amountText, auditListParamsSchema, BusinessInput, BusinessSettingsInput, ClientBillingInput, ClientInput, ClientInviteInput, clientListParamsSchema (+49 more)

### Community 33 - "types.ts"
Cohesion: 0.04
Nodes (63): AnalyticsSection, ClientListQuery, ExpenseListQuery, getClientAccess(), getClientBilling(), InvoiceListQuery, listServices(), PaymentListQuery (+55 more)

### Community 34 - "queries.ts"
Cohesion: 0.06
Nodes (58): next, BusinessesPage(), metadata, BusinessSettingsPage(), metadata, EditExpensePage(), metadata, metadata (+50 more)

### Community 35 - "20261226000012_portal.sql"
Cohesion: 0.18
Nodes (12): audit, client_users_org_client, client_users_user, invitations_client, private.portal_client_ids(), private.portal_invoices(), public.accept_invitation(), public.client_users (+4 more)

### Community 36 - "public.currencies"
Cohesion: 0.09
Nodes (42): audit, check_totals, guard, guard_void, payment_allocations_invoice, payment_allocations_payment, payment_methods_name_unique, payments_client (+34 more)

### Community 37 - "Fase 08 · Portal"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 08 · Portal (+6 more)

### Community 38 - "expense-form.tsx"
Cohesion: 0.15
Nodes (16): decimalsOf(), ExpenseForm(), BusinessOption, FREQUENCY_LABEL, ReceiptInput(), AllocationDraft, emptyDraft(), PaymentForm() (+8 more)

### Community 39 - "overview/page.tsx"
Cohesion: 0.08
Nodes (56): CurrencyReportPage(), money(), KINDS, metadata, DetailPage(), metadata, Cells, csv() (+48 more)

### Community 40 - "Matriz de permisos por rol"
Cohesion: 0.16
Nodes (13): proxy.ts renueva la sesión (no es la seguridad real), Dónde se aplica la seguridad (RLS y funciones SQL), Rol Client Viewer (planificado), Rol Finance Manager, Matriz de permisos por rol, Rol Owner, Permisos y matriz de acceso, Reglas de aislamiento multi-tenant (+5 more)

### Community 41 - "renderInvoiceHtml"
Cohesion: 0.17
Nodes (22): formatAmount(), CalcLine, CalcResult, CalcTax, calculateInvoice(), formatDecimal(), parseDecimal(), rescale() (+14 more)

### Community 42 - "Panel"
Cohesion: 0.10
Nodes (38): ClientPage(), metadata, ClientsPage(), first(), metadata, SearchParams, AppError(), metadata (+30 more)

### Community 43 - "Fase 03 · Facturación"
Cohesion: 0.12
Nodes (16): Ampliación: rediseño del documento (2026-12-26), APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias (+8 more)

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
Cohesion: 0.18
Nodes (16): Uso de Supabase Auth, GET(), assertPublicEnv(), publicEnv, organizationSchema, profileSchema, recoverSchema, safeNext() (+8 more)

### Community 48 - "invitacion/[token]/page.tsx"
Cohesion: 0.20
Nodes (22): server-only, GET(), maxDuration, GET(), maxDuration, GET(), maxDuration, documentPayment() (+14 more)

### Community 49 - "cn"
Cohesion: 0.12
Nodes (45): class-variance-authority, @hookform/resolvers, lucide-react, react, react-hook-form, LoginForm(), NewPasswordForm(), RecoverForm() (+37 more)

### Community 50 - "expenses.ts"
Cohesion: 0.22
Nodes (28): APIs y servicios, submit(), submit(), submit(), confirmExpense(), done(), generateRecurringExpenses(), recordDisbursement() (+20 more)

### Community 51 - "user-menu.tsx"
Cohesion: 0.39
Nodes (13): ScopeSwitcher(), UserMenu(), Dropdown, DropdownContent(), DropdownGroup, DropdownItem(), DropdownLabel(), DropdownRadioGroup (+5 more)

### Community 52 - "import-report.tsx"
Cohesion: 0.12
Nodes (23): ImportDetailPage(), metadata, Notice(), PAD, TrendChart(), money(), path(), x() (+15 more)

### Community 53 - "harness.ts"
Cohesion: 0.26
Nodes (15): vitest, addMember(), ANON, as(), createTestDb(), createUser(), seedOrganization(), select() (+7 more)

### Community 54 - "Fase 07 · Analytics"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 07 · Analytics (+6 more)

### Community 55 - "profile-forms.tsx"
Cohesion: 0.26
Nodes (10): metadata, ProfilePage(), metadata, PortalAccountPage(), PasswordForm(), PasswordValues, ProfileForm(), ProfileValues (+2 more)

### Community 56 - "auth.ts"
Cohesion: 0.19
Nodes (11): LoginPage(), metadata, NOTICES, metadata, RecoverPage(), metadata, ResetPage(), metadata (+3 more)

### Community 57 - "formatMoney"
Cohesion: 0.09
Nodes (37): DeliverablesPage(), first(), metadata, SearchParams, first(), InvoicesPage(), metadata, SearchParams (+29 more)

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

### Community 63 - "cn"
Cohesion: 0.13
Nodes (22): metadata, ServicesPage(), KpiCard(), buildPreview(), clientDefaults(), emptyLine(), InvoiceEditor(), pickClient() (+14 more)

### Community 64 - "Fase 10 · Migración"
Cohesion: 0.14
Nodes (14): APIs y servicios, Archivos creados, Archivos modificados, Componentes y módulos afectados, Criterios de aceptación, Decisiones técnicas, Dependencias con otros módulos, Fase 10 · Migración (+6 more)

### Community 65 - "benchmark-db.mjs"
Cohesion: 0.29
Nodes (7): ALL, as(), bus, cases, INVOICES, one(), range

### Community 66 - "actions/invitations.ts"
Cohesion: 0.24
Nodes (16): CLOSED, InvitationPage(), metadata, AcceptCurrentForm(), ExistingAccountForm(), NewAccountForm(), SwitchAccountButton(), useSubmit() (+8 more)

### Community 67 - "members.ts"
Cohesion: 0.22
Nodes (10): save(), clientInviteSchema, inviteSchema, memberAccessSchema, createInvitation(), inviteClientUser(), inviteLink(), revokeInvitation() (+2 more)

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
Nodes (8): 1. Supabase, 2. Vercel, 3. Copias de seguridad, 4. Recuperación en un proyecto nuevo, 5. Mantenimiento, 6. Riesgos residuales, 7. Corte: pasar de la v1 al sistema nuevo, Despliegue, copias y recuperación

### Community 73 - "skeleton.tsx"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), Skeleton()

### Community 74 - "services.ts"
Cohesion: 0.19
Nodes (11): zod, GET(), notFound(), TABLES, toggle(), serviceSchema, createService(), payload() (+3 more)

### Community 75 - "notion-lines.mjs"
Cohesion: 0.08
Nodes (16): findings, patterns, secrets, STATIC_DIR, walk(), done, entries, file (+8 more)

### Community 76 - "db/import.test.ts"
Cohesion: 0.22
Nodes (7): byNumber(), HISTORY, numbered(), one(), revert(), Rows, run()

### Community 79 - "members-manager.tsx"
Cohesion: 0.31
Nodes (8): H-4: componentes con más dependencias, AccessDialog(), AccessRow, InvitationRow(), INVITE_STATUS, MembersManager(), useToast(), formatRelative()

### Community 81 - "portal/layout.tsx"
Cohesion: 0.31
Nodes (7): AuthLayout(), metadata, PortalLayout(), ITEMS, PortalNav(), Logo(), Toaster()

### Community 82 - "context.ts"
Cohesion: 0.32
Nodes (7): themeSchema, cookieOpts, setOrganization(), setScope(), getMe, ORG_COOKIE, SCOPE_COOKIE

### Community 83 - "CommandPalette"
Cohesion: 0.33
Nodes (5): H-1: normalize() duplicado, normalize(), CommandPalette(), normalize(), setTheme()

### Community 84 - "expense-donut.tsx"
Cohesion: 0.50
Nodes (4): color(), ExpenseDonut(), FILL, Slice

## Knowledge Gaps
- **22 isolated node(s):** `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Puesta en marcha local sin Docker`, `Sistema Financiero 2027 (Next.js 16 + Supabase + Vercel)`, `Donut de desglose de gastos (planificado)` (+17 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 587 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Fase 02 · Clientes y servicios` connect `Clientes y servicios (Fase 2)` to `Tablas base y permisos SQL`, `Modelo de datos documentado`, `Decisiones y arquitectura`, `Bitácora y fases`, `services-manager.tsx`, `harness.ts`, `formatMoney`, `public.save_service`?**
  _High betweenness centrality (0.141) - this node is a cross-community bridge._
- **What connects `proxy.ts renueva la sesión (no es la seguridad real)`, `Rol Owner`, `Puesta en marcha local sin Docker` to the rest of the system?**
  _22 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `formatMoney` be split into smaller, more focused modules?**
  _Cohesion score 0.07853107344632769 - nodes in this community are weakly interconnected._
- **Why does `Fase 01 · Foundation` connect `Tablas base y permisos SQL` to `app-frame.tsx`, `Clientes y servicios (Fase 2)`, `Modelo de datos documentado`, `Bitácora y fases`, `public.businesses`, `README · Sistema Financiero 2027`, `notion-lines.mjs`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `createClient` be split into smaller, more focused modules?**
  _Cohesion score 0.13911290322580644 - nodes in this community are weakly interconnected._
- **Why does `next` connect `queries.ts` to `formatMoney`, `createClient`, `app/layout.tsx`, `app-frame.tsx`, `supabase/proxy.ts`, `import-wizard.tsx`, `Dependencias de desarrollo`, `Button`, `services-manager.tsx`, `expense-form.tsx`, `overview/page.tsx`, `Panel`, `next.config.ts`, `zodFieldErrors`, `invitacion/[token]/page.tsx`, `cn`, `expenses.ts`, `user-menu.tsx`, `import-report.tsx`, `profile-forms.tsx`, `auth.ts`, `formatMoney`, `payments.ts`, `cn`, `actions/invitations.ts`, `members.ts`, `tabs.tsx`, `services.ts`, `portal/layout.tsx`, `context.ts`, `expense-donut.tsx`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `Tablas base y permisos SQL` be split into smaller, more focused modules?**
  _Cohesion score 0.07288401253918496 - nodes in this community are weakly interconnected._