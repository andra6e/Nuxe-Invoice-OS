# Fase 09 · Hardening

**Estado:** Completed · **Fecha:** 2026-12-26

## Objetivo
Preparar el sistema para producción.

## Funcionalidades implementadas
- **Política de contenido** con nonce por petición, HSTS y cookie de sesión `httpOnly`.
- **Límites de peticiones** en inicio de sesión, recuperación, documentos y comprobantes.
- **Aplicación instalable (PWA):** manifiesto, iconos, página «Sin conexión». Ninguna cifra queda en el dispositivo.
- **Cerrar sesión** vacía cachés, almacenamiento y preferencias, y «Atrás» no enseña datos.
- **Ajustes › Auditoría:** quién cambió qué y el valor anterior, con filtros. Estaba en la especificación y no existía.
- **Copias de seguridad** completas y restauración ensayada; limpieza de comprobantes huérfanos.
- Página de último recurso si falla el marco de la aplicación.

## Archivos creados
- `supabase/migrations/20261226000013_hardening.sql`, `20261226000014_backup.sql`
- `src/lib/{csp,audit}.ts`, `src/lib/supabase/cookies.ts`, `src/server/{rate-limit,client-ip}.ts`
- `src/app/{manifest.ts,global-error.tsx,apple-icon.png}`, `src/app/(app)/settings/audit/page.tsx`, `src/components/shell/pwa-register.tsx`, `src/components/auth/private-data-cleaner.tsx`
- `public/{sw.js,offline.html,icons/*}`
- `scripts/{backup,restore,clean-receipts,benchmark-db}.mjs`, `scripts/lib/*`
- `tests/db/{hardening,backup}.test.ts`, `tests/unit/hardening.test.ts`, `docs/DEPLOYMENT.md`

## Archivos modificados
`next.config.ts`, `proxy.ts`, `lib/supabase/{proxy,server}.ts`, `lib/schemas.ts`, `actions/auth.ts`, rutas de documentos y comprobantes, `public-invoice.ts`, `app/layout.tsx`, `(auth)/layout.tsx`, `login`, `not-found`, `url-filters` (búsqueda opcional), `pagination`, `scope-switcher`, `user-menu`, `app-frame`, listados de facturas, cobros y gastos, `globals.css` (tres tonos).

## Componentes y módulos afectados
Correcciones en fases anteriores:
- **Redirección abierta (Fase 1):** `/login?next=/⇥/otro.com` podía sacar del sitio tras entrar. Corregido y probado.
- **PDF del portal (Fase 8):** Chromium no se incluía en esa ruta y en Vercel habría fallado. Las tres rutas lo incluyen ya.
- **Accesibilidad:** contraste de tres tonos, listas de definiciones mal anidadas, nombres de botones y zona principal en el acceso.

## Tablas y relaciones de base de datos
Ninguna nueva.

## APIs y servicios
`allow_request` y `export_data` (solo servidor), `list_audit_logs` (Owner o `audit.read`).

## Dependencias con otros módulos
Todos.

## Decisiones técnicas
D-062 a D-066.

## Problemas encontrados y soluciones
- Zod probaba `eval` en el navegador y la política lo registraba como infracción: se usa sin compilar.
- La comparación de copias daba diferencias falsas por el orden alfabético de cada servidor: se ordena antes de comparar.

## Pruebas realizadas y resultados
- 300/300 pruebas; tipos y lint limpios; compilación sin secretos; `npm audit --omit=dev` sin avisos. Funciones de staging idénticas a las migraciones (138).
- **API directa** con sesiones reales de propietario, finanzas, equipo, cliente y sin sesión: 495 escrituras en 33 tablas denegadas; anónimo no lee nada; funciones de servidor negadas; importes, número y estado falsificados se ignoran.
- **Concurrencia:** 5 emisiones a la vez dan un solo número; de 10 cobros simultáneos de $30 contra $100 entran 3; el mismo cobro enviado 5 veces entra una.
- **Navegador:** 18 pantallas sin infracciones de la política; script inyectado bloqueado; instalable; X19; sin conexión; límite al intento 11. Se repitieron las pruebas de las Fases 7 y 8 y las de 390 px.
- **Accesibilidad:** axe (WCAG 2.2 AA) sin infracciones en 34 pantallas, en oscuro y claro.
- **Restauración:** copia de staging restaurada en una base limpia: 33 tablas idénticas y 104 claves foráneas comprobadas.
- **Rendimiento** (compilación de producción en local, base en staging):

| | LCP | INP | CLS |
|---|---|---|---|
| Objetivo | ≤ 2.5 s | ≤ 200 ms | ≤ 0.1 |
| Escritorio | 0.2–0.8 s | 48–64 ms | 0 |
| Móvil simulado (CPU ÷4, 4G) | 0.5–1.1 s | **216–304 ms** | 0 |

El INP del móvil simulado supera el objetivo solo al abrir o cerrar la búsqueda; escribir en ella queda por debajo de 80 ms. Falta medirlo en teléfonos reales.

## Funcionalidades pendientes
- **Cerrar el registro público en Supabase** (manual; [`DEPLOYMENT.md`](../../DEPLOYMENT.md) §1.2).
- SMTP propio para los correos de recuperación.
- PDF y tiempos en Vercel: exigen un despliegue autorizado.
- Restauración en otro proyecto de Supabase: el plan gratuito no permite crearlo.
- Riesgos residuales: [`DEPLOYMENT.md`](../../DEPLOYMENT.md) §6.

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| Checklist de lanzamiento (§18 del prompt) salvo la migración | ✅ en local y staging; el PDF en Vercel sigue en la Fase 3 (D-014) |
| X19 | ✅ E2E |
| Restauración probada | ✅ `backup.test.ts` y copia real de staging |

Los códigos (A.., X..) están definidos en [`../../QA_PLAN.md`](../../QA_PLAN.md) §2 y §3.
