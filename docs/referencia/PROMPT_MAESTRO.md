SISTEMA
FINANCIERO 2027

PROMPT MAESTRO DE PRODUCTO, UX/UI, ARQUITECTURA Y DESARROLLO

Especificación de implementación para Claude Code. Adjunta también la imagen de referencia del dashboard suministrada por el usuario.

La imagen es referencia prioritaria de composición, jerarquía, contraste y estilo. No copiar sus datos, marcas ni textos.


## 0. PROMPT PRINCIPAL PARA CLAUDE CODE

Actúa como un equipo senior integrado por Product Manager, arquitecto de software, diseñador UX/UI especializado en SaaS financiero, ingeniero frontend, backend, especialista PostgreSQL/Supabase, QA y especialista en seguridad. Diseña e implementa una aplicación financiera comercial, segura, rápida, mantenible y preparada para crecer.

Primero inspecciona el repositorio y el material adjunto. No asumas que el proyecto está vacío. Diagnostica su estado, identifica riesgos y crea un plan por fases antes de implementar. Si está vacío, inicializa el stack recomendado. No sobrescribas código existente sin comprenderlo.

No construyas solo una maqueta. Cada control, botón, filtro, gráfico, formulario, exportación y navegación debe funcionar. No uses datos ficticios como datos reales. Nunca afirmes que una prueba, integración o despliegue funciona sin haberlo ejecutado. Trabaja por fases verticales y actualiza la documentación técnica con cada cambio.


### Reglas no negociables

- La integridad financiera, la privacidad y la seguridad prevalecen sobre estética o velocidad de entrega.

- No exponer claves service_role, secretos ni credenciales en el navegador, repositorio o logs.

- Todas las tablas expuestas deben tener RLS y pruebas de aislamiento multi-tenant.

- Los cálculos monetarios autoritativos ocurren en backend/SQL, nunca se confía en totales enviados por el frontend.

- No borrar físicamente facturas emitidas, pagos confirmados ni gastos conciliados; usar anulaciones auditadas.

- No inventar tipos de cambio, impuestos, estados ni métricas.

- Si una decisión afecta dinero, permisos, privacidad o cumplimiento legal y no está definida, detenerse y preguntar.

- Para decisiones menores, adoptar la opción segura, documentar el supuesto y continuar.


## 1. OBJETIVO Y PRINCIPIOS DEL PRODUCTO

Reemplazar el sistema de Notion por una plataforma centralizada para administrar Nuxe Productions y Estrategia de Contenido. El usuario debe poder gestionar cada negocio por separado y consultar una vista consolidada. El flujo principal incluye clientes individuales y agencias, facturas con múltiples videos/servicios, clientes finales dentro de una factura de agencia, enlaces de Google Drive, abonos, pagos tardíos, gastos multidivisa y reportes fiables.

- Una organización propietaria contiene múltiples negocios; no crear cuentas separadas por negocio.

- Cada negocio tiene clientes, servicios, facturas, pagos, gastos, métodos, branding y reportes propios.

- Un cliente puede ser persona, empresa o agencia. Una agencia puede agrupar múltiples clientes finales.

- Una factura a una agencia es una sola factura; sus líneas pueden referenciar diferentes clientes finales.

- Distinguir período de servicio, fecha de emisión, vencimiento, fecha de cobro y fecha de pago de gastos.

- Conservar moneda e importe originales, y guardar cada conversión utilizada.

- Interfaz simple en el día a día, analítica avanzada cuando se necesite.

- El acceso de clientes es privado y limitado a sus propios documentos.


## 2. ROLES, USUARIOS Y SEGURIDAD DE ACCESO

Usa RBAC con permisos granulares y alcance por negocio. Ocultar controles en frontend no es seguridad. Validar permisos en servidor y RLS. Un usuario puede pertenecer a varios negocios. El acceso a clientes finales de una agencia no se hereda automáticamente. El portal de cliente solo permite ver facturas asociadas al cliente autenticado.


## 3. DIRECCIÓN VISUAL: REPLICAR EL LENGUAJE DE LA REFERENCIA

