/* BEAST service worker: served next to index.html. Classic script, no imports.
   tools/stamp.mjs rewrites VERSION and PRECACHE before each commit — never edit them by hand. */
const VERSION = '2acc0d9d9a';
const PREFIX = 'beast-'; // the origin is shared with other sites of the same host
const CACHE = PREFIX + VERSION;
const SCOPE = new URL('./', self.location).href;
const PRECACHE = [
  './css/app.css',
  './css/fuel.css',
  './css/library.css',
  './css/progress.css',
  './css/rig.css',
  './css/views.css',
  './icons/apple-touch-icon.png',
  './icons/favicon.svg',
  './icons/icon-1024-maskable.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './',
  './js/app.js',
  './js/core/audio.js',
  './js/core/dates.js',
  './js/core/device.js',
  './js/core/dom.js',
  './js/core/icons.js',
  './js/core/store.js',
  './js/core/units.js',
  './js/data/exercises.js',
  './js/data/nutrition.js',
  './js/data/program.js',
  './js/logic/exinfo.js',
  './js/logic/health.js',
  './js/logic/nutrition.js',
  './js/logic/program.js',
  './js/logic/progress.js',
  './js/logic/steps.js',
  './js/logic/weather.js',
  './js/rig/anims.js',
  './js/rig/rig.js',
  './js/ui/mark.js',
  './js/ui/sheet.js',
  './js/ui/startflow.js',
  './js/ui/weigh.js',
  './js/views/exercise.js',
  './js/views/fuel-body.js',
  './js/views/fuel-food.js',
  './js/views/fuel-log.js',
  './js/views/fuel-review.js',
  './js/views/fuel-sos.js',
  './js/views/fuel-ui.js',
  './js/views/fuel.js',
  './js/views/guide.js',
  './js/views/install.js',
  './js/views/library.js',
  './js/views/me.js',
  './js/views/player.js',
  './js/views/progress.js',
  './js/views/today.js',
  './js/views/train.js',
  './js/views/welcome.js',
  './manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        PRECACHE.map(async (path) => {
          const url = new URL(path, SCOPE);
          const bust = new URL(url);
          bust.searchParams.set('v', VERSION);
          const res = await fetch(bust, { cache: 'reload' }); // skip the host's 10-minute HTTP cache
          if (!res.ok) throw new Error(res.status + ' ' + path); // any miss fails the install; the old version keeps running
          // Store a clean copy: no redirect flag, no ?v= address.
          await cache.put(
            url,
            new Response(await res.arrayBuffer(), {
              headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' },
            }),
          );
        }),
      );
    })(),
  );
  // No skipWaiting() here: the page decides when, so a workout is never interrupted.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key); // only ever our own caches
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(SCOPE)) return; // weather etc. go straight to the network
  if (req.headers.has('range')) return;
  if (req.mode === 'navigate' && /\.\w+$/.test(new URL(req.url).pathname)) return; // real files such as cal/*.ics
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = req.mode === 'navigate' ? await cache.match(SCOPE) : await cache.match(req, { ignoreSearch: true });
      return hit || fetch(req);
    })(),
  );
});
