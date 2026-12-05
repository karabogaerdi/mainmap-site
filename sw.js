const VERSION = "1796454741";
const FILES = ["./","./assets/app.js","./assets/core-skf.js","./assets/core.js","./assets/fonts/OFL.txt","./assets/fonts/ibm-plex-mono-latin-400-normal.woff2","./assets/fonts/ibm-plex-mono-latin-500-normal.woff2","./assets/fonts/ibm-plex-mono-latin-ext-400-normal.woff2","./assets/fonts/ibm-plex-mono-latin-ext-500-normal.woff2","./assets/fonts/ibm-plex-sans-condensed-latin-500-normal.woff2","./assets/fonts/ibm-plex-sans-condensed-latin-600-normal.woff2","./assets/fonts/ibm-plex-sans-condensed-latin-700-normal.woff2","./assets/fonts/ibm-plex-sans-condensed-latin-ext-500-normal.woff2","./assets/fonts/ibm-plex-sans-condensed-latin-ext-600-normal.woff2","./assets/fonts/ibm-plex-sans-condensed-latin-ext-700-normal.woff2","./assets/fonts/ibm-plex-sans-latin-400-normal.woff2","./assets/fonts/ibm-plex-sans-latin-500-normal.woff2","./assets/fonts/ibm-plex-sans-latin-600-normal.woff2","./assets/fonts/ibm-plex-sans-latin-ext-400-normal.woff2","./assets/fonts/ibm-plex-sans-latin-ext-500-normal.woff2","./assets/fonts/ibm-plex-sans-latin-ext-600-normal.woff2","./assets/fonts.css","./assets/home.css","./assets/home.js","./assets/i18n.js","./assets/icons/icon-180.png","./assets/icons/icon-192.png","./assets/icons/icon-32.png","./assets/icons/icon-512.png","./assets/img/ekran-atlas.webp","./assets/img/ekran-simulator.webp","./assets/img/urun-atlas.webp","./assets/img/urun-simulator.webp","./assets/methods-skf.js","./assets/methods.js","./assets/page.css","./assets/render.js","./assets/render3d.js","./assets/showcase3d.js","./assets/sim.css","./assets/site.css","./assets/skf-tables.js","./assets/style.css","./assets/tables.js","./assets/units.js","./assets/vendor/OrbitControls.js","./assets/vendor/RoomEnvironment.js","./assets/vendor/three-LICENSE.txt","./assets/vendor/three.module.min.js","./bilgi-de.html","./bilgi-en.html","./bilgi.html","./cerez-politikasi-de.html","./cerez-politikasi-en.html","./cerez-politikasi.html","./gizlilik-de.html","./gizlilik-en.html","./gizlilik.html","./index.html","./kaynaklar-de.html","./kaynaklar-en.html","./kaynaklar.html","./kullanim-kosullari-de.html","./kullanim-kosullari-en.html","./kullanim-kosullari.html","./kunye-de.html","./kunye-en.html","./kunye.html","./manifest.webmanifest","./simulator.html"];
const CACHE = "rms-" + VERSION;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rms-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html")))
  );
});