El resultado debe parecer un SaaS financiero premium diseñado por un equipo UI/UX profesional, no una plantilla genérica ni una interfaz con estética evidente de IA. La imagen adjunta es la referencia visual principal.


### 3.1 Dashboard y composición

- Sidebar vertical izquierda, estrecha, oscura, con marca, iconos, tooltips y estado activo.

- Topbar con título, búsqueda global, exportación y compartir cuando corresponda.

- Cuatro KPI cards en primera fila: Ingresos/Cobrado, Gastos, Resultado neto gerencial y Flujo de caja. Cada una con valor, variación vs período comparable y microindicador.

- Panel Financial Flow ancho: línea temporal de ingresos y gastos, tooltip detallado y rangos 5D, 1M, 3M, 1Y, All y fechas personalizadas.

- Panel Expense Breakdown con donut chart, leyenda, importe y porcentaje por categoría, hover y acceso al detalle.

- Tabla Recent Transactions con ID, descripción, fecha, categoría, importe y estado; búsqueda, filtros, orden y paginación.

- Dashboard con selector de negocio o vista consolidada, período y moneda de visualización.

- Estados vacíos diseñados; nunca mostrar métricas ficticias como reales.


### 3.2 Tokens visuales


### 3.3 Motion design premium

- Transiciones entre rutas suaves, rápidas y sutiles; nunca bloquear navegación.

- Sidebar, menús, dropdowns, tabs, filtros y date pickers con movimiento consistente.

- Cards y paneles con entrada progresiva solo cuando aporte contexto.

- Gráficos con animación breve, tooltips interactivos y hover de segmentos.

- Modales con opacity + scale, cierre Escape y clic exterior cuando sea seguro.

- Botones con estados hover, pressed, loading, disabled y success.

- Skeleton loaders que reservan espacio y evitan saltos visuales.

- Transición de tema moderada y soporte prefers-reduced-motion.

- Duraciones orientativas: microinteracciones 120–180 ms; estándar 180–260 ms; paneles 250–350 ms.

- Priorizar transform/opacity. Evitar blur pesado, sombras animadas, animar miles de filas y layout thrashing.


### 3.4 Responsive

Desktop: dashboard completo. Tablet: paneles reorganizados y navegación compacta. Móvil: navegación inferior o drawer, KPI apilados, formularios de una columna, gráficos legibles y tablas convertidas en tarjetas o scroll horizontal controlado. No reducir tablas desktop hasta volverlas ilegibles.


## 4. FUNCIONALIDADES


### 4.1 Dashboard

KPI y reportes deben distinguir conceptos y permitir abrir el detalle que compone cada cifra.

- Facturado por fecha de emisión, excluyendo anuladas.

- Cobrado por fecha real de recepción del pago.

- Gastos devengados por fecha de operación y gastos pagados por fecha de desembolso.

- Resultado operativo estimado: ingresos reconocidos según política de gestión menos gastos devengados; no etiquetar como beneficio contable certificado.

- Flujo neto: cobros efectivos menos desembolsos efectivos.

- Cuentas por cobrar a fecha seleccionada, facturas vencidas, días promedio de cobro, ticket promedio y margen estimado cuando existan costos.

- Comparar con período anterior y mismo período año anterior si hay datos.


### 4.2 Clientes, agencias y servicios

- Ficha de cliente con nombre, tipo, email, teléfono, país, dirección, identificador fiscal opcional, notas y estado.

- Tipo de cliente: persona, empresa o agencia.

- Relación agencia-cliente final sin duplicar perfiles.

- Historial del cliente: facturas, cobros, saldos, servicios y notas.

- Catálogo de servicios por negocio: Reel, TikTok, Short, Podcast, video largo, anuncio, auditoría, estrategia mensual, consultoría, planificación y asesoría.

- Cada servicio incluye unidad, categoría, precio sugerido, moneda, descripción y estado. El precio sugerido no obliga al precio final.


### 4.3 Facturación

Crear factura con negocio, cliente facturado, número, emisión, vencimiento, período de servicio, moneda, líneas, descuentos, impuestos configurables, notas, términos y archivos. Permitir guardar borrador, previsualizar y emitir.

