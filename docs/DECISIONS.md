# Decisiones y supuestos

Cada decisión tiene un estado:

- **Adoptada**: decisión menor o técnica, tomada con la opción segura.
- **Propuesta**: requiere la confirmación del Owner antes de la fase que la usa.
- **Pendiente**: afecta dinero, permisos, privacidad o estructura. Sin respuesta no se implementa.

Las preguntas abiertas están al final (P1 a P6).

---

## D-001 · Sistema nuevo, separado de la v1 · Adoptada (confirmada por el Owner, 2026-12-25)
El esquema de la v1 no admite multi-negocio, asignaciones de pago, tasas históricas ni gasto devengado (diagnóstico de la Fase 0, documento privado). El sistema nuevo se construye en esta carpeta, con un proyecto de Supabase nuevo. La v1 sigue en servicio hasta el corte (Fase 10). Sus datos se importan con conciliación, sin modificar ni borrar la v1. Se descarta migrar el esquema de producción sobre la marcha porque cambia claves y reglas de saldo con 111 facturas reales dentro.

## D-002 · Stack · Adoptada
Next.js 16 (App Router) + React 19 + TypeScript estricto; Tailwind CSS 4 + shadcn/ui con estilos propios; Motion; Recharts; TanStack Table y TanStack Query; React Hook Form + Zod; Supabase (Postgres, Auth, Storage); Vercel. No hay backend aparte: la lógica crítica vive en funciones SQL transaccionales y en Server Actions. Next.js 16 cambia APIs: antes de escribir cada módulo se lee `node_modules/next/dist/docs/`.

## D-003 · Escrituras financieras solo por funciones SQL · Adoptada
`authenticated` no tiene `insert`, `update` ni `delete` sobre las tablas financieras. Toda escritura pasa por funciones del esquema `public` (expuestas como RPC) con `SECURITY DEFINER` y `search_path = ''`. Cada función comprueba primero el permiso con `private.require_permission(business_id, permiso)`, recalcula importes y escribe la auditoría. Los ayudantes viven en `private`, que no se expone en la API. Motivo: con varios roles, una política RLS de escritura no basta para impedir que alguien inserte un pago saltándose la validación del saldo.

## D-004 · Lecturas con RLS · Adoptada
Las tablas tienen RLS de `select` por organización, negocio y relación cliente-usuario. Las vistas usan `security_invoker = on`. Los agregados del dashboard salen de funciones `stable` que respetan las mismas reglas. El portal no lee tablas: usa funciones `portal_*` que devuelven una lista cerrada de campos.

## D-005 · Clientes a nivel de organización · Adoptada
Un cliente (persona, empresa o agencia) existe una sola vez por organización. `business_clients` lo vincula con los negocios que trabajan con él. Así una agencia puede ser cliente de los dos negocios sin duplicarse, y un Finance Manager del negocio A no ve los clientes que solo tiene B. Esto concilia las dos indicaciones del prompt («Business tiene muchos clients» y `clients.organization_id`).

## D-006 · Numeración de facturas · Adoptada (prefijos decididos en P4)
- El número se asigna **al emitir**, no al crear el borrador. Un borrador eliminado no deja huecos ni números reutilizables.
- Secuencia por negocio (`invoice_sequences`), con bloqueo de fila dentro de la transacción de emisión.
- `unique (business_id, invoice_number)`. Una factura anulada conserva su número y el número no vuelve a usarse.
- Formato: `<prefijo>-<número con al menos 3 dígitos>`.
- **Prefijos (Owner, 2026-12-25):**
  - **Nuxe Productions** sigue con `INV-` sin reiniciar. Al 2026-12-25 el último número de la v1 es **INV-176** (111 facturas, todas en formato `INV-###`). La v1 sigue en uso, así que la secuencia arrancará en el último número que tenga la v1 al momento del corte (Fase 10), más uno.
  - **Estrategia de Contenido** usa `EC-` y empieza en `EC-001`.
  - Los dos negocios están creados en staging con moneda base USD.

## D-007 · Dinero y cantidades · Adoptada
- Importes en `numeric(18,4)`, redondeados por las funciones a los decimales de la moneda (`currencies.decimal_places`: 2 en USD, HNL, EUR y MXN). Un `check` impide guardar más decimales de los que admite la moneda.
- Cantidades en `numeric(12,3)`. Tasas en `numeric(20,10)`.
- Redondeo: `round()` de Postgres sobre `numeric` (mitad lejos de cero), por línea y luego por impuesto. Nunca `float` ni `real`. En TypeScript el dinero viaja como `string` y se formatea con `Intl.NumberFormat`. En el navegador no se hacen cálculos autoritativos, solo una vista previa marcada como tal.

## D-008 · Fechas · Adoptada
- Fechas de negocio (emisión, vencimiento, período de servicio, cobro, gasto, desembolso) en `date`. Instantes (creado, emitido, anulado) en `timestamptz`.
- «Hoy» se calcula en la zona de la organización (`organizations.timezone`, por defecto `America/Tegucigalpa`), nunca en la del servidor.
- No se permiten cobros ni desembolsos con fecha futura.

## D-009 · Multidivisa desde la Fase 1 · Adoptada
Los cobros en HNL de facturas en USD son del día a día. Por eso las tablas `currencies` y `exchange_rates` existen desde la Fase 1, y `payment_allocations` guarda las dos cantidades: lo que se toma del pago (en su moneda) y lo que se aplica a la factura (en la suya), con la tasa usada. Si las monedas coinciden, las dos cantidades deben ser iguales. Si no coinciden, la tasa es obligatoria y queda guardada. El proveedor automático, la sobrescritura y la consolidación completa llegan en la Fase 6. Hasta entonces, la tasa la escribe un usuario autorizado y queda registrada como `manual`.

## D-010 · Estados de factura · Adoptada
Se guarda solo `draft | issued | void`. Lo que se muestra se deriva del saldo y las fechas: Borrador, Pendiente, Parcial, Pagada, Vencida (que puede combinarse con Parcial) y Anulada. Las reglas están en `FINANCIAL_RULES.md` §3.

## D-011 · Anular en vez de borrar · Adoptada
Facturas emitidas, pagos confirmados, asignaciones y gastos con desembolsos no se borran: se anulan con motivo obligatorio, usuario y fecha, y queda auditoría. Un borrador de factura sí puede eliminarse porque no es un documento emitido; aun así, la eliminación queda en `audit_logs`.

## D-012 · Planes gratuitos y backups · Adoptada (Owner, 2026-12-25)
Se usan los planes gratuitos de Vercel (Hobby) y Supabase (Free). Proyecto nuevo: `sistema-financiero-2027` (`jlqctjraeqcwgmxfrtfr`, us-east-1), creado el 2026-12-25. El plan gratuito no ofrece backups descargables ni PITR, y pausa el proyecto tras una semana sin actividad. Por eso: volcados `pg_dump` periódicos guardados fuera de Supabase, restauración de prueba documentada en la Fase 9 y aviso en la guía de que un proyecto pausado debe reactivarse desde el panel.

## D-013 · Pruebas · Adoptada
- Vitest para unidades y para la base: PGlite con las migraciones reales y los roles de Supabase simulados, el mismo patrón que tiene la v1 con 32 pruebas en verde.
- Playwright para los flujos de extremo a extremo.
- Antes de cada publicación, la suite de aislamiento se ejecuta también contra el proyecto de staging en Supabase.
- `lint`, `typecheck`, `test` y `build` al cerrar cada fase, con los resultados reales en `PROGRESS.md`.

