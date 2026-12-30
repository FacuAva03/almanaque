// Abre la app sin conexión. "Red primero": cada versión nueva llega al toque.
const CACHE = 'almanaque-v5';
const ARCHIVOS = ['./', './index.html', './styles.css', './manifest.webmanifest', './js/app.js', './js/store.js',
  './js/fechas.js', './js/objetivos.js', './js/objetivos-vista.js', './js/planes.js', './js/logos.js', './icons/icon-192.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  // En GitHub Pages el dominio se comparte con mis otras apps: solo se borran las cachés de esta.
  .then(ks => Promise.all(ks.filter(k => k.startsWith('almanaque-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(async () => {
    const c = await caches.open(CACHE);
    return (await c.match(e.request, { ignoreSearch: true })) || c.match('./index.html');
  }));
});