Cada línea: cliente final opcional, servicio, descripción histórica, tipo, cantidad, precio unitario, descuento, subtotal, URL de Drive, notas y orden. El enlace Drive debe validarse como URL y abrirse en nueva pestaña.

Caso esencial: una agencia recibe UNA factura. Dentro se agrupan líneas de múltiples clientes finales. El cliente facturado sigue siendo la agencia; el cliente final es una referencia interna de la línea. La factura tiene un solo número, total, estado y saldo. Puede mostrar subtotales agrupados por cliente final.


### 4.4 Estados de factura

El estado vencido debe derivarse de vencimiento y saldo. La UI puede mostrar 'Vencida · Parcial'. La factura emitida conserva snapshot y datos históricos.


### 4.5 Pagos y abonos

- Registrar cliente, negocio, fecha de recepción, importe, moneda, método, referencia, comprobante y notas.

- Métodos iniciales configurables: Binance, PayPal, transferencia EE. UU., transferencia MXN, transferencia EUR, efectivo y otros.

- Permitir abonos parciales ilimitados hasta cubrir saldo.

- Un pago puede asignarse a varias facturas del mismo negocio y moneda.

- Permitir pagos temporalmente no asignados para conciliación.

- Mostrar historial de abonos, saldo y porcentaje pagado en cada factura.

- No permitir asignar más que el disponible ni cruzar negocios/monedas sin conversión explícita.

- Correcciones mediante reverso/anulación auditada, no edición silenciosa del pago histórico.

- Idempotency keys para impedir duplicados por doble clic o reintento.


### 4.6 Gastos: devengados y pagados

Un gasto no es lo mismo que una salida de caja. El sistema debe permitir registrar el gasto y luego uno o varios desembolsos.

- Campos: negocio, proveedor, categoría, descripción, fecha del gasto, importe, moneda, estado, comprobante, recurrencia y notas.

- Estados: pendiente, parcialmente pagado, pagado y anulado.

- Uno o varios desembolsos asociados a cada gasto.

- Categorías: software, marketing, equipo/colaboradores, comisiones, administración, servicios, impuestos configurables y otros.

- Separar costos directos de producción de gastos generales.

- Recurrencias configurables; generar registros pendientes/revisables, no cargos reales silenciosos.


### 4.7 Analytics

- Facturado por mes; cobrado por mes; facturado vs cobrado.

- Gastos devengados vs pagados; flujo de caja; resultado operativo gerencial.

- Cuentas por cobrar y antigüedad 0–30, 31–60, 61–90 y más de 90 días.

- Facturas vencidas y días promedio de cobro.

- Clientes y agencias por facturación, cobros, saldo, volumen y rentabilidad estimada.

- Servicios por cantidad e importe; videos facturados por tipo.

- Rentabilidad por negocio, servicio y categoría si se capturan costos atribuibles.

- Filtros: negocio, período, moneda, cliente/agencia, categoría, servicio y estado.

- Exportar CSV y PDF conservando filtros, período y moneda seleccionada.


### 4.8 Portal de clientes y documentos

Primera versión del portal: autenticación/invitación, consulta de facturas propias, estados, pagos aplicados, saldo, vencimiento y descarga PDF. Sin gastos, márgenes, otros clientes ni datos internos.

- PDF profesional por negocio; PNG de alta resolución; enlace web público/privado de solo lectura.

- Vista previa antes de emitir y plantilla por negocio.

- Guardar snapshot/versionado de documento emitido; cambios futuros de branding no alteran facturas antiguas.

- Enlace público opcional con token aleatorio de alta entropía, guardado como hash, expiración y revocación.

- Storage privado para comprobantes y documentos internos; signed URLs temporales.

- Correo e invitaciones como extensión del sistema; no afirmar envío hasta integrar y probar proveedor.


## 5. REGLAS FINANCIERAS


### 5.1 Fechas y reportes

Un trabajo ejecutado en enero y cobrado en marzo debe aparecer en enero en el reporte de servicio/facturación según el criterio elegido, y en marzo en flujo de caja. No mover la fecha de cobro a la fecha de factura. Toda factura distingue período de servicio, fecha de emisión y vencimiento; cada pago tiene su propia fecha real.


