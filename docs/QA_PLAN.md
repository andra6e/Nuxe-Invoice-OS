# Plan de QA · versión preliminar (Fase 0)

## 1. Capas de prueba

| Capa | Herramienta | Qué cubre |
|---|---|---|
| Estática | ESLint, `tsc --noEmit`, Prettier | Tipos, imports prohibidos (por ejemplo, el cliente admin de Supabase en código de cliente) |
| Unidad | Vitest | Esquemas Zod, formateo de dinero y fechas, utilidades de permisos para la UI |
| Base de datos | Vitest + PGlite con las migraciones reales y los roles `anon` y `authenticated` simulados | Cálculos, estados, invariantes, RLS, permisos de funciones, idempotencia, auditoría |
| Integración | Vitest contra el Supabase de staging | La misma suite de aislamiento con Auth y Storage reales, antes de cada publicación |
| Extremo a extremo | Playwright (Chromium y WebKit, 1440 px y 360 px) | Flujos F1 a F6, portal, enlace público, estados vacíos |
| Accesibilidad | `@axe-core/playwright` y revisión con teclado | Sin violaciones serias ni críticas; foco visible; modales atrapan el foco |
| Rendimiento | Lighthouse CI y Web Vitals reales | LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 como objetivos medidos |
| Bundle | Script de build | Ni `service_role` ni `SUPABASE_SECRET_KEY` en `.next/static` |

## 2. Escenarios de aceptación obligatorios (prompt maestro §13)

| Id | Escenario | Resultado esperado | Capa | Fase |
|---|---|---|---|---|
| A01 | Factura de $300 sin abonos | Saldo $300, Pendiente | BD | 3 |
| A02 | Tres abonos que suman $300 | Saldo 0, Pagada, tres pagos visibles | BD + E2E | 4 |
| A03 | Abono de $100 sobre una factura de $300 | Saldo $200, Parcial | BD | 4 |
| A04 | Factura parcial vencida | «Vencida · Parcial» y saldo correcto | BD + E2E | 4 |
| A05 | Trabajo en enero, cobro en marzo | Facturación y servicio en enero; flujo de caja en marzo | BD | 7 |
| A06 | Un pago cubre dos facturas | Dos asignaciones, pago original intacto | BD + E2E | 4 |
| A07 | Asignar más que el saldo | Rechazo transaccional con mensaje claro; nada se aplica | BD | 4 |
| A08 | Factura de agencia con varios clientes finales | Una factura a la agencia, varias líneas, un único saldo; subtotales por cliente final | BD + E2E | 3 |
| A09 | Factura en USD en un reporte en HNL | Conversión con la tasa histórica guardada | BD | 6 |
| A10 | Proveedor de tasas caído | Última tasa con su fecha visible, sin presentarla como actual | Unidad + E2E | 6 |
| A11 | Usuario del negocio A accede al B | Denegado por servidor y RLS (tabla, RPC y Storage) | BD + Integración | 1 |
| A12 | Cliente consulta una factura ajena | Denegado (portal y enlace) | BD + E2E | 8 |
| A13 | Team Member abre la analítica | Denegado salvo permiso explícito | BD + E2E | 1 / 7 |
| A14 | Doble clic en «Registrar un cobro» | Un solo pago (idempotencia) | BD + E2E | 4 |
| A15 | Anular una factura emitida | Conserva el número, el historial, el motivo y la auditoría | BD | 3 |
| A16 | Cambiar el precio de un servicio | Las facturas antiguas no cambian (snapshot) | BD | 3 |

## 3. Escenarios adicionales

| Id | Escenario | Resultado esperado | Fase |
|---|---|---|---|
| X01 | Ninguna tabla de `public` sin RLS | La prueba lista 0 tablas | 1 |
| X02 | Funciones ejecutables por `anon` | Solo `public_invoice_by_token` | 1 |
| X03 | Cuenta sin membresía | No ve nada en ninguna tabla ni RPC | 1 |
| X04 | Team Member intenta leer importes por tabla, vista, RPC o exportación | Ninguna vía devuelve importes | 3 / 7 |
| X05 | Emitir dos facturas a la vez en el mismo negocio | Números consecutivos sin duplicados | 3 |
| X06 | Eliminar un borrador y emitir otro | No queda hueco ni se reutiliza un número | 3 |
| X07 | Editar las líneas de una factura emitida | Rechazado | 3 |
| X08 | Enviar un total falso desde el cliente | Se ignora; se recalcula desde las líneas | 3 |
| X09 | Enlace público caducado, revocado o de una factura anulada | 404 sin filtrar si existe | 3 / 8 |
| X10 | Asignar un pago del negocio A a una factura del B | Rechazado (FK compuesta y función) | 4 |
| X11 | Asignar en otra moneda sin tasa | Rechazado | 4 |
| X12 | Anular un pago con asignaciones | Revierte las asignaciones; los saldos vuelven a su valor | 4 |
| X13 | Desembolsos por encima del gasto | Rechazado | 5 |
| X14 | Reporte con operaciones sin tasa | Se excluyen y se informa cuántas y de qué importe | 6 |
| X15 | Sobrescribir una tasa ya usada | Se inserta una nueva; la asignación conserva la original | 6 |
| X16 | Los KPI concilian con su detalle | La suma del detalle = la cifra de la tarjeta, por negocio y en consolidado | 7 |
| X17 | Exportación CSV | Respeta los filtros, el período y la moneda; escapa las fórmulas (`=`, `+`, `-`, `@`) | 7 |
| X18 | Cliente final de una agencia con portal propio | No ve la factura de la agencia | 8 |
| X19 | Cerrar sesión | Se vacían las cachés del service worker y el almacenamiento | 9 |
| X20 | Importación | Totales y saldos importados = origen; informe de omitidos y fallidos | 10 |
| X22 | Totales por mes | Cada mes = su indicador en los cuatro criterios; las sumas no dependen de la página | Rediseño |
| X23 | Agencia y cliente final | El total es el mismo en las dos vistas | Rediseño |
| X24 | Exportaciones | Cuadran con las listas, exigen permiso y el Excel abre en un lector ajeno | Rediseño |
| X25 | Editor con más de 30 líneas | Duplicar, quitar, recuperar, mover y arrastrar sin perder datos; el error abre su línea | Rediseño |
| X21 | App iOS | El PDF compartido = el de la web y no queda copia; lista de `IOS.md` §6 en un iPhone | 11 |

## 4. Puerta de salida de cada fase

1. `npm run lint`, `npm run typecheck`, `npm test` y `npm run build` sin errores. Se pega la salida real en `PROGRESS.md`.
2. Todos los escenarios de la fase en verde.
3. Revisión manual a 1440 px y 360 px, en tema oscuro y claro, de los flujos de la fase: éxito, error, permisos denegados y estado vacío.
4. El asesor de seguridad de Supabase no reporta avisos nuevos sin justificar.
5. Documentación actualizada (`DATABASE.md`, `DECISIONS.md`, `PROGRESS.md`).

## 5. Datos de prueba
- Las semillas de desarrollo (`supabase/seed/dev.sql`) son ficticias y van marcadas como tales («Cliente Demo A»).
- Nunca se copian datos reales de la v1 a desarrollo ni a pruebas.
- Las pruebas de BD crean su propia base en memoria por archivo, así que no dependen del orden de ejecución.
