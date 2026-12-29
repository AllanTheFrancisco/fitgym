// Guarda o app no aparelho para abrir sem internet na academia.
// Os vídeos são do YouTube e continuam precisando de conexão.
const CACHE = 'treino-v1';
const ARQUIVOS = ['./', 'index.html', 'style.css', 'data.js', 'pdf.js', 'app.js',
  'manifest.webmanifest', 'fonts/archivo.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Só apaga caches deste app: outros projetos no mesmo github.io dividem a origem.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('treino-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Responde na hora com a cópia salva e atualiza em segundo plano:
// uma versão nova publicada aparece na abertura seguinte.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const salvo = await c.match(e.request, { ignoreSearch: true });
    const rede = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (salvo) { e.waitUntil(rede.catch(() => {})); return salvo; }
    return rede;
  }));
});
