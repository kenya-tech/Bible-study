// Service worker: makes the site installable and keeps it readable offline.
// Built into /sw.js by tools/build.py.
const VERSION = "2027.01.02-1";
const SHELL = `stmonica-${VERSION}`;
const KEEP = "stmonica-library"; // Bible text, fonts and Firebase code
const FILES = [
  "./",
  "index.html",
  "home.html",
  "bible.html",
  "study.html",
  "reflections.html",
  "prayers.html",
  "community.html",
  "chat.html",
  "support.html",
  "account.html",
  "app.css?v=2027.01.02-1",
  "auth.css?v=2027.01.02-1",
  "bible/bible.css?v=2027.01.02-1",
  "modern.js?v=2027.01.02-1",
  "script.js?v=2027.01.02-1",
  "app.js?v=2027.01.02-1",
  "landing.js?v=2027.01.02-1",
  "bible/bible.js?v=2027.01.02-1",
  "prayers.js?v=2027.01.02-1",
  "donate.js?v=2027.01.02-1",
  "download.js?v=2027.01.02-1",
  "bible/topics.js",
  "vendor/lucide.min.js",
  "vendor/jspdf.umd.min.js",
  "assets/emblem.png",
  "manifest.webmanifest",
  "icons/icon-192.png"
];
const FIREBASE = ["app", "auth", "firestore"].map(n => `https://www.gstatic.com/firebasejs/13.0.0/firebase-${n}.js`);

self.addEventListener("install", event => event.waitUntil((async () => {
  const shell = await caches.open(SHELL);
  await shell.addAll(FILES.map(f => new Request(f, { cache: "reload" })));
  const keep = await caches.open(KEEP);
  await Promise.all(FIREBASE.map(url => keep.add(url).catch(() => {})));
  self.skipWaiting();
})()));

self.addEventListener("activate", event => event.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter(n => n.startsWith("stmonica-") && n !== SHELL && n !== KEEP).map(n => caches.delete(n)));
  await self.clients.claim();
})()));

async function cacheFirst(request) {
  const cache = await caches.open(KEEP);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

// Newest copy when online, saved copy when not.
async function networkFirst(request) {
  const cache = await caches.open(SHELL);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const hit = await cache.match(request) || await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    throw error;
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const library = url.pathname.endsWith("/bible/cpdv.json")
    || url.href.startsWith("https://www.gstatic.com/firebasejs/")
    || url.hostname.startsWith("fonts.");
  if (library) event.respondWith(cacheFirst(request));
  else if (url.origin === location.origin && !url.pathname.endsWith("version.json")) event.respondWith(networkFirst(request));
});