## D-014 · PDF y PNG · Adoptada en local (Fase 3); pendiente en Vercel
Una sola plantilla HTML de la factura, renderizada desde el snapshot: la vista web, el PDF y el PNG salen del mismo origen y no se separan con el tiempo. Opción principal: Chromium sin servidor (`puppeteer-core` + `@sparticuz/chromium`) en una función de Vercel. Alternativa si el tamaño o el arranque en frío no cumplen: `@react-pdf/renderer` para el PDF y `satori` para el PNG, con una prueba de igualdad visual. Los archivos generados se guardan en Storage privado con su hash. La v1 tiene además una plantilla Word (`plantillas/factura.docx`); seguir exportando a Word queda como pregunta menor para la Fase 3.

Prueba técnica (2026-12-25): `puppeteer-core` + `@sparticuz/chromium` genera PDF y PNG desde la misma plantilla; verificado en local con el Chrome instalado. Falta comprobar tamaño y arranque en frío en Vercel. Un borrador o una anulada se generan al momento con marca de agua; el primer archivo de una emitida se guarda y se reutiliza. La exportación a Word no se hace.

## D-015 · RBAC · Adoptada
Hay un catálogo de permisos (`permissions`), cuatro roles de sistema (`roles`) y sus asignaciones (`role_permissions`), sembrados por migración. En el MVP no se crean roles a medida. Owner tiene alcance de organización. Finance Manager y Team Member tienen alcance por negocio (`business_members`). Client Viewer tiene alcance por cliente (`client_users`). La matriz está en `PERMISSIONS.md`.

## D-016 · Acciones sensibles solo para el Owner por defecto · Adoptada
Anular facturas o pagos, gestionar miembros, cambiar la secuencia de numeración y ver la auditoría son acciones solo del Owner. El Owner puede conceder a un Finance Manager, de forma explícita, el permiso de anular. Es la opción segura mientras no se decida otra cosa.

## D-017 · Pago que excede el saldo · Adoptada
Nunca se aplica más que el saldo de una factura. Lo que sobra queda como importe **no asignado** del pago: es un crédito a favor del cliente, visible en Conciliación, y puede asignarse después a otra factura del mismo negocio. No se crean saldos negativos.

## D-018 · Enlaces públicos · Adoptada
El token tiene 32 bytes aleatorios (`gen_random_bytes`) en base64url. En la base solo se guarda su SHA-256. El enlace caduca a los 30 días por defecto (configurable), es revocable y registra el último acceso. El token se muestra una sola vez: para volver a compartir se genera uno nuevo. Solo abre facturas emitidas y no anuladas. Cabeceras `Referrer-Policy: no-referrer` y `X-Robots-Tag: noindex`. Hay límite de peticiones por IP.

## D-019 · Dirección visual · Adoptada (imagen de referencia recibida, 2026-12-25)
Se sigue el prompt maestro: dark-first en grafito, acento turquesa para los ingresos y la acción principal, ámbar para los gastos y las alertas, violeta y azul para las categorías, y modo claro completo. Con lo aprendido de las versiones rechazadas de la v1 (por «verse muy IA», por brillos y por paneles muy redondeados): nada de glow, cristal ni degradados en superficies; radio máximo de 10 px; bordes finos en lugar de sombras; el color se usa para dar significado, no como decoración. La imagen `docs/referencia/dashboard-referencia.png` es la referencia principal de composición, jerarquía y estilo: tarjetas KPI con barra de franjas e icono en recuadro, un leve tinte punteado de color en la esquina de cada tarjeta, líneas con área degradada, donut grueso y botón principal azul cian. Cuando la imagen y estas reglas chocan, gana la imagen: los radios son los suyos (14–16 px en paneles) y los tintes se mantienen sutiles.

## D-020 · Iconos · Adoptada
Lucide en todo el producto, con trazo de 1.5 px y tamaños de 16 y 20 px. Sin emojis como iconos.

## D-021 · Idempotencia · Adoptada
Toda operación que crea dinero (emitir, registrar un pago, asignar, desembolsar, anular) recibe un `idempotency_key` (UUID generado en el cliente al abrir el formulario). La tabla `private.idempotency_keys` guarda usuario, operación, hash de la petición y resultado. Con la misma clave y la misma petición se devuelve el resultado original. Con la misma clave y otra petición se rechaza.

## D-022 · Auditoría · Adoptada
Triggers en las tablas financieras y administrativas escriben en `audit_logs` la acción, el actor, la entidad, los valores anteriores y nuevos, el motivo y el `request_id`. `audit_logs` es solo de inserción: nadie tiene permiso de `update` ni `delete`, tampoco el Owner desde la app.

## D-023 · Impuestos · Adoptada
Tasas de impuesto configurables por negocio (`tax_rates`), 0 por defecto, como hoy en la v1. La factura guarda el nombre y el porcentaje usados. La app no declara cumplimiento fiscal hondureño: un aviso en Ajustes indica que debe revisarlo un profesional antes del uso oficial.

## D-024 · PWA y datos sin conexión · Adoptada
Manifest y service worker. Solo se guardan en caché los recursos estáticos. Los datos financieros siempre van a la red (`network-only`). Al cerrar sesión se vacían las cachés y el almacenamiento del cliente. Sin modo sin conexión para datos en el MVP.

## D-025 · Idioma · Adoptada
Interfaz, mensajes de error y documentación en español. Tablas, columnas y código en inglés, como en el modelo del prompt maestro. Formato de números y fechas según `profiles.locale` (por defecto `es-HN`). Lenguaje contable neutro: cobro, saldo, emitida, resultado operativo.

## D-026 · Estructura de carpetas · Adoptada
La del §6.1 del prompt maestro (`src/app`, `src/modules`, `src/server`, `supabase/migrations`, etc.), detallada en `ARCHITECTURE.md` §4.

## D-027 · Reconocimiento de ingresos y bases de reporte · Adoptada (Owner, 2026-12-25)
- La base principal es el **período de servicio**: la factura cuenta como producción en el mes en que termina su período, y si no tiene período, en el mes de su fecha de emisión.
- La fecha de emisión y la fecha de cada pago se guardan y se reportan aparte.
- Habrá tres vistas que nunca se mezclan: **período de servicio** (producción), **facturación emitida** y **flujo de caja** (dinero recibido, por fecha de cada pago). Detalle en `FINANCIAL_RULES.md` §5.

## D-028 · Finanzas personales · Adoptada (Owner, 2026-12-25)
El sistema nuevo es aparte: no incluye finanzas personales. Siguen en la v1.

## D-029 · Team Member · Adoptada
Por defecto ve, en sus negocios asignados, los clientes (solo nombre y tipo), el catálogo de servicios sin precios y una vista de entregables: líneas de factura con servicio, cantidad, cliente final y enlace de Drive, **sin importes**. No ve pagos, gastos, saldos, márgenes ni analítica.

## D-032 · Monedas · Adoptada (Owner, 2026-12-25)
El USD es la moneda principal: moneda de consolidación de la organización y moneda base de los dos negocios. El HNL (lempira) está activo para facturas, cobros y gastos. EUR y MXN se siembran activos, como pide el prompt, y pueden desactivarse en Ajustes.

## D-030 · Gastos sin moneda cruzada en el MVP · Adoptada
Un desembolso va en la moneda del gasto. Pagar un gasto en otra moneda queda para la Fase 6, con la misma estructura de tasa explícita que las asignaciones de pago.

## D-031 · Comisiones de cobro · Adoptada (Fase 4)
Cuando PayPal o Binance descuentan una comisión, el pago se registra por el importe bruto aplicado a la factura y la comisión se registra como gasto vinculado al pago (`expenses.related_payment_id`). Así la factura queda saldada y el costo aparece en los márgenes.
- La comisión usa la categoría del sistema `payment_fees` («Comisiones de cobro»), va en la moneda del cobro y con su fecha, y puede marcarse como pagada en el acto (desembolso con el mismo método).
- Se registra desde el detalle del cobro («Registrar comisión»). Su categoría y su moneda no se cambian después.