### 5.2 Multidivisa

- Monedas iniciales USD, HNL, EUR y MXN; permitir ampliar ISO 4217.

- Cada factura, pago y gasto conserva moneda e importe original.

- Moneda base por negocio y moneda de consolidación configurable.

- Tipo de cambio automático desde proveedor fiable, editable por usuario autorizado.

- Guardar tasa, fuente, fecha efectiva, fecha de consulta y usuario que sobrescribió.

- No sobrescribir tasas históricas ya utilizadas.

- Si falla el proveedor, mostrar último dato y su fecha; nunca presentarlo como actual.

- No sumar monedas distintas sin convertirlas y etiquetar claramente la conversión.

- Política de redondeo según moneda; usar NUMERIC/DECIMAL, nunca float para dinero.


### 5.3 Fórmulas autoritativas

No presentar reportes fiscales como legalmente validados. Impuestos y campos fiscales deben ser configurables y revisados por un profesional hondureño antes de uso oficial.


## 6. ARQUITECTURA TÉCNICA

No agregues un backend separado innecesario al MVP. La lógica crítica vive en funciones server-side o RPC SQL transaccionales. Supabase administra datos y auth; Vercel aloja Next.js.


### 6.1 Estructura de carpetas


## 7. MODELO DE DATOS POSTGRESQL

Diseña esquema relacional con UUID, FK, CHECK, UNIQUE, índices, timestamptz para instantes, date para fechas de negocio y NUMERIC para dinero. Tablas multi-tenant deben incluir organization_id y business_id donde aplique, reforzando RLS.


### 7.1 Relaciones y constraints obligatorios

- Organization tiene muchos businesses y memberships.

- Business tiene muchos clients, services, invoices, payments, expenses y categorías.

- Invoice tiene muchos invoice_items; cada línea puede referenciar end_client_id opcional.

- Una agencia es clients.client_type='agency'; clientes finales se vinculan sin duplicar perfiles.

- Payment tiene muchas payment_allocations; cada asignación apunta a una invoice.

- Expense tiene uno o varios expense_disbursements.

- Pago y factura deben coincidir en negocio y moneda para asignación directa.

- La suma asignada de un pago no supera su importe disponible; la suma aplicada no supera el saldo de factura, salvo crédito a favor modelado explícitamente.

- invoice_number es único por business_id y nunca se reutiliza.

- Snapshots de descripción y precio protegen facturas históricas.

- Índices para organization_id, business_id, client_id, issue_date, due_date, status, payment_date y expense_date.


### 7.2 Operaciones transaccionales

- issue_invoice(): valida permiso, número, líneas, moneda y totales; emite y genera snapshot atómicamente.

- record_payment() y allocate_payment(): crean pago/asignaciones, verifican negocio, moneda y saldos.

- record_expense_disbursement(): registra desembolso y actualiza estado derivado.

- void_invoice/payment/expense(): exige permiso, motivo y audit log.

- get_invoice_balance(): deriva saldo desde asignaciones válidas.

- get_dashboard_metrics(): agrega por negocio, período y moneda respetando RLS.

- Usar idempotency keys para operaciones que puedan reintentarse.

No aceptar totales calculados por el navegador. Backend recalcula desde líneas. Si se guardan totales para rendimiento, solo funciones confiables pueden modificarlos.


## 8. SEGURIDAD Y PRIVACIDAD

- RLS habilitado en todas las tablas accesibles desde clientes Supabase.

- Políticas por organization_id, business_id y relación client-user.

- Validación server-side de toda operación sensible.

- service_role solo en servidor y nunca en bundle cliente.

- Storage privado para comprobantes y documentos internos; signed URLs de corta duración.

- Validar tipo, tamaño y contenido de archivos.

- Rate limiting para login, enlaces públicos y endpoints sensibles.

- Token público aleatorio, hash en DB, expiración y revocación.

- Auditar cambios financieros y administrativos.

- Secrets en variables de entorno; .env.example sin valores reales.

- Configurar backups y probar restauración.

- No almacenar datos de tarjetas ni credenciales de pago.

