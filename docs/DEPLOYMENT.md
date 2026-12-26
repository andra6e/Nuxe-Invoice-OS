# Despliegue, copias y recuperación

Para quien pone el sistema en producción. **Publicado el 2026-12-26** en `https://sistema-financiero-2027.vercel.app` (proyecto de Vercel `sistema-financiero-2027`, región `iad1`, la misma que la base). El proyecto de Supabase que fue staging es ahora producción (D-072): no hacer pruebas en él.

## 1. Supabase
1. Aplicar las migraciones de `supabase/migrations/` en orden. Comprobar con `npm run db:hashes`: la huella local y la de la consulta que imprime deben coincidir.
2. **Authentication › Sign In / Providers: desactivar «Allow new users to sign up».** Desactivado y comprobado el 2026-12-26. La app crea las cuentas invitadas con la clave secreta, así que no lo necesita.
3. Authentication › URL Configuration: *Site URL* = dirección de producción; *Redirect URLs* = `https://<dominio>/auth/callback`.
4. Authentication › SMTP: configurar un servidor propio. El de Supabase está pensado para pruebas y no entrega a cualquier dirección: sin SMTP, «Olvidé mi contraseña» no llega a clientes ni al equipo.
5. Primer acceso: ver `README.md`.

## 2. Vercel
| Variable | Entorno | Nota |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Todos | Públicas |
| `SUPABASE_SECRET_KEY` | Production (y Preview solo si usa otra base) | Marcar como *Sensitive*. Nunca con `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Production | `https://<dominio>`, sin barra final |
| `CRON_SECRET` | Production | *Sensitive*, al azar. Vercel lo envía en la tarea diaria de tasas (`vercel.json`). Sin ella la ruta responde 401 |
| `RESEND_API_KEY` | Production | *Sensitive*. Envío de facturas por correo (D-094) |
| `EMAIL_FROM` | Production | Dirección que envía, sin nombre: `facturas@tudominio.com`. Tiene que ser del dominio verificado |
| `IOS_APP_ID` | Production | Solo con la app iOS ([`IOS.md`](IOS.md) §4) |

Publicar una versión nueva: `npx vercel deploy --prod` desde la raíz, con sesión iniciada (`npx vercel login`) y el proyecto enlazado en `.vercel/`. No hay repositorio conectado: un `git push` no publica nada. `.vercelignore` es una lista cerrada; comprobar qué se sube con `npx vercel deploy --prod --dry`. **No usar `vercel link` ni `vercel env pull` sin copia:** pueden sobrescribir `.env.local`.

