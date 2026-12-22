// Guarda la app entera para jugar sin conexión. Al cambiar cualquier archivo, sube VERSION.
const VERSION = '1';
const CACHE = `palabros-${VERSION}`;
const ARCHIVOS = [
  './', 'index.html', 'estilo.css', 'app.js', 'logica.js', 'manifest.webmanifest',
  'datos/4.txt', 'datos/5.txt', 'datos/6.txt', 'datos/7.txt', 'datos/8.txt',
  'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/icono-maskable-512.png', 'iconos/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('palabros-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE)
      .then(c => c.match(e.request, { ignoreSearch: true }))
      .then(r => r || fetch(e.request)),
  );
});
