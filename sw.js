// Astrolabio — service worker: funciona sin conexión (app shell en caché, actualiza en segundo plano).
const VERSION = 'astrolabio-v2';
const SHELL = [
 "./",
 "./css/base.css",
 "./css/components.css",
 "./css/tokens.css",
 "./css/views.css",
 "./icon.svg",
 "./icons/apple-touch-180.png",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/maskable-512.png",
 "./icons/maskable.svg",
 "./index.html",
 "./js/analytics/budgets.js",
 "./js/analytics/csv.js",
 "./js/analytics/finance.js",
 "./js/analytics/graph.js",
 "./js/analytics/habits.js",
 "./js/analytics/ics.js",
 "./js/analytics/insights.js",
 "./js/analytics/projects.js",
 "./js/analytics/report.js",
 "./js/analytics/reviews.js",
 "./js/analytics/rules.js",
 "./js/analytics/scores.js",
 "./js/analytics/stats.js",
 "./js/analytics/streaks.js",
 "./js/analytics/time.js",
 "./js/areas.js",
 "./js/dates.js",
 "./js/format.js",
 "./js/main.js",
 "./js/persist.js",
 "./js/sanitize.js",
 "./js/seed.js",
 "./js/store.js",
 "./js/ui/art.js",
 "./js/ui/charts.js",
 "./js/ui/decorate.js",
 "./js/ui/dom.js",
 "./js/ui/habitctl.js",
 "./js/ui/motion.js",
 "./js/ui/repeat.js",
 "./js/ui/sky.js",
 "./js/views/calendar.js",
 "./js/views/constellation.js",
 "./js/views/finance.js",
 "./js/views/habits.js",
 "./js/views/ideas.js",
 "./js/views/projects.js",
 "./js/views/reports.js",
 "./js/views/settings.js",
 "./js/views/today.js",
 "./manifest.webmanifest"
];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && r.ok) cache.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }               // caché primero, actualiza detrás
    return (await net) || (req.mode === 'navigate' ? cache.match('./index.html') : Response.error());
  }));
});
