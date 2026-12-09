const CACHE = 'got-__VERSION__';
const FILES = __FILES__;
// Hosts such as Cloudflare redirect /index.html to /. A cached response that came from a redirect cannot be served
// for a page load (the browser fails with ERR_FAILED), so every file is stored as a clean, non-redirected copy.
const clean = async r => {
  if (!r.ok) throw new Error('precache failed: ' + r.url + ' ' + r.status);
  return r.redirected ? new Response(await r.blob(), { status: 200, headers: r.headers }) : r;
};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c =>
  Promise.all(FILES.map(f => fetch(f, { cache: 'reload' }).then(clean).then(r => c.put(f, r)))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('got-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
// A new version waits until the user accepts it, so nothing reloads mid-sentence.
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreVary: true })).then(hit => hit || fetch(e.request).catch(() => caches.match('./index.html'))).then(r => r || new Response('Offline', { status: 503 })));
});
