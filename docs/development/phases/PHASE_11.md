# Fase 11 · iOS (preparación)

**Estado:** Blocked (falta compilar y probar en un iPhone: hacen falta un Mac, una cuenta de Apple y la web publicada) · **Fecha:** 2026-12-26

## Objetivo
Dejar el sistema listo para empaquetarse como app iOS con Capacitor, sin afectar a la web y sin dar por hecha la App Store.

## Funcionalidades implementadas
- **Proyecto iOS** en `mobile/` (Capacitor 9, iOS 16+): icono, pantalla de inicio, permisos de cámara y fotos, manifiesto de privacidad, gesto de volver, cubierta en el selector de apps y pantalla sin conexión.
- **Archivos en la app:** PDF, PNG y CSV se entregan con «Compartir» y la copia temporal se borra; los comprobantes se abren fuera con un enlace de un minuto.
- **Enlaces:** invitaciones y recuperar contraseña pueden abrir la app.
- **Pantalla:** márgenes de la muesca y la barra inferior, horizontal, barra de estado según el tema.
- **También en la web:** los campos ya no amplían la página en iPhone, y con el teléfono en horizontal se puede llegar a Ajustes y a la cuenta.

## Archivos creados
- `mobile/` (`package.json`, `prepare.mjs`, `ios/`)
- `src/lib/native.ts`, `src/components/shell/native-bridge.tsx`, `src/app/.well-known/apple-app-site-association/route.ts`
- `docs/IOS.md`, `tests/unit/native.test.ts`

## Archivos modificados
`app/layout.tsx`, `globals.css`, `lib/supabase/proxy.ts`, `receipts/[kind]/[id]/route.ts`, `import-actions.tsx`, `print-button.tsx`, `invoice-frame.tsx`, `lib/paginate-document.ts`, y los márgenes de `app-frame`, `sidebar`, `dialog`, `toast`, `invoice-editor`, `business-settings-form` y las cabeceras de portal y acceso. `tsconfig`, ESLint, Prettier y `.env.example`.

## Componentes y módulos afectados
**Impacto en la Fase 3:** se corrigió un fallo grave del editor de facturas (ver problemas). El reparto en páginas del PDF no cambia.

## Tablas y relaciones de base de datos
Sin cambios.

## APIs y servicios
`GET /.well-known/apple-app-site-association` (404 sin `IOS_APP_ID`). `GET /receipts/<tipo>/<id>` con `Accept: application/json` devuelve la dirección firmada en vez de redirigir; los permisos son los mismos.

## Dependencias con otros módulos
Toda la web. Capacitor vive solo en `mobile/`: la web no suma dependencias.

## Decisiones técnicas
D-070, D-071.

## Problemas encontrados y soluciones
- **El editor de facturas se colgaba en pantallas de menos de 1280 px** si la factura tenía notas o condiciones de pago, desde el rediseño del PDF. La vista previa está oculta, todo mide 0 y el reparto en páginas no terminaba. Ahora no se reparte sin medidas y el algoritmo siempre avanza. No se vio antes porque los barridos móviles se quedaban en la pantalla de elegir negocio: ahora entran en todos los formularios.
- La vista previa del editor no se podía desplazar con el teclado. axe tampoco entraba en los formularios en la Fase 9: ahora sí, sin infracciones.
- Leyendo el código de Capacitor: no gestiona descargas (el PDF sustituiría a la app, sin forma de volver) y las pestañas nuevas van a Safari, que no tiene la sesión. Resuelto en un solo punto, `NativeBridge`.
- npm instala la CLI 8 si Node es menor que 24, sin avisar. El proyecto se generó con Node 24.

## Pruebas realizadas y resultados
- 359/359 pruebas (8 unitarias nuevas y 1 de reparto en páginas, que falla sin el arreglo); tipos, lint y compilación limpios; axe sin infracciones.
- **Chrome con la marca de la app, complementos simulados y márgenes de iPhone:** sesión persistente y `httpOnly`; el PDF que llega a «Compartir» pesa lo mismo que el de la web y se borra después; CSV; fallo con aviso; comprobante propio y ajeno (404); enlaces propios y ajenos; vertical y horizontal sin nada tapado.
- **Web normal:** sin cambios de cabecera, descargas ni impresión. Formularios a 390 y 820 px sin desborde.
- Proyecto de Xcode y archivos `plist` analizados con un lector: válidos. **El código Swift no se ha compilado.**

## Funcionalidades pendientes
- Compilar, firmar y pasar la prueba en dispositivo ([`../../IOS.md`](../../IOS.md) §3 y §6).
- Del Owner: identificador de la app, forma de distribución, eliminación de cuentas y política de privacidad (§5).
- Notificaciones: no se hacen; no hay avisos que enviar todavía.

## Criterios de aceptación
| Criterio | Estado |
|---|---|
| Compatibilidad evaluada y documentada | ✅ |
| Navegación, sesión, archivos, enlaces y márgenes adaptados y probados en simulación | ✅ |
| La web sigue igual y sin dependencias nuevas | ✅ |
| Configuración nativa y guía de compilación y publicación | ✅ |
| Compila en Xcode y pasa la prueba en un iPhone | ⬜ Requiere Mac, cuenta de Apple y la web publicada |