## D-033 · Avisos del asesor de seguridad de Supabase · Aceptados (Fase 1)
El asesor de seguridad del proyecto nuevo da dos tipos de aviso, los dos intencionales:
- **INFO `rls_enabled_no_policy` en `invitations`.** La tabla tiene RLS y ninguna política a propósito: nadie la lee con la sesión del navegador. Se crea, revoca y acepta solo por RPC, y la vista previa usa la clave secreta en el servidor.
- **WARN `SECURITY DEFINER` ejecutable por `authenticated`** en las funciones RPC (10 en la Fase 1 y 16 desde la Fase 2). Es el diseño de D-003: toda escritura pasa por estas funciones. Cada una fija `search_path = ''` y comprueba la sesión y el permiso en su primera línea. Una prueba (`tests/db/security.test.ts`) fija la lista exacta de funciones ejecutables (hoy 23: 16 RPC y 7 ayudantes de RLS) y falla si aparece otra.

`anon` no puede ejecutar ninguna función ni tiene privilegios sobre tablas, y esto también está probado.

## D-034 · Aceptación de invitaciones · Adoptada (Fase 1)
- La persona invitada abre `/invitacion/<token>`. El servidor consulta la vista previa con la clave secreta (`invitation_preview` solo la ejecuta `service_role`).
- **Si no tiene cuenta**, se crea con `auth.admin.createUser`, usando **el correo guardado en la invitación**, nunca uno enviado por el navegador. Después se inicia sesión y se llama a `accept_invitation`, que vuelve a comprobar que el correo coincida.
- **Si ya tiene cuenta**, entra con su contraseña y acepta.
- El token solo se muestra una vez al crearlo, porque en la base queda únicamente su SHA-256. La página responde `noindex` y `Referrer-Policy: no-referrer`.

## D-035 · Desviaciones de la referencia visual por accesibilidad · Adoptada (Fase 1)
- El botón principal de la referencia (azul claro con texto blanco) tenía un contraste de 2.5:1. Se oscureció el degradado a `#1A76AD → #176AA0` (4.9:1 o más).
- El texto terciario y cuatro colores del tema claro se ajustaron para llegar a WCAG AA (4.5:1 en texto). Los valores medidos están en `DESIGN_SYSTEM.md` §2.
- El resto de la referencia se mantiene: paneles grafito, tarjetas KPI con tinte y trama de puntos, medidores de rayas, radios de 16 px y acento turquesa.

## D-036 · Dashboard sin datos inventados · Adoptada (Fase 1)
Hasta que existan facturas, pagos y gastos (Fases 3 a 5), el Resumen muestra:
- la estructura de la referencia con `—` y mensajes de estado vacío;
- ninguna serie, porcentaje ni comparación simulada;
- ningún control sin efecto (rangos 5D/1M…, Exportar, Compartir), que se agregan con la Fase 7.

Para el Owner aparece además una lista de puesta en marcha calculada con datos reales.

---

## Preguntas abiertas

| Id | Pregunta | Por qué bloquea | Recomendación |
|---|---|---|---|
| P1 ✅ Sí, sistema aparte | ¿Se construye el sistema nuevo aparte, con un Supabase nuevo, y la v1 sigue en uso hasta el corte? | Estructura de todo el proyecto y riesgo sobre los datos reales | Sí (D-001) |
| P2 ✅ Fuera del sistema nuevo | ¿Qué pasa con las finanzas personales de la v1? | Alcance, privacidad (no deben verlas Finance Manager ni Team Member) y si la v1 puede apagarse | Mantenerlas en la v1 por ahora y decidir después de la Fase 7 si entran como módulo privado del Owner |
| P3 ✅ Período de servicio, con emisión y caja aparte (D-027) | Para el resultado operativo, ¿una factura cuenta en el mes de su período de servicio o en el de su fecha de emisión? | Cambia las cifras de dinero del dashboard y los reportes | Período de servicio, por la fecha de fin del período, y la fecha de emisión si no hay período |
| P4 ✅ `INV-` continúa y Estrategia usa `EC-` (D-006). Datos de emisor: se completan en Ajustes del negocio | ¿Nuxe Productions sigue con `INV-` desde su último número? ¿Qué prefijo, moneda base y datos de emisor tendrá Estrategia de Contenido? ¿Es la misma persona o empresa que emite? | Numeración legal y documentos emitidos | Nuxe continúa `INV-` sin reiniciar. Estrategia con prefijo propio (por ejemplo `EC-`), en USD |
| P5 ✅ Planes gratuitos | ¿Plan de pago de Supabase para producción o plan gratuito con volcados propios? | Recuperación ante pérdida de datos financieros | Plan de pago en producción (precio vigente por confirmar) y volcados mensuales adicionales fuera de Supabase |
| P6 ✅ Imagen recibida | Adjuntar la imagen de referencia y confirmar el acento turquesa frente a la paleta monocroma aprobada en la v1 | Dirección visual del dashboard | Seguir el prompt maestro (D-019) |

## D-037 · Datos de clientes y precios por columnas · Adoptada (Fase 2)
- `authenticated` solo puede leer directamente las columnas básicas:
  - de `clients`: id, organización, nombre, tipo, estado y fechas;
  - de `services`: todo excepto `default_price` y `currency`.
- La ficha completa y los precios salen solo por `get_client`, `list_clients` y `list_services`. Estas funciones los incluyen únicamente si el usuario tiene `clients.read` o `services.read` en el negocio.
- Así, un Team Member no puede pedir `select email from clients` ni con la API directa (probado).
- La búsqueda por correo o RTN solo cubre las filas cuya ficha completa ve el usuario, para no revelar datos por deducción.
- `save_service` rechaza cambios de precio o moneda de quien no tiene `services.read`.

## D-038 · Catálogo inicial de servicios · Adoptada (Fase 2)
- Cada negocio, los actuales y los que se creen después, empieza con los 11 servicios del §4.2: Reel, TikTok, Short, Podcast, Video largo, Anuncio, Auditoría, Estrategia mensual, Consultoría, Planificación y Asesoría.
- Van **sin precio sugerido** (no se inventan) y en la moneda base del negocio. Unidad y categoría razonables, editables: por ejemplo Consultoría por hora y Asesoría por sesión.
- Cada negocio desactiva lo que no vende; nada se borra.

## D-039 · Clientes finales de agencias · Adoptada (Fase 2)
- Un cliente final es una ficha normal de la organización: no se duplica aunque trabaje con varias agencias.
- Al vincularlo a una agencia, queda también en los negocios de la agencia donde el usuario puede escribir clientes, para que sus facturas lo encuentren.
- Desactivar un vínculo lo conserva en el historial. El tipo de un cliente con vínculos no puede cambiar de agencia a otro tipo, ni al revés (trigger).

## D-040 · Graphify como mapa técnico permanente · Adoptada (Owner, 2026-12-25)
- Graphify (`graphifyy` 0.9.132, extra `sql`) mantiene un grafo del repositorio en `graphify-out/`, configurado para Claude Code solo en este proyecto (`graphify claude install --project`).
- Cada fase termina actualizando el grafo y su ficha en `docs/development/phases/` (protocolo en `docs/development/GRAPHIFY_GUIDE.md`).
- Se versionan `graphify-out/graph.json` y `GRAPH_REPORT.md`; la caché y el resto se regeneran.
- No se usa ningún proveedor externo de IA (ni Gemini) para leer el proyecto: el código se analiza localmente y los documentos, con la sesión de Claude Code.
- El grafo no detecta las llamadas `.rpc()`; ese puente se mantiene a mano en `docs/development/ARCHITECTURE_MAP.md`.

