# Arquitectura · versión preliminar (Fase 0)

## 1. Visión general

```
Navegador (PWA)
  │  HTML de RSC + Server Actions (cookies de sesión de Supabase)
  ▼
Next.js 16 en Vercel
  ├─ Server Components ── lecturas: supabase.rpc / select con la sesión del usuario
  ├─ Server Actions ───── escrituras: validación Zod → supabase.rpc(función transaccional)
  ├─ Route Handlers ───── PDF/PNG, CSV, enlace público, tareas programadas, webhooks
  └─ proxy.ts ─────────── renueva la sesión y redirige a /login (no es la seguridad real)
  │
  ▼
Supabase
  ├─ Postgres: tablas con RLS · funciones SQL SECURITY DEFINER con comprobación de permisos
  ├─ Auth: correo y contraseña, invitaciones, sin registro público
  └─ Storage: buckets privados (comprobantes, documentos), URLs firmadas de vida corta
```

Principios:
1. **La base de datos es la autoridad.** Saldos, totales, estados y permisos se calculan y comprueban en SQL. El frontend muestra y pide, nunca decide.
2. **Una sola puerta de escritura.** Cada operación de dinero es una función SQL atómica e idempotente (D-003, D-021).
3. **La sesión del usuario en todas las consultas.** El servidor de Next usa la clave publicable y el JWT del usuario. La clave `service_role` solo se usa en tres sitios del servidor: invitaciones (API de administración de Auth), generación de documentos en Storage y tareas programadas. Nunca entra en el bundle del navegador. Una prueba de build busca la clave en `.next/static` y falla si la encuentra.
4. **Capas verticales.** Cada fase entrega interfaz, servidor, SQL, permisos y pruebas de un mismo flujo.

## 2. Capas

| Capa | Responsabilidad | Ubicación |
|---|---|---|
| UI | Componentes, layouts, estados vacío, carga y error, motion | `src/components`, `src/app` |
| Módulos de dominio | Esquemas Zod, tipos, formateo, consultas y acciones de cada dominio | `src/modules/<dominio>` |
| Servidor | Cliente de Supabase con la sesión, acciones, consultas compartidas, servicios (PDF, tasas, correo) | `src/server` |
| Librerías puras | Dinero (formato, no cálculo autoritativo), fechas en la zona de la organización, comprobación de permisos para la UI, exportaciones | `src/lib` |
| Base de datos | Esquema, RLS, funciones, triggers de auditoría, datos semilla de catálogos | `supabase/migrations` |

## 3. Flujo de una escritura (ejemplo: registrar un pago)

1. El formulario genera un `idempotency_key` (UUID) al abrirse. React Hook Form y Zod validan el formato en el navegador.
2. La Server Action vuelve a validar con el mismo esquema Zod y llama `rpc('record_payment', {...})` con la sesión del usuario.
3. La función SQL, en una sola transacción:
   1. comprueba la clave de idempotencia;
   2. ejecuta `require_permission(business_id, 'payments.record')`;
   3. bloquea las facturas afectadas con `for update`;
   4. valida negocio, moneda, saldos y fecha;
   5. inserta el pago y las asignaciones;
   6. escribe la auditoría (trigger);
   7. guarda el resultado de la idempotencia;
   8. devuelve el estado resultante.
4. La acción invalida las etiquetas de caché afectadas (`invoices:<id>`, `dashboard:<business>`) y devuelve el resultado o un error en español.
5. La UI muestra el éxito y el nuevo saldo, que vienen del servidor.

Los errores de negocio se lanzan en SQL con un `SQLSTATE` propio (`P0001`) y un mensaje en español listo para mostrar. Los errores de restricción (`23xxx`) se traducen a un mensaje genérico y se registran en el log sin datos sensibles.

## 4. Estructura de carpetas

```
src/
  app/
    (auth)/login, invitacion/[token], recuperar, restablecer
    (app)/overview
    (app)/businesses/[slug]/{settings,services,taxes,methods,categories}
    (app)/invoices/{new,[id],[id]/edit}
    (app)/clients/{new,[id]}
    (app)/payments/{new,[id],reconcile}
    (app)/expenses/{new,[id],vendors,recurring}
    (app)/analytics/[report]
    (app)/settings/{profile,organization,members,currencies,audit,import}
    portal/{,invoices/[id]}
    i/[token]                 enlace público de solo lectura
    api/{documents,exports,cron}/...
  components/{ui,layout,charts,tables,forms,feedback}/
  modules/{auth,organizations,businesses,clients,services,invoices,payments,
           expenses,currencies,analytics,documents,portal,audit}/
  lib/{supabase,permissions,money,dates,validation,exports}/
  server/{actions,queries,services}/
  hooks/  types/  styles/
supabase/
  migrations/                 versionadas, nunca se editan una vez aplicadas
  seed/                       datos de desarrollo ficticios, separados de producción
  tests/                      pruebas SQL (PGlite)
docs/
tests/e2e/                    Playwright
```

