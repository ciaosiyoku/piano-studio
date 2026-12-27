/* Lets the app open without a connection once it has been hosted on https.
   Change VERSION when you add, rename or remove files. */
const VERSION = 'piano-path-1.1.1';
const FILES = ['./', 'index.html', 'css/styles.css', 'manifest.webmanifest',
  ...['theory', 'songs', 'lessons-1', 'lessons-2', 'extras', 'audio', 'piano', 'notation', 'store', 'review', 'player', 'activities', 'app'].map((f) => `js/${f}.js`),
  ...['figtree', 'bricolage', 'music'].map((f) => `fonts/${f}.woff2`),
  ...['animals', 'balance', 'expression', 'fifths', 'fingers', 'handshape', 'landmarks', 'lefthand', 'lines-spaces', 'pedal', 'posture', 'rhythm', 'stepskip', 'icon-180', 'icon-192', 'icon-512'].map((f) => `img/${f}.png`), 'img/icon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('piano-path-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.includes('/audio/')) return; 
  /* Answer from the saved copy at once, and refresh it in the background for next time. */
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true }).then((hit) => {
    const net = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })));
});