## D-041 · El enlace público solo lo abre el servidor · Adoptada (Fase 3)
`public_invoice_by_token` se concede solo a `service_role`, no a `anon` como decía el diseño inicial. Así la función no se puede llamar desde fuera con la clave publicable, el límite de intentos usa la IP que ve el servidor y `anon` sigue sin ejecutar nada (X02). Coste: el servidor necesita `SUPABASE_SECRET_KEY`.

## D-042 · Entregables por función, no por vista · Adoptada (Fase 3)
`list_deliverables` sustituye a la vista `v_deliverables`: el Team Member no tiene ninguna política de lectura sobre las tablas de facturas, y la función devuelve una lista cerrada de columnas sin importes.

## D-043 · Reglas de la factura · Adoptada (Fase 3)
- El borrador lleva `version`: guardar o emitir con una versión vieja se rechaza.
- Para emitir se exige al menos una línea y un total mayor que cero.
- El período de servicio es opcional, pero va completo (inicio y fin). El editor no lo rellena solo: ofrece «Este mes» y «Mes anterior» y avisa si falta.
- Cada línea guarda el nombre y la unidad del servicio de ese momento.
- `discount_total` es informativo: descuentos de línea más descuento general.
- Las líneas de un borrador se reemplazan al guardar; no se auditan una a una (las emitidas quedan en el snapshot).

## D-044 · Reglas de los cobros · Adoptada (Fase 4)
- Un cobro solo se aplica a facturas **emitidas del mismo negocio y del mismo cliente**. Pagar la factura de otro cliente (por ejemplo, una agencia que paga por un cliente final) se registra a nombre del cliente de la factura.
- Si las monedas difieren hay que elegir una tasa registrada o escribirla a mano. La tasa manual exige `fx.override` y crea una fila `exchange_rates` de origen manual en la fecha del cobro: toda asignación en otra moneda apunta a una tasa guardada (D-009, X11). El importe aplicado se redondea a los decimales de la factura, alejándose de cero; la vista previa del navegador usa el mismo cálculo con enteros, pero el valor que vale es el de la base.
- Lo no asignado es saldo a favor del cliente. Se aplica después desde el cobro («Aplicar saldo») o desde Pagos › Conciliación.
- Anular un cobro revierte antes todas sus asignaciones. Una factura con asignaciones activas no se anula: hay que revertirlas primero.
- Repartir sugiere de la factura más antigua a la más nueva; nunca supera el importe del cobro ni el saldo de cada factura (prueba de propiedad).

## D-045 · Comprobantes por ruta del servidor · Adoptada (Fase 4)
- Las Server Actions aceptan 1 MB por defecto; un comprobante puede pesar más. La app sube por `POST /receipts` (límite 4 MB, por debajo de los 4,5 MB de Vercel; el bucket admite 5 MB). Rechaza peticiones de otro sitio y comprueba el tipo por los primeros bytes (PDF, PNG, JPG, WebP), no por el nombre.
- La subida usa la sesión del usuario: la política de Storage decide (`private.receipt_allowed`). La lectura pasa por `GET /receipts/[kind]/[id]`, que lee la ruta con RLS y redirige a una URL firmada de 60 s, sin caché y sin `Referer`.
- Un archivo subido de un formulario que luego se abandona queda huérfano en el bucket. Se acepta en el MVP; la limpieza es `npm run receipts:clean` (Fase 9).
- Editar un gasto nunca borra su comprobante: se conserva o se sustituye por otro.

## D-046 · Estados y correcciones de los gastos · Adoptada (Fase 5)
- `status`: `pending_review` (generado por una recurrencia, no cuenta en ningún total), `active` y `void`. Lo que se muestra (Por revisar, Pendiente, Parcial, Pagado, Anulado) se deriva de los desembolsos confirmados.
- Un gasto con pagos no se anula: primero se anulan sus pagos, cada uno con motivo. Anular un pago de gasto exige `expenses.void`, igual que anular el gasto.
- Con pagos, el importe no baja de lo pagado y la moneda no cambia. Lo pagado nunca supera el gasto (X13), en la función y con un trigger diferido.

## D-047 · Recurrencias de gastos con generación manual · Adoptada (Fase 5)
- `recurring_expenses` usa columnas explícitas (categoría, proveedor, importe, moneda, frecuencia, próxima fecha, fin) en lugar de una plantilla jsonb: se validan con las mismas FK y reglas que un gasto.
- No hay tarea programada en el plan gratuito. El botón «Generar» (Gastos o Recurrentes) crea los gastos vencidos hasta hoy como `pending_review`. Un índice único `(recurrence_id, expense_date)` impide duplicados aunque se pulse dos veces. Nunca crea desembolsos.
- Una recurrencia se pausa o se reanuda; no se borra.

## D-048 · Barra móvil con Pagos · Adoptada (Fase 4)
La barra inferior queda en Resumen, Facturas, Pagos, Clientes y Ajustes (máximo 5). Servicios sale de la barra móvil y se abre desde el menú lateral o la paleta de comandos (Ctrl K). Cobrar es más frecuente que editar el catálogo.

## D-049 · Tipos de la base regenerados desde staging · Adoptada (Fase 5)
Durante la Fase 4 se añadieron a `src/types/database.ts` las entradas nuevas a partir de las columnas de staging. Al cerrar la Fase 5, con todas las migraciones aplicadas, el archivo se regeneró entero con el generador oficial (`generate_typescript_types`) y vuelve a cumplir la regla de `ARCHITECTURE.md`: no se edita a mano.

## D-050 · Documento de factura: A4, negro, Inter · Adoptada (rediseño, 2026-12-26)
- Referencia visual: el DOCX entregado por el Owner. Fondo negro, texto blanco, grises secundarios, líneas finas, sin tarjetas ni acentos de color. Sustituye al diseño claro en carta. El editor se mantiene.
- Sigue siendo **una plantilla HTML** (`renderInvoiceHtml`) convertida por Chromium (D-014). No se añadió ninguna librería de PDF. Inter (OFL) se sirve desde `public/fonts` y va incrustada en el archivo.
- El primer renglón de la descripción es el título de la línea; los siguientes, su detalle.
- Total, pagado a la fecha y saldo llegan de la base; la plantilla solo les da formato. En un borrador, el saldo es su total.
- Datos bancarios: solo desde `businesses.payment_instructions` del negocio que factura. El DOCX contiene datos reales y **no** se copió nada de él al repositorio.

## D-051 · Un solo paginador para la vista previa y el PDF · Adoptada (2026-12-26)
- `paginateDocument` reparte los bloques en hojas A4. La vista previa la ejecuta sobre su iframe y el servidor dentro de Chromium, antes de imprimir: los cortes son los mismos. Con otro navegador (Safari, Firefox) un renglón puede cortar distinto; el PDF que vale es el del servidor.
- Una línea no se parte. Excepción: si por sí sola no cabe en una hoja, sigue en la siguiente cortada entre renglones y sin repetir el importe. Se repiten el encabezado de la tabla y el cliente final. Los totales van con al menos una línea. Los medios de pago van juntos si caben en una hoja.

## D-052 · Archivos guardados por versión · Adoptada (2026-12-26, cambia D-014)
El documento ahora muestra lo cobrado, que cambia con cada pago: un único archivo por snapshot quedaría desfasado. `document_versions` guarda uno por `render_key` = versión de plantilla + importe cobrado (`v2:1000.00`). Los anteriores no se tocan. El snapshot sigue siendo inmutable.

## D-053 · Varios períodos, contrato y condiciones por cliente · Adoptada (2026-12-26)
- Una factura puede cubrir varios períodos: cada línea admite el suyo y, si no lo tiene, vale el de la factura. Si **todas** lo tienen, el de la factura es el tramo que los cubre. Los reportes por servicio usan el de cada línea (D-027).
- `business_clients` guarda condiciones de pago y número de contrato por cliente **en cada negocio**. El editor los propone y no pisa lo escrito a mano. Solo se leen por función: el equipo no los ve.

