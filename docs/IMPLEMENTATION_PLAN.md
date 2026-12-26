# Plan de implementación por fases

Cada fase es un corte vertical: interfaz, servidor, SQL, permisos, pruebas y documentación. Una fase no empieza hasta que el Owner aprueba la anterior y se cumple su puerta de salida (`QA_PLAN.md` §4).

Cambios respecto al plan del prompt maestro (justificados en `DECISIONS.md`):
- La Fase 1 incluye las tablas `currencies` y `exchange_rates` y las asignaciones con tasa explícita (D-009), porque el cobro USD↔HNL es diario.
- La Fase 10 importa **primero desde la v1** (datos ya conciliados) y usa Notion solo para lo que falte.

---

## Fase 0 · Discovery ✅
**Entregables:** `DIAGNOSIS.md` (privado), `ARCHITECTURE.md`, `DATABASE.md`, `FINANCIAL_RULES.md`, `PERMISSIONS.md`, `DESIGN_SYSTEM.md`, `PRODUCT_SPEC.md`, `QA_PLAN.md`, `DECISIONS.md`, este plan y `PROGRESS.md`.
**Salida:** documentación revisable y respuestas a P1–P6.

## Fase 1 · Foundation ✅ (entregada el 2026-12-25; pendientes en `PROGRESS.md`)
**Tareas**
1. Proyecto Next.js 16 + TypeScript estricto + Tailwind 4 + shadcn/ui; ESLint, Prettier, Vitest, Playwright; `.env.example`.
2. Tokens del design system en CSS (oscuro y claro) con validación de contraste; componentes base (botón, input, select, badge, tabla, modal, hoja móvil, tooltip, skeleton, estado vacío); layout con sidebar, topbar y navegación móvil; transiciones de ruta.
3. Proyecto de Supabase de staging (P1). Auth sin registro público, con invitaciones.
4. Migraciones: organizaciones, perfiles, roles, permisos, membresías, negocios, miembros de negocio, monedas, tasas, auditoría, idempotencia y ayudantes `private.*`.
5. Semilla de desarrollo ficticia: una organización con dos negocios y un usuario por rol.
6. Pantallas: inicio de sesión, aceptar invitación, recuperar contraseña, selector de negocio, Ajustes › Perfil, Organización, Miembros y Negocios.
7. CI de GitHub Actions: lint, typecheck, test y build.

**Criterios de aceptación:** inicio de sesión e invitación funcionando en staging. A11, A13 (parte de permisos), X01, X02 y X03 en verde. Ninguna clave secreta en el bundle. Interfaz revisada a 1440 y 360 px en los dos temas.
**Riesgos:** cambios de API de Next 16 (se lee su documentación local); la imagen de referencia no está (P6).

## Fase 2 · Clientes y servicios ✅ (entregada el 2026-12-25; detalle en `PROGRESS.md`)
**Tareas:** `clients`, `business_clients`, `agency_clients`, `services`; listas con búsqueda, filtros y paginación en el servidor; ficha de cliente (con historial vacío hasta la Fase 3); vínculos entre agencia y cliente final; catálogo de servicios por negocio con los servicios iniciales del §4.2.
**Criterios:** relaciones agencia–cliente final sin perfiles duplicados; un cliente compartido por dos negocios sin duplicarse; filtros funcionando; Team Member sin acceso a precios; aislamiento por negocio en verde.
**Riesgos:** clientes duplicados por nombre (índice único sin distinguir mayúsculas y aviso en la UI).

## Fase 3 · Facturación
**Tareas:** `invoices`, `invoice_items`, `invoice_taxes`, `invoice_sequences`, `invoice_snapshots`, `document_versions`, `public_invoice_links`; `save_invoice_draft`, `issue_invoice`, `void_invoice`, `delete_invoice_draft`; editor con vista previa en vivo y agrupación por cliente final; detalle; plantilla del documento por negocio; prueba técnica y elección de PDF/PNG (D-014); enlace público con hash, caducidad y revocación; vista de entregables para el Team Member.
**Criterios:** A01, A08, A15, A16, X04, X05, X06, X07, X08 y X09 en verde. El PDF y el PNG coinciden visualmente con la vista web (comparación de capturas). El enlace de Drive abre en una pestaña nueva con `rel="noopener noreferrer"`.
**Riesgos:** tamaño o arranque en frío de Chromium en Vercel (alternativa en D-014); fidelidad entre la web y el PDF.

