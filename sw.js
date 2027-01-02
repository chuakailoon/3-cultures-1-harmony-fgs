// 離線閱讀 offline reading. Pages and data: network first, so updates show. Pictures and fonts: saved copy first, refreshed behind.
const CACHE = 'harmony-v3';
const SHELL = ['./', 'index.html', 'data.js', 'ms.js', 'fonts/fonts.css', 'fonts/alegreya-400-0.woff2', 'fonts/alegreya-500-0.woff2', 'fonts/chiron-500-0.woff2', 'fonts/chiron-500-1.woff2', 'fonts/chiron-500-2.woff2', 'fonts/chiron-500-3.woff2', 'fonts/chiron-500-4.woff2', 'fonts/chiron-500-5.woff2', 'fonts/chiron-600-0.woff2', 'fonts/chiron-600-1.woff2', 'fonts/chiron-600-2.woff2', 'fonts/chiron-600-3.woff2', 'fonts/chiron-600-4.woff2', 'fonts/chiron-600-5.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('harmony-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => e.waitUntil(caches.open(CACHE).then(async c => {
  for (const u of e.data) if (!(await c.match(u))) await c.add(u).catch(() => {});
})));
const keep = (req, res) => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !font) return; // 字型另存於本站 the site's own fonts are cached like pictures
  if (font || /\.(jpg|webp|png|woff2)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => keep(req, res));
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      // 沒網路又沒看過原圖時，用縮圖 offline and never opened: show the small copy instead
      return net.catch(() => caches.match(req.url.replace('/img/', '/thumb/').replace(/\.\w+(\?.*)?$/, '.jpg')));
    }));
  } else {
    const saved = () => caches.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => keep(req, res));
    const slow = new Promise(r => setTimeout(r, 4000)).then(saved).then(hit => hit || net);
    e.respondWith(Promise.race([net, slow]).catch(saved));
  }
});