## D-054 · Conversión calculada, no guardada; tasas solo manuales · Adoptada (Fase 6, 2026-12-26)
- La conversión a otra moneda se calcula al consultar, con la última tasa cuya fecha es ≤ la de la operación. Registrar la tasa de hoy no cambia ningún mes anterior.
- Lo único que cambia una conversión pasada es una tasa registrada con fecha anterior o una corrección. Las dos exigen `fx.override`, quedan en auditoría y el formulario enseña antes a cuántas operaciones afecta (`preview_rate_impact`). El importe original y las tasas guardadas en cobros y pagos no cambian nunca (X15).
- Alternativa descartada: congelar la conversión en cada operación. Una tasa mal escrita quedaría fijada en los reportes sin arreglo.
- Una corrección conserva la fecha de la que sustituye, y cada tasa se corrige una sola vez.
- **Sin proveedor automático:** elegirlo afecta al dinero y es del Owner. La entrada manual es el mecanismo configurado. Una tasa de más de 7 días respecto a la operación se muestra con su fecha como «no actualizada» (A10), pero se usa. `exchange_rates.source` ya admite `provider:<nombre>`.

## D-055 · Una factura se convierte una vez, con la tasa de su emisión · Adoptada (Fase 6)
En servicio y en emisión la factura vale lo mismo en la moneda del reporte. Si sus líneas tienen períodos distintos, el total (con descuento e impuestos) se reparte en proporción al total de cada línea por redondeo acumulado: la suma de las partes es exactamente el total, en su moneda y convertida.

## D-056 · Diferencias de cambio aparte · Adoptada (Fase 6)
Por cada asignación o pago de gasto: valor a la tasa del día del pago menos valor a la tasa del día del documento (al revés en gastos; positivo = a favor). Se informa por separado; no entra en ingresos, gastos ni resultado.

## D-057 · Pagar un gasto en otra moneda · Adoptada (Fase 6, sustituye a D-030)
`expense_disbursements` guarda lo que salió de caja (`amount`, `currency`) y lo que salda (`amount_applied`, en la moneda del gasto) con su tasa, igual que las asignaciones de cobros. La caja suma `amount`; el saldo del gasto, `amount_applied`. La tasa explícita se resuelve en `private.explicit_rate`, común a cobros y gastos. Los pagos anteriores se completaron con `amount_applied = amount`.

## D-058 · Una sola fuente para tarjeta, gráfico, detalle y CSV · Adoptada (Fase 7)
`get_analytics` y `get_report_rows` leen las mismas funciones (`private.money_ops` y `private.open_items`). La interfaz no suma importes; solo los convierte a número para dibujar. La excepción es «Otras» en el desglose de gastos, que junta en pantalla las categorías que no caben.
- Sustituye a las cuatro funciones previstas en el plan (`get_dashboard_metrics`, `get_cashflow_series`, `get_expense_breakdown`, `get_aging`): con secciones, cada pantalla hace un solo viaje.
- La base por defecto es Servicio (respuesta P3 del Owner). Las otras aparecen en el Resumen con su nombre.

## D-059 · Con qué se compara un período en curso · Adoptada (Fase 7)
Emisión y Caja: con el período anterior hasta el mismo día relativo. Servicio: con el período anterior completo, porque los períodos terminan a fin de mes y cortarlos dejaría fuera casi todo. Si el anterior no tiene importe positivo no hay porcentaje: «Sin datos comparables». La pantalla escribe las fechas comparadas.

## D-060 · Exportar · Adoptada (Fase 7)
El CSV sale de `/analytics/export` con los filtros de la pantalla y exige `analytics.export` en todos los negocios incluidos; si falta en uno, no se entrega un archivo parcial. El PDF es la impresión del navegador con hoja de estilos propia: no añade dependencias ni carga al plan gratuito de Vercel. El CSV del detalle llega a 10,000 filas y avisa si hay más.

## D-061 · El portal es otra puerta, no otro rol del equipo · Adoptada (Fase 8)
Quien entra al portal no tiene membresía ni negocios: solo filas en `client_users`. Así ninguna política ni función interna puede darle datos por error, y las que añadan las fases siguientes tampoco. Lee únicamente por `portal_*`.
- **Anuladas:** se muestran, marcadas, para que el cliente sepa que no debe pagarlas. **Borradores:** no existen para él; pedir uno responde igual que pedir una factura ajena.
- **Agencias:** la agencia ve las facturas que se le emiten, con el nombre de sus clientes finales; el cliente final no ve la de la agencia, y la agencia no ve las que se emiten directamente al cliente final (X18).
- **Pagos:** se muestra lo aplicado a cada factura, no el cobro completo, que puede cubrir otras.
- **Una persona del equipo no puede ser invitada** al portal de su organización.
- La invitación reutiliza `invitations` con `client_id`; una restricción impide mezclar los dos tipos. No hay estado `invited` en `client_users`: lo pendiente vive en la invitación.
- El PDF pasa por la aplicación, no por una URL firmada: el permiso se comprueba en cada descarga y no queda ningún enlace que reenviar.

## D-062 · Política de contenido con nonce · Adoptada (Fase 9)
El proxy genera un nonce por petición y solo se ejecuta el JavaScript que lo lleva. Los estilos en línea se permiten: los usan las animaciones y la vista previa de la factura, y no ejecutan código. El navegador no habla con Supabase (`connect-src 'self'`). Zod funciona sin compilar (`jitless`) para no pedir `eval`.
- Efecto: ninguna página puede ser estática. Ya eran todas dinámicas.

## D-063 · Nada financiero en el dispositivo · Adoptada (Fase 9, concreta D-024)
El service worker guarda **solo** la página «Sin conexión». No guarda pantallas, respuestas ni estáticos (de eso se ocupa la caché normal del navegador). La cookie de sesión es `httpOnly`. Al llegar a `/login` se vacían cachés y almacenamiento, y se recarga la página para que «Atrás» no enseñe pantallas que el enrutador tuviera en memoria (X19).

## D-064 · Límites de peticiones en la base · Adoptada (Fase 9)
`allow_request` cuenta por operación con el sujeto cifrado (hash): entrar (10 por correo e IP y 60 por IP cada 15 min), recuperar contraseña (3 por correo y 15 por IP cada hora), generar documentos y subir comprobantes (60 cada 10 min). El límite por correo incluye la IP para que nadie bloquee la cuenta de otro. Si el contador falla, se deja pasar. No se añade Redis ni otro servicio.

## D-065 · Copias con una función propia · Adoptada (Fase 9, sustituye el `pg_dump` de D-024)
`export_data()` (solo servidor) devuelve todas las tablas de una misma instantánea. No necesita la contraseña de la base ni `pg_dump` instalado, incluye los archivos privados y permite ensayar la restauración en memoria con las migraciones del repositorio. Limitación: con cientos de MB habría que volver a `pg_dump`.

## D-066 · Sin índices nuevos · Adoptada (Fase 9)
Con 5,000 facturas, 25,000 líneas y 10,000 gastos (muy por encima de lo previsto), los listados tardan 0.01–0.5 s y el reporte anual completo 0.9 s en PGlite, que es más lento que el servidor. El asesor de Supabase señala 86 claves foráneas sin índice: casi todas son `created_by` y similares, que solo se recorren al borrar un usuario. Un índice por cada una encarece cada escritura sin acelerar ninguna pantalla.

