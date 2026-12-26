# App iOS

Para quien compile y publique la app. **Estado real:** el proyecto está preparado en `mobile/`, pero nunca se ha compilado ni abierto en un iPhone: hace falta un Mac. No está listo para la App Store (§5).

## 1. Cómo funciona
`mobile/` es una app Capacitor 9 que abre la web publicada en pantalla completa (D-070). No contiene copia de la web ni datos: cada despliegue de la web actualiza la app sin pasar por Apple. Tiene su propio `package.json`; la web no depende de ella.

| Tema | En la app |
|---|---|
| Sesión | La misma cookie `httpOnly` y `Secure` de la web, guardada en el espacio privado de la app. JavaScript no puede leerla y no se copia a ningún otro almacén |
| PDF, PNG y CSV | iOS no descarga desde una web incrustada: el archivo se entrega con «Compartir» (Archivos, correo, WhatsApp, imprimir) y la copia temporal se borra |
| Comprobantes y enlaces de Drive | Se abren en Safari. El comprobante usa un enlace firmado de un minuto |
| Botones «Imprimir» | Ocultos: el WebView no imprime. Se imprime desde «Compartir» |
| Invitaciones y contraseña | Sus enlaces abren la app (§4) |
| Sin conexión | Pantalla propia con «Reintentar». No hay datos sin conexión, a propósito |
| Selector de apps | Una cubierta tapa los importes en la miniatura |
| Atrás | Deslizar desde el borde izquierdo |

La web reconoce la app por la marca `SistemaFinancieroApp/` del navegador. **Solo cambia la interfaz**; los permisos los decide la base, igual que en la web.

## 2. Requisitos
- Mac con **Xcode 27** y **Node 24**, según la [documentación de Capacitor 9](https://capacitorjs.com/docs/getting-started/environment-setup). iOS 16 o posterior. Con Node 22, npm instala la CLI 8 sin avisar y el proyecto no coincide.
- Cuenta del **Apple Developer Program** (de pago).
- La web publicada con HTTPS (`DEPLOYMENT.md` §2). La sesión no funciona por HTTP en un teléfono.

## 3. Compilar
```bash
cd mobile
npm ci
APP_URL=https://<dominio> npm run sync   # escribe la configuración y sincroniza iOS
npm run open                             # abre Xcode
```
En Xcode, *Signing & Capabilities*: elegir el equipo y cambiar el **Bundle Identifier**. `com.example.sistemafinanciero` es de ejemplo; el definitivo lo elige el Owner y no se puede cambiar después de publicar. Repetir `npm run sync` si cambia la dirección o se actualiza Capacitor.

## 4. Enlaces que abren la app
1. En Xcode, añadir *Associated Domains*: `applinks:<dominio>` y `webcredentials:<dominio>`.
2. En Vercel, `IOS_APP_ID` = `<Team ID>.<Bundle Identifier>`. Sin ella, `/.well-known/apple-app-site-association` responde 404.
3. En Supabase, *Authentication › Email Templates › Reset Password*, usar este enlace: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/restablecer`. El enlace por defecto solo sirve en el navegador donde se pidió, así que falla si se pide en la app y se abre en Safari. Requiere el SMTP propio de `DEPLOYMENT.md` §1.

Las facturas compartidas (`/f/…`) se abren siempre en el navegador: quien las recibe no tiene la app.

## 5. Antes de publicar
| Punto | Situación |
|---|---|
| Probar en un iPhone la lista del §6 | Pendiente |
| Norma 4.2: la app debe ser más que «una web reempaquetada» | **Riesgo alto de rechazo.** Alternativas: TestFlight para el equipo o distribución [no listada](https://developer.apple.com/support/unlisted-app-distribution/), que también pasa por la revisión |
| Norma 5.1.1(v): si se crean cuentas en la app, hay que poder eliminarlas | No existe. Aceptar una invitación crea una cuenta. Hay que decidir qué se borra, porque el historial financiero y la auditoría se conservan |
| Política de privacidad enlazada en la ficha y dentro de la app | No existe |
| Norma 2.1: cuenta de demostración para el revisor | Crear una organización con datos ficticios |
| Norma 3.1.3(c), si se cobra por el sistema: venta directa a empresas | Confirmar el texto vigente antes de enviar |
| SDK: desde abril de 2027, iOS 27 | Se cumple con Xcode 27 |
| Cuestionario de privacidad y de cifrado | Lo responde el Owner en App Store Connect |

Normas consultadas el 2026-12-26 en [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/). Cambian: releerlas al enviar.

Capacitor desaconseja `server.url` en producción. Se acepta porque la web se dibuja en el servidor (D-070); la consecuencia es que sin conexión no hay app.

## 6. Prueba en el dispositivo
1. Entrar, cerrar la app del todo y volver: la sesión sigue. Salir y deslizar hacia atrás: no se ve nada.
2. PDF, PNG y CSV: compartir, guardar en Archivos y en Fotos, y cancelar.
3. Adjuntar un comprobante con la cámara. Las fotos de más de 4 MB se rechazan con aviso.
4. Abrir un comprobante, un enlace de Drive, una invitación desde Mail y el correo de recuperar contraseña.
5. Modo avión al abrir y a mitad de uso. Muesca, barra inferior y horizontal. Temas claro y oscuro. VoiceOver.
6. Teclado: los campos del editor de facturas y de los diálogos no quedan tapados.
