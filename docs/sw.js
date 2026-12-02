// Tilawa service worker: installable, loads instantly on repeat visits, and lets surahs you've
// already opened be read offline. Audio is streamed, not cached. When the app's files change,
// open tabs are told so they can show "Updating app" and reload.
const VERSION = "tilawa-v20";
const SHELL = ["./", "index.html", "styles.css", "extras.css", "theme.css", "i18n.js", "i18n-extra.js", "app.js", "early.js", "onboarding.js", "recite.js", "ui.js", "prayer.js", "fb.js", "sync.js", "sheikh.js", "daily.js", "install.js", "content.js", "library.js", "update.js", "firebase-config.js", "manifest.webmanifest", "icons/icon-192.png"];
const SHELL_CACHE = VERSION + "-shell";
const DATA_CACHE = VERSION + "-data";
const DATA_HOSTS = ["api.alquran.cloud", "api.aladhan.com", "api.quran.com", "mp3quran.net", "fonts.googleapis.com", "fonts.gstatic.com", "www.gstatic.com"];

self.addEventListener("install", (e) => {
  // Cache each file on its own so one missing file can't stop the worker from installing.
  e.waitUntil(
    caches.open(SHELL_CACHE)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function etagChanged(oldRes, newRes) {
  const a = oldRes && oldRes.headers.get("etag");
  const b = newRes.headers.get("etag");
  return !!(a && b && a !== b);
}

function tellPages() {
  return self.clients.matchAll({ type: "window", includeUncontrolled: true })
    .then((list) => list.forEach((c) => c.postMessage({ type: "APP_UPDATED" })));
}

// Serve from cache straight away and refresh it in the background.
function staleWhileRevalidate(req, cacheName, notifyOnChange) {
  return caches.open(cacheName).then(async (cache) => {
    const cached = await cache.match(req);
    const freshReq = notifyOnChange ? new Request(req, { cache: "no-cache" }) : req;
    const network = fetch(freshReq).then((res) => {
      if (res.ok && notifyOnChange && cached && etagChanged(cached, res)) tellPages();
      if (res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never touch audio, Firebase auth/Firestore traffic, or range requests.
  if (/\.mp3($|\?)/.test(url.pathname) || req.headers.has("range")) return;
  if (/googleapis\.com$/.test(url.hostname) && url.hostname !== "fonts.googleapis.com") return;
  if (url.pathname.startsWith("/__/") || url.searchParams.has("oobCode")) return; // Firebase Hosting reserved URLs (auth handler)

  // App shell: instant from cache, refreshed in the background; open pages are told when something changed.
  if (url.origin === self.location.origin) {
    e.respondWith(staleWhileRevalidate(req, SHELL_CACHE, true).then((r) => r || caches.match("index.html")));
    return;
  }

  // Quran text, reciter list, fonts, SDK: stale-while-revalidate.
  if (DATA_HOSTS.includes(url.hostname)) {
    e.respondWith(staleWhileRevalidate(req, DATA_CACHE, false));
  }
});