## D-067 · La vista previa es la importación, ejecutada y revertida · Adoptada (Fase 10)
`run_import` hace siempre el trabajo completo dentro de una transacción; en vista previa la revierte y devuelve el informe. Así lo que se enseña no puede diferir de lo que después entra.
- **Nada existente se cambia.** Un cliente con el mismo nombre se reutiliza sin tocar su ficha; un número ya usado hace fallar la fila.
- **Repetir es seguro:** cada fila recuerda su identificador de origen, así que solo entra lo nuevo. Una fila que falló puede corregirse y volver a enviarse.
- **El total del origen manda:** si las líneas no lo suman, la factura no entra y se explica. No se ajusta ningún importe.
- La numeración continúa tras el número más alto del origen, contando los borradores (D-006). Un borrador importado no conserva su número: queda en las notas internas.
- Máximo 1000 filas por envío. Supabase corta a los 8 s y en el plan gratuito cada fila tarda unos 5 ms.

## D-068 · Cobros sin fecha y facturas sin vencimiento · Adoptada (Fase 10, sustituye `date_unknown`)
El origen tiene cobros sin fecha y facturas sin vencimiento. No se inventan: `payment_date` y `due_date` quedan nulos, y dos restricciones solo lo admiten en filas importadas. Un valor nulo dice lo mismo que la columna `date_unknown` prevista y no puede contradecirla.
- El cobro **salda su factura** a cualquier fecha consultada, pero **no es caja de ningún período** ni cuenta en los días de cobro. Los reportes de caja avisan de cuántos hay y por cuánto.
- Una factura sin vencimiento nunca aparece como vencida.

## D-069 · Deshacer una importación anula, no borra · Adoptada (Fase 10)
`revert_import` deshace el lote entero o nada, con motivo y auditoría. Facturas, cobros y gastos quedan anulados y fuera de listas y reportes; los borradores se eliminan y los clientes que nadie más usa se archivan. Se niega si después se trabajó sobre lo importado (un cobro nuevo, un borrador ya emitido, un pago de gasto).
- El número de una factura deshecha queda libre para volver a importarla: los índices únicos excluyen `import_reverted_at`. Es la única excepción a «un número anulado no se reutiliza», porque esa factura nunca se emitió aquí.

## D-070 · La app iOS abre la web publicada · Adoptada (Fase 11)
`mobile/` contiene una app Capacitor que carga la web desde el servidor (`server.url`).
- **Por qué:** la web se dibuja en el servidor, escribe con acciones de servidor y guarda la sesión en una cookie que JavaScript no puede leer. Una copia estática dentro de la app obligaría a rehacer las tres cosas y a guardar el acceso en el teléfono.
- **Coste aceptado:** Capacitor lo desaconseja en producción, no hay uso sin conexión y Apple puede rechazarla por la norma 4.2. Si se quiere la App Store pública, habrá que añadir funciones nativas.
- La web reconoce la app por una marca del navegador que solo cambia la interfaz. Nunca da permisos: cualquiera puede enviarla.
- `mobile/` tiene sus propias dependencias (Node 24). La web habla con lo que la app inyecta, sin instalar Capacitor.

## D-071 · Los archivos salen de la app por «Compartir» y no se quedan · Adoptada (Fase 11)
En la app no hay descargas ni pestañas. `NativeBridge` atiende en un solo sitio los enlaces de descarga: escribe el archivo en la carpeta temporal, abre «Compartir» y lo borra al cerrar; también al arrancar, por si algo quedó. Mantiene D-063: sin datos financieros en el dispositivo.
- Los comprobantes se abren en Safari con el enlace firmado de un minuto. La ruta lo devuelve en JSON solo si se pide así, con los mismos permisos.
- Las facturas compartidas (`/f/`) no abren la app: quien las recibe no la tiene.

## D-072 · El proyecto de staging pasa a ser producción · Adoptada (2026-12-26)
El plan gratuito de Supabase admite dos proyectos y el otro es la v1, que sigue siendo la referencia. `sistema-financiero-2027` estaba limpio tras las pruebas, así que recibe los datos reales.
- **Consecuencia:** ya no hay staging. Las pruebas van en PGlite; nunca se crean organizaciones ni datos de QA en esta base. Antes de una migración: copia y ensayo de restauración.
- Se publica desde el equipo con la CLI de Vercel. `.vercelignore` es una lista cerrada, para que ningún dato ni clave nueva se suba por olvido.

## D-073 · Carga inicial con 13 facturas fuera · Adoptada (2026-12-26, decisión del Owner)
El Owner pidió ignorar las 8 facturas que no coinciden entre la v1 y Notion y las 5 sin cliente. Se excluyen con sus cobros, en vez de cargarlas con un valor dudoso: añadirlas después es una importación más; corregirlas ya emitidas obligaría a anularlas.
- **Efecto:** hasta añadirlas, los totales quedan por debajo de los del origen en ese importe.
- La numeración se fijó en 177. La importación proponía 176, un número ya usado por una de las excluidas.

## D-074 · «Generado»: emitido más borradores, por cliente · Adoptada (2026-12-26, pedido del Owner)
El Owner quiere ver en el Resumen cuánto ha generado en el mes y con qué clientes, como en su Notion, donde cuentan también las facturas en borrador. Los borradores no son ingresos (FINANCIAL_RULES §5), así que se añade una cifra con nombre propio en vez de cambiar «Ingresos».
- `get_generated` = lo mismo que «Ingresos» por período de servicio + los borradores de ese período. La tarjeta siempre dice cuánto está en borrador. Usa el período de servicio aunque el reporte esté en Emisión o Caja.
- Un borrador se convierte con la tasa de su fecha de emisión prevista, o la de hoy si es futura.

## D-075 · Tasas automáticas diarias · Adoptada (2026-12-26, pedido del Owner; sustituye la parte «solo manuales» de D-054)
Una tarea diaria de Vercel (`/api/cron/rates`, 12:00 UTC) pide las tasas de mercado a currency-api (datos públicos, sin clave, con lempira e historial por fecha) y guarda la de hoy y las de las fechas con operaciones que no tengan ninguna en los siete días anteriores.
- **No se inventa nada:** cada tasa lleva su fecha, su origen (`provider:currency-api`) y cuándo se pidió. Si el proveedor no responde o devuelve otra fecha, no se guarda.
- **Una tasa manual de ese día manda** y nunca se sustituye. Una automática que se aleje más de un 25 % de otra cercana se descarta y queda en los registros del servidor.
- Al proveedor solo se le envía una fecha. Son tasas de mercado, no las de un banco: la diferencia con la tasa de venta de un banco local suele ser pequeña, pero existe.
- Las funciones solo las ejecuta `service_role` y la ruta exige `CRON_SECRET`.

## D-076 · Servicio principal del negocio · Adoptada (2026-12-26, pedido del Owner)
Las líneas importadas no traían servicio y la Analítica las mostraba como «Sin servicio del catálogo». Un servicio por negocio se puede marcar como **principal**: los reportes cuentan en él las líneas sin servicio. Las facturas emitidas no se modifican; desmarcarlo lo deshace.

## D-077 · Menús de cristal con el `<select>` del navegador · Adoptada (2026-12-26, pedido del Owner)
La lista desplegada salía en blanco con texto claro en Windows. Se personaliza con CSS (`appearance: base-select` y `::picker(select)`) en vez de sustituir el control por uno propio: se conservan valor, formularios, teclado, lectores de pantalla y uso dentro de diálogos. Un navegador sin esa función muestra su lista normal con los colores del tema. Con «reducir transparencia» o «más contraste», el menú es opaco.

## D-078 · Menos texto en los reportes · Adoptada (2026-12-26, pedido del Owner)
Se quita «Puesta en marcha» del Resumen y, en pantalla, la explicación de la base y la nota de conversión: el selector Servicio · Emisión · Caja y el de moneda ya lo dicen. **Siguen en papel y PDF**, donde no hay selectores. Los avisos de operaciones sin tasa no se tocan.