**Activar el correo:** (1) crear una cuenta en [resend.com](https://resend.com); (2) en *Domains*, añadir el dominio y copiar en su DNS los registros que indica, hasta que diga *Verified*; (3) en *API Keys*, crear una con permiso *Sending access*; (4) guardar las dos variables en Vercel › Settings › Environment Variables (Production) y volver a publicar. Sin un dominio propio no se puede: Resend solo deja escribir a la dirección de la cuenta. Mientras falten, «Correo» abre el programa de correo de la persona y descarga el PDF.

Antes: `npm run lint && npm run typecheck && npm test && npm run build && npm run check:bundle`.

Después de desplegar, comprobar:
- PDF desde `/invoices/<id>`, desde un enlace público y desde el portal. El del enlace público está comprobado en producción (7 s en frío, menos de 1,5 s después).
- `curl -I https://<dominio>/login`: `content-security-policy` con `nonce-`, `strict-transport-security`.
- Instalar la PWA en un móvil, cerrar sesión y pulsar «Atrás»: no debe verse ningún dato.

El plan Hobby de Vercel es para uso personal y no comercial según sus condiciones: conviene revisarlo antes de usarlo como producto comercial.

## 3. Copias de seguridad
El plan gratuito de Supabase no ofrece copias descargables y pausa el proyecto tras una semana sin actividad.

```bash
npm run db:backup                       # backups/<fecha>/ con datos, usuarios y archivos
npm run db:restore -- backups/<fecha>   # ensayo: la restaura en memoria y compara todo
```

- **Frecuencia:** diaria, y siempre antes de una migración o importación. En Windows, con el Programador de tareas.
- **Contenido:** todas las tablas leídas en un mismo instante, lista de usuarios y archivos de los dos buckets, con hash. **Sin contraseñas.** Fuera quedan los límites de peticiones y las claves de idempotencia, que son temporales.
- **Custodia:** lleva datos financieros y bancarios reales. Guardarla cifrada y fuera de este equipo. `backups/` está excluida de Git.
- El ensayo comprueba hashes, igualdad de cada tabla y todas las claves foráneas, y muestra facturado y cobrado por negocio y moneda.

## 4. Recuperación en un proyecto nuevo
1. Crear el proyecto y aplicar las migraciones (§1).
2. `npm run db:restore -- backups/<fecha> --sql` escribe `restore.sql`.
3. Crear `.env.restore` con la URL y la clave secreta **del proyecto nuevo** y ejecutar `npm run db:restore -- backups/<fecha> --prepare .env.restore`: crea los usuarios con su mismo identificador y sube los archivos. Se niega si el destino es el proyecto actual o ya tiene datos.
4. Ejecutar `restore.sql` con `psql` (o en el SQL Editor si es pequeño). Va en una transacción y se niega si la base ya tiene organizaciones.
5. Cambiar las variables en Vercel y volver a desplegar. Cada persona crea su contraseña con «Olvidé mi contraseña».

**Probado:** copia real de staging restaurada en una base limpia con las mismas migraciones (33 tablas idénticas, 104 claves foráneas). **Sin probar:** el paso 3 y la carga en otro proyecto de Supabase, porque el plan gratuito no deja crear un tercero.

## 5. Mantenimiento
| Tarea | Comando | Cuándo |
|---|---|---|
| Comprobantes que nadie llegó a guardar | `npm run receipts:clean` (lista) y `-- --apply` (borra) | Mensual |
| Rendimiento con volumen | `npm run db:bench` | Al cambiar una consulta de reportes |
| Dependencias | `npm audit --omit=dev` | Mensual |

## 6. Riesgos residuales
| Riesgo | Alcance | Mitigación |
|---|---|---|
| El límite de intentos de la app no cubre a quien llama directamente a Supabase Auth con la clave pública | Fuerza bruta de contraseñas | Límites propios de Supabase; activar CAPTCHA si se ve abuso |
| Todas las peticiones de login salen de la IP del servidor | Supabase podría limitar a todos a la vez con mucho tráfico | Asumible con pocos usuarios |
| Una sesión robada sirve hasta que caduca su token (1 h por defecto) | Una cuenta | Cookie `httpOnly`; quitar el acceso a un miembro surte efecto al instante, porque lo comprueba la base |
| Contraseñas filtradas: la comprobación de Supabase es de pago | Una cuenta | Mínimo de longitud y límites de intentos |
| Sin segundo factor | Cuentas de propietario | Pendiente de decidir |
| `style-src 'unsafe-inline'` | Un atacante que ya inyecte HTML podría cambiar estilos, no ejecutar código | D-062 |

## 7. Corte: pasar de la v1 al sistema nuevo
**Ejecutado el 2026-12-26** para Nuxe Productions, con 98 de las 111 facturas (D-073). Los pasos sirven para añadir las que faltan: la importación solo añade lo nuevo.

1. Confirmar qué clientes son **agencias** y a qué cliente pertenecen las facturas que no lo tienen.
2. Dejar de registrar en la v1 y en Notion. Hacer una copia (§3).
3. Ejecutar las cinco consultas de `scripts/v1-export.sql` en el proyecto de la v1 (solo leen) y guardar cada resultado como CSV en `imports/`, que Git ignora.
4. Opcional, para tener el detalle y los enlaces de Drive: exportar la base de facturas de Notion como «Markdown & CSV» **con subpáginas**, descomprimirla en `imports/` y ejecutar `node scripts/notion-lines.mjs imports/<carpeta> imports/facturas.csv imports`. Escribe `lineas-notion.csv` completo (Notion donde las líneas suman el total; la v1 en las demás): se importa **en lugar de** `lineas.csv`.
5. En **Ajustes › Importar**, elegir el negocio y los archivos, y revisar «Origen frente a sistema». Importar solo cuando las diferencias estén explicadas.
6. Si se deja fuera la última factura, subir el próximo número en los ajustes del negocio (**Numeración**): la importación lo calcula con lo importado y repetiría un número ya usado.
7. Si algo está mal, **Deshacer**, corregir el archivo y repetir.
8. Registrar una tasa de cambio para las fechas de los gastos en HNL y EUR; sin ella quedan fuera de los totales en USD.