- Impuestos configurables; no declarar cumplimiento fiscal hondureño sin revisión profesional.


## 9. RENDIMIENTO Y CALIDAD

Objetivos de referencia a medir: LCP ≤ 2.5 s, INP ≤ 200 ms y CLS ≤ 0.1. No son garantías; instrumentar Core Web Vitals y probar en dispositivos y redes reales.

- Paginación server-side; nunca descargar el historial completo para una tabla.

- Índices y análisis EXPLAIN ANALYZE de consultas lentas.

- Gráficos bajo demanda con agregados SQL, no transacciones completas.

- Caché con invalidación después de operaciones financieras.

- Evitar waterfalls; agrupar consultas razonablemente.

- Skeletons con dimensiones reservadas.

- Lazy-load de exportadores, gráficos y módulos pesados.

- Optimizar fuentes e imágenes y limitar dependencias.

- Evitar renders innecesarios, polling agresivo y animaciones costosas.


## 10. PWA, DESKTOP E IOS

Primera versión: aplicación web responsive instalable como PWA en desktop y móvil. La experiencia desktop debe ser completa. Preparar arquitectura para Capacitor/iOS posterior, sin bloquear MVP. Validar más adelante deep links, autenticación, compartir archivos, descargas, notificaciones y políticas App Store. No almacenar información financiera sensible offline indiscriminadamente; definir caché y limpiar datos privados al cerrar sesión.


## 11. AUTOMATIZACIONES FUTURAS

- Recordatorios de facturas próximas a vencer y vencidas.

- Notificaciones de abonos, pagos completos e invitaciones.

- Envío de factura por email.

- Generación de facturas recurrentes como borradores revisables.

- Generación de gastos recurrentes pendientes de confirmar.

- Alertas de pagos no asignados.

No enviar comunicaciones ni crear movimientos recurrentes reales sin configuración, consentimiento y auditoría.


## 12. MIGRACIÓN DESDE NOTION

- Analizar la estructura de Notion antes de importar.

- Plantillas CSV para clientes, facturas, líneas, pagos y gastos.

- Previsualización, mapeo de columnas, validación y reporte de errores.

- Detectar duplicados de clientes y números de factura.

- Importar históricos sin inventar pagos, fechas o tasas ausentes.

- Conservar exactamente los enlaces Drive suministrados.

- Importar saldos iniciales y pagos con fecha original cuando estén disponibles.

- Generar resumen de importados, omitidos y fallidos.

- No modificar ni eliminar Notion durante la migración.


## 13. PRUEBAS DE ACEPTACIÓN OBLIGATORIAS


## 14. PLAN DE IMPLEMENTACIÓN POR FASES


## 15. ENTREGABLES Y DOCUMENTACIÓN

- Aplicación funcional, no solo diseño estático.

- README con requisitos, instalación, comandos y despliegue.

- .env.example sin secretos.

- Migraciones SQL versionadas y seed de desarrollo separado.

- PRODUCT_SPEC.md, ARCHITECTURE.md, DATABASE.md, FINANCIAL_RULES.md, PERMISSIONS.md, DESIGN_SYSTEM.md y QA_PLAN.md.

- Pruebas automatizadas y reporte de resultados reales.

- Guía de Supabase, Vercel, backup, recuperación e importación Notion.

- ADRs, limitaciones conocidas y decisiones pendientes.


## 16. PROTOCOLO DE TRABAJO DE CLAUDE CODE

1. Inspecciona el repositorio, package manager, scripts, dependencias, rutas, Git y archivos existentes.

1. Crea docs/IMPLEMENTATION_PLAN.md con fases, tareas, riesgos y criterios de aceptación.

1. Crea docs/DECISIONS.md para supuestos y decisiones técnicas.

1. Define mapa de pantallas y design tokens antes de construir dashboard.

1. Implementa un vertical slice por fase: UI + backend + permisos + pruebas.

1. Tras cada fase ejecuta lint, typecheck, tests y build; informa resultados reales.

1. Todo cambio de base de datos debe tener migración versionada.

1. Mantén docs/PROGRESS.md con completado, pendiente, bloqueos y siguientes pasos.

1. No declares terminado un flujo sin probar éxito, errores, permisos y estados vacíos.