## D-079 · Generado, Facturado, Cobrado y Por cobrar son cuatro cifras distintas · Adoptada (2026-12-26, pedido del Owner)
| Cifra | Qué suma | Fecha |
|---|---|---|
| Generado | Emitidas y borradores | Período de servicio |
| Facturado | Emitidas | Emisión |
| Cobrado | Cobros confirmados | Pago |
| Por cobrar | Emitidas menos lo aplicado | Saldo de hoy |

- Van en tarjetas propias, siempre con ese nombre, y lo que está en borrador se dice aparte. ~~Un borrador nunca es deuda~~ (sustituido por D-087).
- **Beneficio estimado** (Resumen) = Generado con borradores − gastos devengados. En Reportes, el resultado usa solo lo emitido.
- **Diferencia con Notion revisada:** el total de diciembre de Notion y el del sistema difieren exactamente en las facturas excluidas de la carga (D-073). No era un error de cálculo, así que no se ajustó ningún importe. Notion además suma los borradores como «por pagar».

## D-080 · Las facturas se agrupan por mes con el criterio que elija la persona · Adoptada (2026-12-26)
`list_invoices` agrupa por emisión, servicio, vencimiento o pago (el último cobro dentro del período). Los totales de cada mes los calcula la base sobre todo el filtro, no sobre la página: se ven completos aunque el mes esté plegado, y sus facturas se piden al abrirlo.
- Los años del selector salen de los registros (`list_years`) y siempre incluyen el actual y el siguiente. Nada está escrito para 2027.

## D-081 · Ingresos por cliente: quien paga o cliente final, nunca los dos · Adoptada (2026-12-26)
Una factura de agencia se puede ver por quien paga o repartida entre sus clientes finales, y el total es el mismo en ambas vistas. En base caja solo se ve por quien paga: un cobro no dice a qué cliente final corresponde.

## D-082 · Movimientos: cobros y pagos de gastos en una sola lista · Adoptada (2026-12-26)
`list_movements` reúne el dinero que entró y salió, con su origen, estado, moneda y tasa. Los anulados se ven, pero no suman. Es una lectura: no hay una segunda contabilidad que pueda descuadrar.

## D-083 · Exportaciones para el contador · Adoptada (2026-12-26)
Nueve tablas en CSV o Excel, y un libro con todas. Cada fila lleva sus identificadores, moneda original, tasa y fecha de la tasa.
- El Excel se escribe con un módulo propio y pequeño (`lib/xlsx.ts`), sin dependencia nueva. Los textos van como texto: una celda que empiece por `=` no se ejecuta.
- Máximo 20 000 filas por tabla; si se alcanza, la hoja «Acerca de» lo avisa.
- Son datos de gestión. **No es contabilidad certificada ni cumple por sí sola la normativa fiscal de Honduras.**

## D-084 · Entregables deja el menú principal · Adoptada (2026-12-26, pedido del Owner)
El enlace de cada entrega se ve en la línea, en la factura y en la ficha del cliente. La pantalla sigue en el menú solo para quien no puede ver facturas (Team Member), que la necesita para trabajar. No se borró ningún dato.

## D-085 · Líneas de factura plegadas · Adoptada (2026-12-26, pedido del Owner)
Cada línea es una fila con servicio, descripción, cantidad × precio e importe, y se despliega para editarla. Se pueden duplicar, quitar, recuperar, mover y arrastrar. Si al guardar hay un error, su línea se abre sola. Los valores viven en el formulario, no en la fila: plegar no pierde nada.

## D-086 · El historial de la factura se deduce de sus registros · Adoptada (2026-12-26)
Creación, emisión, cobros, reversiones y anulación salen de los datos existentes, sin una tabla nueva. La emisión usa la fecha de la factura; una importada se muestra como «Registrada en el sistema» el día de la carga.

## D-087 · Lo que falta enviar también está por cobrar · Adoptada (2026-12-26, pedido del Owner)
Para el Owner un borrador no es trabajo sin hacer: es una factura que todavía no ha enviado. Sustituye la parte de D-079 que lo dejaba fuera de la deuda.
- «Por cobrar» = saldo de las emitidas + total de los borradores, en la lista, el Resumen, la ficha del cliente, «Quién te debe» y las exportaciones (migración 18, solo lecturas).
- Sin vencimiento ni antigüedad: un borrador nunca aparece como vencido. «Facturado» sigue siendo solo lo emitido.
- En pantalla se llama «Sin enviar». Para registrarle un cobro primero hay que emitirla.

## D-088 · La app se llama Nuxe Financial OS y las facturas no dicen «borrador» · Adoptada (2026-12-26, pedido del Owner)
Una factura que falta enviar se llama «Sin enviar», y su PDF sale sin marca de agua ni la palabra «borrador». El estado guardado sigue siendo `draft` y la base conserva sus mensajes: `dbErrorMessage` los dice con las palabras de la pantalla. La dirección web y los nombres técnicos no cambian.

## D-089 · Movimiento ambiental y contadores en el Resumen · Adoptada (2026-12-26, pedido del Owner); la capa ambiental, sustituida por D-099
Sustituye dos reglas anteriores: «nada en bucle» y «una cifra nunca cuenta desde cero».
- La capa ambiental se separa de la funcional y se limita al Resumen. Solo CSS, sin canvas ni dependencias nuevas.
- El contador parte de cero una vez al abrir. Si la página tardó y la cifra ya se vio, no vuelve a cero.
- El movimiento nunca simula operaciones ni actividad.

## D-090 · Reportes con gráficos de entrada y tabla siempre disponible · Adoptada (2026-12-26, pedido del Owner)
Cada panel abre en gráfico y tiene la misma información en tabla. Si las facturas de un cliente están en otra moneda, su barra de deuda va entera con el saldo convertido por la base: no se estima el reparto.

## D-091 · Editar la factura desde la tabla · Adoptada (2026-12-26, pedido del Owner)
Estado, número, total, pagado y por cobrar se cambian en su celda, y el estado también en la vista de la factura. Todo pasa por una sola función auditada, `edit_invoice`.
- **Pagado y por cobrar nunca se escriben a mano en la base:** subir lo pagado registra un abono con su fecha; bajarlo corrige los abonos más recientes, que quedan en el historial como anulados.
- **Total:** con una línea cambia su precio; con varias se agrega una línea «Ajuste» visible o un descuento general. Nunca puede quedar por debajo de lo pagado.
- **Corregir una emitida** (número o total) sustituye a la regla «una emitida solo se anula». Pide `invoices.void`, guarda una versión nueva del documento y conserva las anteriores.
- **Estado:** se elige Sin enviar, Pendiente, Pagada o Anulada. Parcial y Vencida salen de los abonos y las fechas. Volver a Sin enviar exige no tener abonos y conserva el número; esa factura ya no se elimina. Una anulada puede volver a Pendiente, y sus enlaces no reviven.
- **Una factura sin enviar** puede llevar ya su número. Su primer abono la emite.
- Si alguien la cambió mientras tanto, la edición se rechaza y pide recargar.

## D-092 · Crear una factura con lo esencial · Adoptada (2026-12-26, pedido del Owner)
Quedan a la vista cliente, moneda y líneas. Fechas, contrato, descuento y textos van plegados con su resumen, y se abren solos si tienen un error. Emisión: hoy. Período de servicio: el mes de la emisión. Vencimiento: 30 días después, configurable por negocio. Las facturas que ya existían no cambian.

