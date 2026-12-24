// Service worker: appen virker offline. Lydfiler fra andre sider caches ikke (de streames).
// Hæv VERSION, når du ændrer filer, så brugerne får den nye udgave.
const VERSION = 'tre-cirkler-v8';
const SHELL = ['./', 'index.html', 'css/app.css', 'css/fonts.css', 'privatliv.html', 'js/app.js', 'js/util.js', 'js/store.js', 'js/content.js', 'js/player.js', 'js/circles.js', 'js/cards.js', 'js/phrases.js', 'content/actioncards.json',
  'content/meditations.json', 'content/courses.json', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/brand.js', 'js/pager.js', 'js/workbook.js', 'js/onboarding.js', 'content/arbejdsbog.json', 'icons/logo.png', 'icons/logo-ord.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/\.(mp3|m4a|wav|ogg|aac)$/i.test(url.pathname)) return; // lyd streames direkte
  // Indhold og kode: net først (så nyt indhold slår igennem), cache som reserve offline.
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
