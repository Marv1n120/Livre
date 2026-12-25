/* Fixum Service Worker: App offline nutzbar. Bei jeder Veröffentlichung VERSION hochzählen. */
const VERSION = 'fixum-v2';
const FILES = ['./', 'index.html', 'config.js', 'manifest.json', 'vendor/supabase.js', 'fonts/schibsted-grotesk-latin-wght-normal.woff2', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
// Nur eigene alte Speicher löschen: armoire und Lumi liegen unter derselben Adresse.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fixum-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const own = () => caches.open(VERSION);
  if (e.request.mode === 'navigate' || u.pathname.endsWith('config.js'))
    e.respondWith(fetch(e.request).then(r => { if (r.ok && !u.search) { const c = r.clone(); own().then(x => x.put(e.request, c)); } return r; })
      .catch(() => own().then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || c.match('index.html')))));
  else e.respondWith(own().then(c => c.match(e.request)).then(r => r || fetch(e.request)));
});
