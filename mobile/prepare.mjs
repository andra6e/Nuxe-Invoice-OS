/**
 * Prepara la app iOS: escribe `capacitor.config.json` y `www/` para la dirección de la web publicada.
 *   APP_URL=https://finanzas.ejemplo.com npm run sync
 * La app carga la web desde el servidor (D-070): aquí solo vive la pantalla que se ve sin conexión.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = process.argv[2] ?? dirname(fileURLToPath(import.meta.url))

function fail(message) {
  console.error(message)
  process.exit(1)
}

let url
try {
  url = new URL(process.env.APP_URL ?? '')
} catch {
  fail('Falta APP_URL con la dirección de la web publicada, por ejemplo https://finanzas.ejemplo.com')
}
// En el simulador se puede probar contra el equipo; en un teléfono, la sesión exige HTTPS.
if (url.protocol !== 'https:' && url.hostname !== 'localhost') fail('APP_URL tiene que empezar por https://')
if (url.pathname !== '/' || url.search || url.hash || url.username) fail('APP_URL va sin ruta ni parámetros')

const config = {
  // De ejemplo a propósito: App Store lo rechaza. El definitivo lo elige el Owner y ya no se puede cambiar.
  appId: 'com.example.sistemafinanciero',
  appName: 'Finanzas',
  webDir: 'www',
  loggingBehavior: 'debug',
  backgroundColor: '#121213',
  server: { url: url.origin, errorPath: 'offline.html' },
  // La web reconoce la app por esta marca: src/lib/native.ts.
  ios: { appendUserAgent: 'SistemaFinancieroApp/1', allowsLinkPreview: false },
}

const page = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Sin conexión</title>
    <style>
      body {
        margin: 0;
        min-height: 100dvh;
        display: grid;
        place-content: center;
        justify-items: center;
        gap: 12px;
        padding: 24px;
        box-sizing: border-box;
        background: #121213;
        color: #f2f2f3;
        font: 15px/22px -apple-system, system-ui, sans-serif;
        text-align: center;
      }
      h1 { margin: 0; font-size: 19px; font-weight: 500; }
      p { margin: 0; max-width: 300px; color: #a4a4aa; }
      a {
        margin-top: 8px;
        padding: 12px 20px;
        border-radius: 10px;
        background: #176aa0;
        color: #fff;
        text-decoration: none;
      }
    </style>
  </head>
  <body>
    <h1>No se pudo abrir</h1>
    <p>Revisa tu conexión. Tus datos no se guardan en este teléfono, así que hace falta internet para verlos.</p>
    <a href="${url.origin}/">Reintentar</a>
    <script>
      addEventListener('online', () => location.replace('${url.origin}/'))
    </script>
  </body>
</html>
`

mkdirSync(join(root, 'www'), { recursive: true })
writeFileSync(join(root, 'capacitor.config.json'), JSON.stringify(config, null, 2) + '\n')
// Capacitor exige un index.html aunque cargue la web del servidor.
for (const name of ['index.html', 'offline.html']) writeFileSync(join(root, 'www', name), page)
console.log(`Listo para ${url.origin}`)
