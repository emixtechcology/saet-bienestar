/* SAET Bienestar · Funcionamiento sin internet
   Guarda una copia de la app (pantallas, estilos y logo) en el teléfono. Si no hay señal, la app abre
   desde esa copia; lo que se captura queda en la cola del teléfono y se envía solo al volver la conexión.
   Las consultas al servidor (Apps Script) NO pasan por aquí: siempre van directo. */
const CACHE = 'saet-app-v22';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const r = await fetch('./index.html', { cache: 'reload' });
    await c.put('./index.html', r.clone());
    const html = await r.text();
    const archivos = [...html.matchAll(/(?:src|href)="([^":]+\.(?:js|css|svg|png|ico|json)(?:\?[^"]*)?)"/g)].map(m => m[1]);
    await Promise.all(archivos.map(a => fetch(a, { cache: 'reload' }).then(x => x.ok && c.put(a, x)).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);   // borra copias de versiones viejas
    await self.clients.claim();
  })());
});

/* Primero internet (para tener siempre lo más nuevo); si no hay señal, la copia guardada */
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('version.json')) return;   // version.json siempre directo
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await fetch(req, req.mode === 'navigate' ? { cache: 'no-store' } : undefined);   // la página siempre fresca, nunca de la memoria vieja del navegador
      if (r.ok) c.put(req.mode === 'navigate' ? './index.html' : req, r.clone());
      return r;
    } catch (err) {
      return (await c.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: req.mode === 'navigate' }))
        || (await c.match(req, { ignoreSearch: true }))
        || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