1. Al finalizar cada fase informa cambios, archivos, pruebas y decisiones pendientes.


## 17. INSTRUCCIÓN DE INICIO

Comienza únicamente con Fase 0. No intentes implementar toda la plataforma en una sola pasada. Inspecciona repositorio e imagen y entrega:

- Diagnóstico del estado actual del proyecto.

- Arquitectura recomendada ajustada al repositorio.

- Mapa de navegación y pantallas.

- Design system inicial y especificación visual del dashboard.

- Modelo de datos preliminar, relaciones y constraints.

- Matriz de permisos.

- Plan por fases con riesgos y criterios de aceptación.

- Preguntas bloqueantes solo si afectan dinero, seguridad, privacidad o decisiones estructurales.

Tras aprobar Fase 0, continúa fase por fase. No sacrifiques la calidad de diseño ni las pruebas para avanzar más rápido.


## 18. CHECKLIST DE LANZAMIENTO

- El dashboard refleja la referencia: dark premium, sidebar, cuatro KPI, línea financiera, donut y tabla.

- Nuxe Productions y Estrategia de Contenido tienen espacios separados y vista consolidada.

- Agencias reciben una factura con líneas de múltiples clientes finales.

- Abonos, pagos tardíos y pagos multi-factura funcionan.

- Facturado, cobrado, gasto devengado y gasto pagado se distinguen.

- Multidivisa conserva montos originales y tasas históricas.

- Clientes solo ven facturas autorizadas.

- Permisos se verifican en backend y RLS.

- PDF, PNG y enlaces web funcionan realmente.

- Gráficos interactivos usan datos reales.

- PWA responsive e instalable.

- Motion es fluido, accesible y no afecta rendimiento.

- Pruebas financieras, aislamiento y seguridad pasan.

- Backups, recuperación y migración están documentados.

FIN DE LA ESPECIFICACIÓN



| Decisión | Definición confirmada |

| --- | --- |

| Negocios iniciales | Nuxe Productions (edición de video) y Estrategia de Contenido, en espacios separados dentro de una organización. |

| Acceso | Owner, Finance Manager, Team Member y portal Client Viewer. |

| Portal cliente | Consulta de facturas y descarga de documentos; sin acceso a finanzas internas. |

| Monedas | USD, HNL, EUR y MXN; tipo de cambio automático editable con histórico. |

| Control financiero | Avanzado: facturación, cobros, gastos devengados/pagados, flujo de caja, saldos y rentabilidad. |

| Diseño | Premium, dark-first, inspirado directamente en la imagen adjunta. |

| Desktop/móvil | PWA instalable como primera versión; responsive y preparada para Capacitor/iOS futuro. |

| Futuro | Más negocios, recurrencias, costos de equipo, recordatorios y exportaciones contables/fiscales configurables. |





| Rol | Permisos |

| --- | --- |

| Owner | Acceso completo a organización, todos los negocios, finanzas, usuarios, configuración, reportes y auditoría. |

| Finance Manager | Administración financiera de negocios asignados: facturas, pagos, gastos, clientes y reportes según permisos. |

| Team Member | Acceso operativo mínimo. Ve solo información necesaria para producir/entregar; sin ganancias, gastos ni márgenes por defecto. |

| Client Viewer | Portal privado para consultar y descargar facturas propias; sin acceso a otros clientes ni información interna. |





| Elemento | Directriz |

| --- | --- |

| Fondo | Grafito casi negro #111315 / #17191D. |

| Superficies | Paneles de grafito ligeramente elevados, bordes finos y discretos. |

| Acento | Turquesa/cian para ingresos y acciones principales. |

| Secundarios | Ámbar para gastos/alertas; violeta/azul para categorías. |

| Tipografía | Geist o Inter, jerarquía consistente y legible. |

| Iconos | Lucide o sistema homogéneo; no usar emojis como iconografía. |

| Estados | Badges discretos para borrador, pendiente, parcial, pagada, vencida y anulada. |

| Temas | Dark predeterminado y modo claro completo. |

| Densidad | Dashboard compacto y bien jerarquizado, sin tarjetas enormes ni saturación. |