## Fase 4 · Pagos
**Tareas:** `payments`, `payment_allocations`, `payment_methods`; `record_payment`, `allocate_payment`, `reverse_allocation` y `void_payment` con idempotencia; registro desde la factura y desde Pagos; reparto sugerido; conciliación de lo no asignado; asignación con tasa manual cuando la moneda difiere; comprobantes en Storage privado; comisiones (D-031).
**Criterios:** A02, A03, A04, A06, A07, A14, X10, X11 y X12 en verde. El saldo de la factura siempre es igual al total menos las asignaciones activas (prueba de propiedad con datos aleatorios).
**Riesgos:** concurrencia (bloqueos `for update` en un orden fijo para evitar interbloqueos).

## Fase 5 · Gastos
**Tareas:** `expenses`, `expense_disbursements`, `expense_categories`, `vendors`, `recurring_expenses` (solo el modelo y la generación de pendientes para revisar); pantallas de gasto, desembolso y proveedores; separación entre directo y general.
**Criterios:** X13 en verde; gasto devengado frente a pagado conciliado con su detalle; estados derivados correctos; la recurrencia nunca crea desembolsos.

## Fase 6 · Monedas
**Tareas:** proveedor de tasas (opciones a evaluar: el Banco Central de Honduras para HNL y un proveedor de mercado para EUR y MXN; se elige con el Owner porque afecta al dinero); tarea programada diaria; sobrescritura auditada; conversión y consolidación en las funciones de reporte; avisos de tasa antigua y de operaciones sin tasa.
**Criterios:** A09, A10, X14 y X15 en verde. Las tasas históricas ya usadas no cambian.
**Riesgos:** el proveedor no publica HNL o lo publica con retraso (alternativa: entrada manual guiada y última tasa con su fecha).

## Fase 7 · Analytics
**Tareas:** `get_dashboard_metrics`, `get_cashflow_series`, `get_expense_breakdown`, `get_aging` y los reportes del §4.7; dashboard según `DESIGN_SYSTEM.md` §5; pestañas de analítica; exportación CSV y PDF con filtros; detalle de cada KPI.
**Criterios:** A05, A13 y X16 (conciliación de los KPI con su origen, por negocio y en consolidado) y X17 en verde. Los gráficos solo usan agregados SQL.

## Fase 8 · Portal
**Tareas:** `client_users`, invitación de clientes, funciones `portal_*`, pantallas del portal, descarga de documentos con URL firmada.
**Criterios:** A12 y X18 en verde. El portal no expone ningún campo interno (prueba que busca las claves prohibidas en las respuestas).

## Fase 9 · Hardening
**Tareas:** PWA (manifest, service worker, limpieza al cerrar sesión), repaso responsive, accesibilidad (axe y teclado), CSP con nonce, límites de peticiones, `EXPLAIN ANALYZE` de las consultas lentas, Web Vitals, backups y una restauración de prueba documentada (P5), guía de despliegue.
**Criterios:** checklist de lanzamiento (§18 del prompt) salvo la migración; X19 en verde; restauración probada.

## Fase 10 · Migración
**Tareas:** lectura de la v1 sin modificarla (exportación SQL o CSV); tabla de equivalencias de clientes y números (resolver `#036` frente a `#036|`, `M35`, `YT42` y las 27 facturas de Notion sin cliente); marcar agencias; importar facturas como emitidas con su número original, sus pagos con fecha (o `date_unknown`), sus gastos y sus desembolsos; plantillas CSV con mapeo y vista previa para lo que venga de Notion; informe de importados, omitidos y fallidos; conciliación de totales y saldos por cliente frente a la v1; corte.
**Criterios:** X20 en verde. Saldos por cliente y totales por mes idénticos a la v1. Los enlaces de Drive se conservan exactos. Notion y la v1 quedan intactos.
**Riesgos:** las facturas históricas no traen el cliente final (se acepta: el histórico queda a nivel de agencia); pagos sin fecha (no se inventan).

## Fase 11 · iOS (futuro)
Capacitor, enlaces profundos, autenticación en WebView, compartir y descargar archivos, notificaciones, políticas de la App Store. No bloquea la versión web.

---

## Riesgos transversales

| Riesgo | Mitigación |
|---|---|
| Alcance grande para un solo implementador | Cortes verticales y aprobación por fase |
| Divergencia entre la vista web y el PDF | Una sola plantilla desde el snapshot y una prueba de capturas |
| Dependencia del plan gratuito de Supabase | P5 |
| Decisiones de dinero no tomadas | P3 antes de la Fase 7; proveedor de tasas antes de la Fase 6 |
| Pérdida del código de la v1 | Respaldo hecho; subirlo a un repositorio privado |
