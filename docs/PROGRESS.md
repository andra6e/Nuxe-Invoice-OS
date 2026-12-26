# Progreso

> El estado por fase está en [`development/DEVELOPMENT_LOG.md`](development/DEVELOPMENT_LOG.md); este documento conserva el detalle histórico.

## Fases 4 y 5 (2026-12-26)

El estado oficial por fase está en [`development/DEVELOPMENT_LOG.md`](development/DEVELOPMENT_LOG.md); el detalle, en las fichas [PHASE_04](development/phases/PHASE_04.md) y [PHASE_05](development/phases/PHASE_05.md).

### Resultados reales (2026-12-26)
| Comprobación | Resultado |
|---|---|
| `npm run lint`, `npm run typecheck`, `npx prettier --check .` | ✅ |
| `npm test` | ✅ 14 archivos, **202 pruebas** (24 de cobros, 18 de gastos y 13 unitarias nuevas) |
| `npm run build` | ✅ incluye `/payments/*`, `/expenses/*` y `/receipts/*` |
| `npm run check:bundle` | ✅ sin secretos en `.next/static` |
| Staging | Migraciones 1 a 8 aplicadas; huella de esquema idéntica a la local; asesor de seguridad solo con avisos aceptados |
| Navegador real contra staging | Flujos de Facturas, Pagos y Gastos de punta a punta, Finance Manager y móvil 390 px, sin errores de consola. Datos de QA borrados al terminar |

### Qué quedó hecho
- **Pagos (Fase 4):** registrar cobros desde Pagos o desde la factura, repartirlos entre facturas del mismo cliente, cobros en otra moneda con tasa registrada o manual, saldo a favor y Conciliación, revertir asignaciones y anular cobros con motivo, comisiones como gasto, comprobantes privados, métodos de cobro por negocio.
- **Gastos (Fase 5):** gastos con categoría, tipo de costo, proveedor y cliente; pagos parciales o totales (nunca por encima del gasto); devengado frente a pagado; proveedores; categorías; recurrencias que generan gastos «Por revisar» sin pagos.
- **Fase 3 cerrada en staging:** migración aplicada, emisión, PDF/PNG, enlace público, anulación, agencia con dos clientes finales y emisión simultánea verificados en el navegador.

### Pendiente
- Aprobación del Owner de las Fases 1 a 5.
- PNG en Vercel (el PDF ya está comprobado en producción).
- `/graphify . --update` para los documentos cambiados (sin Gemini).

## Fase 2 · entregada, pendiente de aprobación

El estado oficial por fase y los criterios pendientes están en [`development/DEVELOPMENT_LOG.md`](development/DEVELOPMENT_LOG.md).

### Fase 2: qué quedó hecho
**Base de datos** (migraciones `20261226000004_clients_services` y `20261226000005_service_price_guard`, aplicadas en staging)
- Tablas `clients` (por organización), `business_clients`, `agency_clients` y `services`, con RLS, auditoría y `updated_at`.
- Un cliente que trabaja con dos negocios es **una sola ficha** con dos vínculos (D-005).
- Nombre único por organización, sin distinguir mayúsculas ni espacios de los extremos (índice único).
- Agencias: un trigger exige que la agencia sea de tipo agencia y que el cliente final no lo sea. Otro trigger impide cambiar el tipo si rompe vínculos existentes. El mismo cliente final puede estar con varias agencias sin duplicarse.
- Lectura directa limitada a columnas básicas (nombre, tipo, estado). El correo, el teléfono, las notas y los precios solo salen por funciones que comprueban `clients.read` y `services.read` (D-037).
- RPC nuevas:
  - clientes: `list_clients` (búsqueda, filtros y paginación en la base), `get_client`, `save_client` y `set_agency_link`;
  - servicios: `list_services` y `save_service`.
- Catálogo inicial del §4.2 en cada negocio, actual y futuro: 11 servicios **sin precio** y en la moneda base del negocio (D-038).

**Interfaz**
- `/clients`:
  - búsqueda con espera y filtros por tipo, estado y orden, todo en la URL;
  - paginación de 10, 25 o 50;
  - alta con aviso de nombres parecidos;
  - el selector de alcance filtra por negocio.
- `/clients/[id]`: ficha completa o básica según el rol, edición, archivo, clientes finales de la agencia (vincular uno existente, crear uno nuevo, desactivar o reactivar) y agencias del cliente final. El historial queda vacío hasta la Fase 3.
- `/services`: catálogo por negocio con búsqueda y categoría, precio sugerido opcional en cualquier moneda activa, alta, edición y activación.
- Menú: Clientes y Servicios. En móvil la barra inferior queda en 5 destinos; Equipo y Monedas siguen en Ajustes.

### Resultados reales de la Fase 2 (2026-12-25)
| Comprobación | Resultado |
|---|---|
| `npm run lint` | ✅ sin avisos |
| `npm run typecheck` | ✅ |
| `npm test` | ✅ 9 archivos, **112 pruebas** (28 nuevas de base de datos en `tests/db/clients-services.test.ts` y 7 de esquemas y navegación) |
| `npm run build` | ✅ 20 rutas |
| `npm run check:bundle` | ✅ sin secretos en `.next/static` |
| Asesor de seguridad de Supabase | Solo los avisos ya aceptados en D-033 (ahora 16 RPC) |