| Cliente final | Servicio | Cantidad | Importe ilustrativo |

| --- | --- | --- | --- |

| Cliente A | Reels | 5 | $75 |

| Cliente A | TikToks | 3 | $45 |

| Cliente B | Reels | 8 | $120 |

| Cliente C | Podcast / Shorts | 7 | $135 |

| Total factura de la agencia | 23 entregables |  | $375 |





| Estado | Regla |

| --- | --- |

| Draft | No emitida; editable. |

| Pending | Emitida, sin pagos aplicados. |

| Partial | Tiene abonos y conserva saldo. |

| Paid | Saldo igual a cero. |

| Overdue | Vencimiento pasado y saldo pendiente; puede coexistir visualmente con Partial. |

| Void | Anulada con motivo e historial; nunca borrar. |





| Métrica | Definición |

| --- | --- |

| Subtotal de línea | cantidad × precio unitario − descuento de línea. |

| Total factura | suma de líneas − descuentos + impuestos configurados. |

| Total pagado aplicado | suma de asignaciones válidas de pagos. |

| Saldo | total factura − total pagado aplicado. |

| Cobros del período | pagos efectivos por fecha de recepción. |

| Flujo neto | cobros efectivos − desembolsos efectivos. |

| Gasto devengado | gastos válidos por fecha de operación. |

| Gasto pagado | desembolsos efectivos por fecha de pago. |

| Cuentas por cobrar | suma de saldos de facturas válidas. |





| Capa | Tecnología sugerida | Uso |

| --- | --- | --- |

| Aplicación | Next.js + React + TypeScript | Rutas, layouts, SSR y lógica de presentación. |

| UI | Tailwind CSS + shadcn/ui personalizado | Componentes accesibles, no apariencia default. |

| Motion | Motion (Framer Motion) | Transiciones y microinteracciones. |

| Charts | Recharts o equivalente | Gráficos interactivos y accesibles. |

| Tablas | TanStack Table | Filtros, orden y paginación server-side. |

| Formularios | React Hook Form + Zod | Validación compartida. |

| Datos cliente | TanStack Query | Caché y revalidación. |

| Backend | Supabase | PostgreSQL, Auth, Storage y funciones. |

| Hosting | Vercel | Despliegue Next.js y previews. |

| Versionado | GitHub | Ramas, PR y CI. |

| PWA | Manifest + service worker | Instalación desktop/móvil. |

| iOS futuro | Capacitor | Empaquetado posterior, no bloquear MVP. |

| Email | Resend o equivalente | Invitaciones, facturas y recordatorios. |





| src/   app/     (auth)/     (app)/overview/     (app)/businesses/     (app)/invoices/     (app)/clients/     (app)/payments/     (app)/expenses/     (app)/analytics/     (app)/settings/     portal/   components/{ui,layout,charts,tables,forms,feedback}/   modules/{auth,organizations,businesses,clients,services,invoices,payments,expenses,currencies,analytics,documents,portal,audit}/   lib/{supabase,permissions,money,dates,validation,exports}/   server/{actions,queries,services}/   hooks/   types/   styles/ supabase/{migrations,seed,functions}/ docs/ |

| --- |





| Tabla | Campos/propósito principal |

| --- | --- |

| organizations | id, name, owner_user_id, reporting_currency, created_at. |

| profiles | id vinculado a auth.users, full_name, avatar_url, locale, timezone. |

| memberships | organization_id, user_id, role_id, status. |

| roles / permissions / role_permissions | RBAC granular y relaciones de permisos. |

| businesses | organization_id, name, slug, type, logo, accent, base_currency, invoice_prefix, settings, active. |

| business_members | business_id, user_id, role_id, status. |

| clients | organization_id, name, client_type, email, phone, country, address, tax_id, notes, active. |

| agency_clients | agency_id, end_client_id; relación agencia-cliente final. |

| client_users | client_id, user_id, access_status; portal cliente. |

| invitations | email, role, scopes, token_hash, expires_at, accepted_at. |

| services | business_id, name, category, unit, default_price, currency, active. |