## D-093 · Compartir una factura · Adoptada (2026-12-26, pedido del Owner)
Un solo botón «Compartir» con WhatsApp, correo, copiar mensaje y el enlace público que ya existía. Cada canal muestra antes a quién, cuánto, qué archivo y el mensaje, que se puede editar solo esa vez.
- **Lo que se anota es lo que pasó:** «WhatsApp abierto», «Mensaje copiado» o «PDF descargado» nunca cuentan como envío. «Correo enviado correctamente» solo lo escribe el servidor con el identificador del proveedor; significa que el proveedor lo aceptó, no que el cliente lo leyó. Si no respondió, dice «Envío sin confirmar».
- **WhatsApp no deja adjuntar desde un enlace.** En el ordenador se abre el chat con el mensaje y se descarga el PDF; en el teléfono se ofrece la hoja de compartir con el PDF y el mensaje queda copiado.
- **Teléfono:** el país nunca se supone. Sin código, se usa el país de la ficha del cliente o se pide.
- **Plantillas por negocio** en Configuración › Mensajes de factura. Un renglón con un dato que la factura no tiene se quita entero y se avisa. Además de las variables pedidas existe `{{balance}}`, el saldo pendiente.
- **Sin enviar:** el mensaje se puede copiar; para WhatsApp, correo o enlace primero se emite, con la misma función de siempre.
- Compartir no cambia importes, fechas ni estado. La actividad de una factura emitida no se borra.

## D-094 · Correo con Resend · Adoptada (2026-12-26)
Se llama a su API con `fetch`, sin dependencia nueva. La clave vive en Vercel y nunca llega al navegador. Contra los duplicados: el envío se reserva en la base antes de salir, un reintento usa la misma clave de idempotencia y repetir a la misma dirección pide confirmarlo.
- Un solo remitente para los dos negocios: cambia el nombre visible y la dirección de respuesta (el correo del negocio, si lo tiene).
- No se siguen rebotes ni aperturas: haría falta un webhook.

## D-095 · Facturas abre en el año en curso · Adoptada (2026-12-26, pedido del Owner)
El año sale de la fecha de hoy en la zona de la organización, así que cambia solo el 1 de enero. Otro período se elige como siempre, y una búsqueda sigue recorriendo todo el historial.

## D-096 · Resumen rediseñado según la imagen de referencia · Adoptada (2026-12-26, pedido del Owner)
Sustituye la distribución de D-079. Cuatro tarjetas (Generado, Gastos, Beneficio neto y Flujo neto), flujo financiero junto al desglose de gastos y movimientos recientes.
- **Ningún cálculo nuevo:** las cifras salen de las mismas funciones de la base; `lib/figures.ts` solo elige cuál se enseña.
- **Nada se quitó:** Facturado, Cobrado, margen, gastos pagados, gastos por pagar y «Generado por cliente» están en Reportes › Análisis financiero. Lo que se debe sigue arriba del Resumen, en una línea.
- **Rangos 3M, 6M, 1A y Todo:** la serie es mensual. Un «5D» o «1M» mostraría un solo punto o inventaría días.
- **Profundidad:** los paneles del Resumen llevan sombra neutra, borde sutil y trama de puntos (D-099). Sustituye la regla «bordes en lugar de sombras» solo ahí y en Análisis financiero.
- Los gráficos siguen siendo SVG propio, sin Recharts.

## D-097 · Dona de gastos sin leyenda · Adoptada (2026-12-26, pedido del Owner)
Cada segmento se explica al señalarlo, tocarlo o llegar con el teclado: aviso con nombre, importe y participación, el segmento se resalta y el centro pasa a decir la categoría. El aviso nunca sale del panel ni tapa el importe del centro. Como el color no puede ser la única pista, el botón de tabla enseña las mismas cifras escritas. En Reportes la dona conserva su lista ordenada.

## D-098 · La app usa todo el ancho · Adoptada (2026-12-26, pedido del Owner)
A 100 % de zoom sobraba espacio porque el contenido se cortaba en 1440 px y se centraba, con el menú abierto desde 1024 px. Ahora llega a 2200 px, el menú se abre desde 1280 px y es más estrecho, y el Resumen se reparte según el ancho de su contenedor, no el de la ventana. Sin `transform: scale` ni `zoom`.

## D-099 · Fondo uniforme, sin luz ambiental · Adoptada (2026-12-26, pedido del Owner)
Se eliminan los halos, las partículas y los destellos de D-089, el borde teñido de las tarjetas, el halo tras la dona y las sombras de color. El fondo es un solo gris carbón. La profundidad viene de sombras neutras y bordes sutiles. El color queda en cifras, medidores, iconos y gráficos. El contador de entrada se mantiene.

## D-100 · Tarjetas `#1E1E1E` y KPI con cuatro datos · Adoptada (2026-12-26, pedido del Owner)
- **Un solo color de tarjeta:** `--surface` = `#1E1E1E` en el tema oscuro, medido de la referencia. Lo usan todas las tarjetas, sin degradado ni tinte encima. El fondo sigue en `#121213`. El tema claro no cambia.
- **Cada KPI lleva nombre, importe, medidor y variación, y nada más.** Lo que se retiró sigue en su sitio: sin enviar, en Facturas; número de gastos, en Gastos; margen, cobrado y con qué fecha se cuenta cada cifra, en Reportes › Análisis financiero.
- Si no hay base para un porcentaje (sin datos antes, o un período anterior en negativo), queda un guion: nunca un 0 % inventado.

## D-101 · La dona del Resumen es por cliente · Adoptada (2026-12-26, pedido del Owner)
Muestra cuánto generó cada cliente en el período, con la misma interacción de D-097. Con las bases Emisión y Caja pasa a «Facturado» y «Cobrado por cliente». El total del centro es el del indicador, y el trabajo de una agencia cuenta para quien lo paga. Hasta seis clientes; con más, cinco y «Otros», y la tabla los lista todos. El desglose de gastos sigue en Reportes › Rendimiento.

## D-102 · Tarjetas más cerca del fondo · Adoptada (2026-12-26, pedido del Owner)
Sustituye el `#1E1E1E` de D-100: `--surface` pasa a `#1B1B1B`, con bordes y sombras algo más suaves. El fondo sigue en `#121213`. El tema claro no cambia.

## D-103 · Escritorio más compacto y tarjetas más suaves · Adoptada (2026-12-26, pedido del Owner)
- **Tamaño:** en escritorio con ratón la medida base (`rem`) baja de 16 a 14 px, y con ella controles, separaciones y títulos. El texto pequeño sigue en 12 y 13 px para que se lea bien. Menú de 186 px y gráficos más bajos. Teléfono y tableta no cambian. Sin `zoom` ni `transform: scale`.
- **Tarjetas:** `--surface` pasa a `#191919` (sustituye a D-102), con borde más tenue y una sola sombra corta. El Owner no las quiere al ras: tienen que distinguirse del fondo.

## D-104 · Editar las líneas de una factura emitida · Adoptada (2026-12-26, pedido del Owner)
A veces hay que agregar videos después de emitir. «Editar» abre el mismo formulario también en una factura emitida, esté pendiente, parcial, vencida o pagada.
- **Se conserva:** número, cliente, moneda y cobros. Para cambiar el cliente o la moneda hay que devolverla a «Sin enviar».
- **El total no puede quedar por debajo de lo ya pagado.** Si estaba pagada y se agregan videos, pasa a Parcial con el saldo de lo nuevo.
- **Rastro:** guarda una versión nueva del documento y conserva las anteriores; el historial dice «Factura editada» con el total de antes y el de después. El enlace público y el PDF enseñan la versión nueva.
- **Permiso:** el mismo que para anularla (`invoices.void`), igual que en D-091. Una anulada no se edita.
- Un impuesto conserva la tasa con la que se emitió.

## D-105 · Iconos del menú · Adoptada (2026-12-26, pedido del Owner)
El Owner los quiere más elegantes y profesionales. El menú, la barra del teléfono y «Ir a» del buscador usan Phosphor (MIT): trazo fino, y dos tonos con el acento en el módulo abierto. Se importa solo cada icono usado. Los botones y las tablas siguen con Lucide.
