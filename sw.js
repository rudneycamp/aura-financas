/* AURA Titanium — service worker. Só intercepta GET de mesma origem.
   HTML: rede primeiro (sempre a versão nova quando online), cache como reserva offline.
   Ícones/manifest: cache primeiro. Tudo de outras origens (Supabase, SimpleFIN, CDNs) passa direto. */
const VERSION = 'aura-v28';
const STATIC = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const isStatic = u => STATIC.some(f => u.pathname.endsWith('/' + f));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(['./'].concat(STATIC).map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k.startsWith('aura-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // nunca toca em Supabase/SimpleFIN/CDNs
  if (isStatic(url)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(ca => ca.put(req, c)); } return r; })));
    return;
  }
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(VERSION).then(ca => ca.put('./', c)); }
      return r;
    }).catch(() => caches.match('./').then(h => h || caches.match(req, { ignoreSearch: true }))));
  }
});
