# Sistema Financiero 2027

Facturación, cobros, gastos y reportes de Nuxe Productions y Estrategia de Contenido. Next.js 16 + Supabase + Vercel, en planes gratuitos.

**Estado por fase:** `docs/development/DEVELOPMENT_LOG.md`.

## Puesta en marcha local

Requisitos: Node 22 o superior. No hace falta Docker: la app usa el proyecto de staging en Supabase y las pruebas de base de datos corren en PGlite.

```bash
npm install
cp .env.example .env.local   # completar los valores (ver abajo)
npm run dev                  # http://localhost:3000
```

| Variable                               | Dónde se obtiene                                                          | Visibilidad                                             |
| -------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase › Project Settings › API                                         | Pública                                                 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase › API Keys › Publishable key                                     | Pública                                                 |
| `SUPABASE_SECRET_KEY`                  | Supabase › API Keys › Secret keys                                         | **Solo servidor.** Hace falta para aceptar invitaciones |
| `NEXT_PUBLIC_SITE_URL`                 | URL de la app (sirve para armar los enlaces de invitación y recuperación) | Pública                                                 |

### Primer acceso (una sola vez)

1. Supabase › Authentication › Users › _Add user_, con «Auto Confirm User».
2. SQL Editor: `select private.bootstrap_owner('correo@ejemplo.com', 'Nombre de la organización');`
3. Entrar en `/login`. El resto del equipo entra por invitación desde Ajustes › Equipo.

## App iOS

Preparada en `mobile/`, sin compilar todavía. Guía: `docs/IOS.md`.

## Comandos

| Comando                | Qué hace                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| `npm run lint`         | ESLint (configuración de Next)                                                               |
| `npm run typecheck`    | TypeScript estricto                                                                          |
| `npm test`             | Vitest: seguridad, aislamiento, invitaciones y auditoría sobre PGlite, más pruebas unitarias |
| `npm run build`        | Compilación de producción                                                                    |
| `npm run check:bundle` | Falla si una clave secreta llega al bundle del navegador (después de `build`)                |
| `npm run db:hashes`    | Huella de las funciones, para comparar con la base remota                                    |
| `npm run db:bench`     | Tiempos de las consultas con volumen sintético                                               |
| `npm run db:backup`    | Copia completa en `backups/`                                                                 |
| `npm run db:restore`   | Ensaya una copia y prepara la recuperación                                                   |

## Estructura

```
src/app/           rutas: (auth) públicas y de acceso, (app) con sesión
src/components/    ui/ (base), shell/ (sidebar, topbar, paleta), dashboard/, settings/, businesses/, auth/
src/lib/           formato, esquemas Zod, permisos, clientes de Supabase
src/server/        sesión, consultas y acciones de servidor (toda escritura → RPC)
supabase/migrations/  esquema, RLS y funciones RPC
tests/db/          pruebas de base de datos (PGlite)   tests/unit/  lógica compartida
docs/              diagnóstico, arquitectura, reglas financieras, permisos, diseño, QA, decisiones, progreso
```

## Documentación

| Documento                     | Contenido                                                                  |
| ----------------------------- | -------------------------------------------------------------------------- |
| `docs/PRODUCT_SPEC.md`        | Alcance, glosario, pantallas y flujos                                      |
| `docs/ARCHITECTURE.md`        | Capas, flujo de escritura, carpetas, entornos y seguridad                  |
| `docs/DATABASE.md`            | Modelo de datos, funciones y RLS                                           |
| `docs/FINANCIAL_RULES.md`     | Fórmulas, estados, fechas y multidivisa                                    |
| `docs/PERMISSIONS.md`         | Roles y matriz de permisos                                                 |
| `docs/DESIGN_SYSTEM.md`       | Tokens, motion, responsive y dashboard                                     |
| `docs/QA_PLAN.md`             | Pruebas y escenarios de aceptación                                         |
| `docs/IMPLEMENTATION_PLAN.md` | Fases y criterios                                                          |
| `docs/DECISIONS.md`           | Decisiones (ADR) y preguntas abiertas                                      |
| `docs/DEPLOYMENT.md`          | Despliegue, copias, recuperación y riesgos residuales                      |
| `docs/PROGRESS.md`            | Completado, pendiente y bloqueos                                           |
| `docs/development/`           | Bitácora, fichas por fase, mapa real de la arquitectura y guía de Graphify |

## Sistema anterior

La v1 (`nuxe-facturas`) sigue en uso hasta el corte de la Fase 10. Respaldo local: en el equipo del Owner. Contiene datos reales: no se sube a ningún sitio.