| invoices | organization_id, business_id, client_id, invoice_number, status, currency, issue_date, due_date, service_period, totals, notes, terms, issued_at. |

| invoice_items | invoice_id, end_client_id nullable, service_id nullable, description_snapshot, type, quantity, unit_price, discount, line_total, drive_url, notes, sort_order. |

| payments | organization_id, business_id, client_id, amount, currency, payment_date, method_id, reference, status, receipt, notes. |

| payment_allocations | payment_id, invoice_id, allocated_amount. |

| expenses | organization_id, business_id, vendor_id, category_id, description, amount, currency, expense_date, status, receipt, recurrence_id. |

| expense_disbursements | expense_id, amount, currency, payment_date, method_id, reference, receipt. |

| expense_categories / vendors / payment_methods | Categorías, proveedores y métodos configurables por negocio. |

| currencies | ISO code, name, symbol, decimal_places, active. |

| exchange_rates | base, quote, rate, effective_at, source, fetched_at, overridden_by. |

| invoice_snapshots / document_versions | Snapshot inmutable del documento emitido y versión PDF. |

| public_invoice_links | invoice_id, token_hash, expires_at, revoked_at, created_by. |

| recurring_invoices / recurring_expenses | Reglas, próxima fecha, estado y generación revisable. |

| audit_logs | organization_id, actor, action, entity, old_values, new_values, created_at. |

| notifications | user_id, type, payload, read_at, created_at. |





| Escenario | Resultado esperado |

| --- | --- |

| Factura $300 sin abonos | Saldo $300, pendiente. |

| Tres abonos que suman $300 | Saldo cero, pagada, tres pagos visibles. |

| Abono $100 sobre factura $300 | Saldo $200, parcial. |

| Factura parcial vencida | Se muestra vencida/parcial y saldo correcto. |

| Trabajo enero, cobro marzo | Servicio/factura y flujo de caja aparecen en sus fechas correctas. |

| Un pago cubre dos facturas | Dos asignaciones y pago original intacto. |

| Asignar más que saldo | Rechazo transaccional con mensaje claro. |

| Factura de agencia con varios clientes finales | Una factura a agencia, varias líneas, un único saldo. |

| Factura USD en reporte HNL | Conversión con tasa histórica guardada. |

| Proveedor de tipo de cambio caído | Última tasa con fecha visible, sin fingir actualidad. |

| Usuario negocio A accede a B | Denegado por servidor/RLS. |

| Cliente consulta factura ajena | Denegado. |

| Editor abre analítica | Denegado salvo permiso explícito. |

| Doble clic en registrar pago | No duplica la operación. |

| Anular factura emitida | Conserva historial, motivo y auditoría. |

| Cambiar precio de servicio | No altera facturas antiguas. |





| Fase | Entregable | Criterio de salida |

| --- | --- | --- |

| 0 Discovery | Inspección repo, mapa de pantallas, diseño, arquitectura, riesgos y plan. | Documentación revisable. |

| 1 Foundation | Next.js, design system, layout, auth, organization, negocios, roles, RLS. | Login y aislamiento probados. |

| 2 Clientes/servicios | Clientes, agencias, clientes finales y catálogo. | Relaciones y filtros funcionan. |

| 3 Facturación | Borradores, emisión, líneas, numeración, estados, snapshots y PDF. | Cálculos probados. |

| 4 Pagos | Abonos, asignaciones, pagos no asignados y conciliación. | Saldos consistentes. |

| 5 Gastos | Devengados, desembolsos, categorías y recurrencias preparadas. | Caja y gastos concilian. |

| 6 Monedas | Tasas, sobrescritura, conversión y consolidación. | Histórico verificable. |

| 7 Analytics | Dashboard, gráficos, KPI, filtros y exportación. | Métricas concilian con origen. |

| 8 Portal | Portal cliente y enlaces revocables. | Pruebas de aislamiento superadas. |

| 9 Hardening | PWA, responsive, accesibilidad, seguridad, rendimiento y backups. | Checklist de producción. |

| 10 Migración | Importación Notion y conciliación. | Saldos y totales conciliados. |

| 11 iOS futuro | Capacitor y pruebas en dispositivo. | No bloquea versión web. |