**Prueba de punta a punta** (Chrome sin ventana contra `next start`, con una organización QA temporal que después se borró por completo, cuentas incluidas):
- Owner:
  - crea dos negocios;
  - el alta vacía muestra los errores de nombre y negocio;
  - cliente compartido en los dos negocios con correo, teléfono, país y RTN;
  - aviso de nombre parecido y rechazo de « acme qa STUDIO » por la base;
  - agencia con un cliente final existente y uno nuevo, desactivación de un vínculo;
  - cambio de tipo bloqueado con mensaje claro.
- Lista con 33 clientes:
  - paginación 1–25 y 26–33, o 31–33 con 10 por página;
  - búsqueda «lote qa 1» → 10 resultados; búsqueda por correo; `%` buscado como texto literal;
  - filtro de personas → 11; parámetros raros en la URL → lista normal;
  - id inexistente o inválido → 404.
- Servicios: 11 iniciales sin precio, coma decimal rechazada, Reel a $150.00, servicio nuevo en L 2,500.00 y otro negocio sin ese servicio.
- **Invitación aceptada con cuenta nueva** (usa la clave secreta): Team Member de QA Uno.
- El Team Member:
  - ve los clientes sin correos y no puede buscar por correo;
  - tiene la ficha en modo «Solo nombre y tipo», sin notas ni Editar;
  - solo ve sus negocios;
  - ve los servicios sin precios ni altas;
  - si pide otro negocio por la URL, la página cae en el suyo.
- Móvil (390 px): sin desbordamiento en clientes, ficha y servicios.
- Sin errores de consola en ninguno de los tres navegadores.

**Fallos encontrados y corregidos**
1. El país se convertía a `char(2)` antes de validarse: «HON» devolvía un error técnico. Ahora se valida primero.
2. Un usuario que pudiera editar servicios sin ver precios habría borrado el precio al guardar. Ahora el formulario no envía precios en ese caso y la base rechaza cualquier cambio de precio sin `services.read` (migración 5, con prueba).
3. Los filtros en móvil ocupaban dos filas desparejas y una etiqueta se cortaba.

### Pendiente de la Fase 2
- Quitar un cliente de un negocio se permite mientras quede vinculado a otro. Desde la Fase 3 se bloqueará si ese negocio tiene facturas del cliente.
- La ficha no tiene todavía un enlace «ver en la lista» para los clientes finales de una agencia (el filtro `?agencia=` ya existe).

---

## Fase 1 · Foundation (entregada el 2026-12-25)

### Fase 1: qué quedó hecho
**Base de datos** (proyecto Supabase de staging `sistema-financiero-2027`, `jlqctjraeqcwgmxfrtfr`, plan gratuito, us-east-1)
- Tres migraciones aplicadas: `foundation`, `access` y `api`. Incluyen organizaciones, perfiles, roles y permisos, membresías, negocios, miembros por negocio, invitaciones, monedas (USD, HNL, EUR y MXN), tasas de cambio, auditoría, idempotencia y límite de frecuencia.
- RLS en las 12 tablas. Toda escritura pasa por funciones RPC `SECURITY DEFINER` que comprueban el permiso (D-003). `anon` no ejecuta ninguna función ni tiene privilegios sobre tablas.
- Tipos generados en `src/types/database.ts`.

**Aplicación** (Next.js 16.5 · React 19.3 · Tailwind 4 · Supabase SSR)
- Sesión con cookies, refrescada en `src/proxy.ts`. Rutas públicas: `/login`, `/recuperar`, `/auth/*` e `/invitacion/*`.
- Pantallas:
  - Entrar y recuperar contraseña.
  - Crear contraseña nueva.
  - Aceptar invitación (cuenta nueva o existente).
  - «Sin acceso».
  - Resumen con estados vacíos honestos y checklist de puesta en marcha.
  - Negocios: lista, alta con clave de idempotencia y ajustes con métodos de pago.
  - Ajustes: Perfil (con tema y contraseña), Organización, Equipo (invitar, revocar y editar acceso o suspender) y Monedas y tasas (registrar y corregir sin editar).
- Interfaz según la imagen de referencia:
  - Sidebar de iconos con indicador animado.
  - Selector de negocio y vista consolidada.
  - Paleta de búsqueda con Ctrl/⌘+K.
  - Navegación inferior en móvil y diálogos como hoja inferior.
  - Tema oscuro, claro y del sistema.
  - Transición de ruta con `ViewTransition`, respetando `prefers-reduced-motion`.
- Solo aparecen las rutas que existen y que el rol puede abrir, sin botones decorativos.

**Calidad**
- `scripts/check-bundle.mjs` falla si una clave secreta aparece en `.next/static`.
- CI de GitHub Actions en `.github/workflows/ci.yml`: lint, typecheck, test, build y check:bundle. Correrá cuando el repositorio tenga remoto.

