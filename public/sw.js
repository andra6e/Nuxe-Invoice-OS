// Service worker mínimo: sin conexión muestra una página que lo explica. No guarda ninguna pantalla, respuesta
// ni archivo de la aplicación: los datos financieros nunca quedan en el dispositivo.
const CACHE = 'sf-offline-1'
const OFFLINE = '/offline.html'

async function keepOffline() {
  const cache = await caches.open(CACHE)
  if (!(await cache.match(OFFLINE))) await cache.add(new Request(OFFLINE, { cache: 'reload' }))
}

self.addEventListener('install', (event) => {
  event.waitUntil(keepOffline().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// Cerrar sesión vacía las cachés; la página de inicio de sesión pide reponer esta.
self.addEventListener('message', (event) => {
  if (event.data === 'offline') event.waitUntil(keepOffline())
})

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return
  event.respondWith(fetch(event.request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()))
})