Los tipos de la base se generan con `supabase gen types` (o con el conector de Supabase) en `src/types/database.ts`. Nunca se escriben a mano.

## 5. Entornos

| Entorno | Base | Uso |
|---|---|---|
| Local | PGlite con las migraciones y `supabase/seed/dev.sql` (ficticio) | Desarrollo y pruebas automáticas |
| Staging | Proyecto de Supabase nuevo, rama `preview` de Vercel | Pruebas de aislamiento reales, revisión del Owner |
| Producción | Proyecto de Supabase de producción (P1 y P5) | Uso real tras el corte de la Fase 10 |

Variables (`.env.example`, sin valores):
- `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: públicas por diseño.
- `SUPABASE_SECRET_KEY`: solo servidor.
- `FX_PROVIDER_URL` y `FX_PROVIDER_KEY` (Fase 6).
- `CRON_SECRET`.
- `RESEND_API_KEY` y `EMAIL_FROM`: envío de facturas por correo, solo servidor (D-094).

## 6. Caché y rendimiento

- Lecturas en Server Components. TanStack Query solo en tablas con filtros y paginación del lado del cliente sobre endpoints paginados en el servidor.
- Invalidación por etiquetas después de cada operación financiera. Nunca se mezclan en caché datos de dos usuarios: las lecturas dependen de la sesión y no usan caché compartida.
- Gráficos alimentados por funciones de agregado (`get_dashboard_metrics`, `get_cashflow_series`), nunca por listas de transacciones.
- Paginación por cursor (`issue_date, id`) en el servidor. Índices de `DATABASE.md` §6.
- Gráficos en SVG propio, sin librería (D-096). Carga diferida del exportador PDF y de los editores grandes.
- Metas medidas con `useReportWebVitals` y Vercel Speed Insights: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Son objetivos, no garantías.

## 7. Documentos

Al emitir, `issue_invoice()` guarda en `invoice_snapshots` un JSON inmutable con el emisor, el cliente, las líneas, los totales, los impuestos y la marca del negocio. Todo documento (web, PDF, PNG, portal, enlace público) se dibuja desde ese snapshot, nunca desde las tablas vivas. Los archivos generados van a `documents/<org>/<business>/<invoice>/<version>.pdf`, con su SHA-256 en `document_versions`. Detalle técnico del render en D-014.

## 8. Tareas programadas

Una, con Vercel Cron y ruta protegida por `CRON_SECRET`: `/api/cron/rates`, que completa cada día las tasas que faltan (D-075). Previstas sin fecha: recordatorios de vencimiento y borradores recurrentes.

Toda tarea es idempotente y deja registro. Ninguna envía correos ni crea movimientos reales sin configuración y consentimiento.

## 9. PWA y móvil

Manifest, iconos y un service worker que solo guarda la página «Sin conexión» (D-063). La app iOS (`mobile/`) abre esta misma web y adapta archivos, enlaces y márgenes (D-070, D-071). Guía: [`IOS.md`](IOS.md).

## 10. Seguridad (resumen; detalle en `PERMISSIONS.md`)

- RLS en todas las tablas expuestas. Una prueba automática falla si alguna tabla de `public` no tiene RLS.
- Funciones con `search_path = ''`. `execute` revocado a `public` y `anon` por defecto. Una prueba lista las funciones que puede ejecutar `anon`: solo `public_invoice_by_token`.
- Registro público desactivado: altas solo por invitación con token con hash y caducidad.
- Cabeceras: CSP con nonce, `X-Content-Type-Options`, `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin` (y `no-referrer` en `/i/*`).
- Límite de peticiones en el inicio de sesión (el de Supabase Auth), el enlace público y las exportaciones. Implementación propuesta: una tabla de contadores en Postgres, sin servicios extra.
- Archivos: lista de tipos permitidos (PDF, PNG, JPG, WebP), 10 MB como máximo, comprobación de la firma del archivo y nombre aleatorio.
- No se guardan datos de tarjetas ni credenciales de pago.

## 11. Registro de ADR

Las decisiones de arquitectura están en `DECISIONS.md` (de D-001 en adelante; índice por tema en `development/TECHNICAL_DECISIONS.md`). Cada decisión nueva se añade allí con fecha y estado.