### Resultados reales (2026-12-25, después del último cambio)
| Comando | Resultado |
|---|---|
| `npm run lint` | 0 errores, 0 avisos |
| `npm run typecheck` | 0 errores |
| `npm test` | **76 de 76** pruebas en 7 archivos (50 de base de datos con PGlite y 26 unitarias) |
| `npm run build` | Correcto. 17 rutas, todas dinámicas salvo `icon.svg` |
| `npm run check:bundle` | Sin secretos en 39 archivos de `.next/static` |

**Prueba de mutación de la seguridad.** Abrir la política de `businesses`, dar `me()` a `anon` y permitir `insert` en `audit_logs` hace fallar 9 pruebas.

**Prueba de punta a punta en staging** (Chrome sin interfaz contra `next start`, cuenta y organización QA temporales):
- Pasos que pasaron:
  - Redirección sin sesión y error genérico con credenciales malas.
  - Alta de dos negocios. El prefijo duplicado lo rechaza la base y el mensaje se ve.
  - Métodos de pago.
  - Tasa con coma decimal rechazada, y luego registro y corrección (la anterior queda «Sustituida»).
  - Paleta hacia Equipo.
  - Invitación creada (token de 43 caracteres) y revocada.
  - Cambio a tema claro.
  - 404 en un negocio inexistente.
- A 390 px: sin desbordamiento horizontal en ninguna pantalla.
- Consola del navegador sin errores.
- Al terminar se borraron la cuenta, la organización y su auditoría: staging quedó con 0 filas y los triggers de auditoría reactivados.

**Errores encontrados y corregidos en esta fase**
1. El formulario de alta no hacía nada: el servidor rechazaba los `null` que entrega react-hook-form y el aviso se ocultaba. Ahora todos los esquemas aceptan su propia salida (con prueba de regresión) y un error de un campo oculto siempre se muestra.
2. `/loginx` contaba como ruta pública por coincidir con el prefijo. Ahora se compara la ruta exacta (con prueba).
3. Los importes en HNL salían con espacio duro. Se unificó el formato a «L 1,234.50».
4. Contraste: el texto secundario, el botón principal y cuatro colores del tema claro no llegaban a WCAG AA. Se ajustaron (`DESIGN_SYSTEM.md` §2).

### Pendiente o no verificado
- ✅ **Aceptar una invitación en staging**: probado de punta a punta en la Fase 2, con cuenta nueva creada por el servidor.
- **Recuperar contraseña por correo**: no se probó de punta a punta. El SMTP gratuito de Supabase solo envía a los correos del equipo del proyecto y tiene un límite bajo por hora.
- **Playwright**: no se instaló todavía. La prueba de punta a punta de esta fase se hizo con un script CDP local; las pruebas automatizadas de Playwright quedan para la Fase 3, cuando haya flujos de dinero.
- **Semilla de desarrollo** con un usuario por rol: las pruebas de base de datos la crean en PGlite. En staging no se dejó ninguna para no mezclar datos.
- No hay commits: el repositorio no tiene remoto y no se pidió hacerlos.

### Puesta en marcha con el Owner (2026-12-25)
- ✅ Cuenta de propietario creada en Supabase Auth y confirmada.
- ✅ Organización «Nuxe» creada con `bootstrap_owner`: consolidación en USD, zona `America/Tegucigalpa`, base de ingresos por período de servicio. El nombre se cambia en Ajustes › Organización.
- ✅ Negocios creados a nombre del Owner, con auditoría: **Nuxe Productions** (`INV`, USD) y **Estrategia de Contenido** (`EC`, USD). Verificado con `me()`: rol owner y 36 permisos en cada negocio.
- ✅ Registro público desactivado y contraseña mínima de 10 caracteres (lo hizo el Owner; no se pudo comprobar desde aquí).
- ✅ P3 y P4 respondidas y documentadas (D-027 y D-006, `FINANCIAL_RULES.md` §5).
- ⚠️ **Clave secreta:**
  - Se había pegado en `.env.example`, archivo que se sube al repositorio. No hubo ningún commit, así que no salió de esta máquina.
  - Se movió a `.env.local` y `.env.example` quedó vacío. Una prueba nueva (`tests/unit/env-example.test.ts`) falla si vuelve a pasar.
  - Los dos primeros intentos devolvían **401 «Invalid API key»**: el segundo resultó ser la clave del proyecto v1.
  - ✅ El tercer intento es la clave correcta del proyecto nuevo (200), guardada solo en `.env.local`. Volvió a aparecer en `.env.example` y se vació de nuevo.

### Lo que falta del Owner
1. Completar los datos de emisor de cada negocio (razón social, RTN, dirección y métodos de pago) en Negocios › Configurar.

### Siguientes pasos
1. Revisión de la Fase 2 por el Owner, y precios sugeridos de los servicios si quiere tenerlos.
2. Despliegue en Vercel, plan gratuito: hecho el 2026-12-26.
3. Fase 3 · Facturación.
