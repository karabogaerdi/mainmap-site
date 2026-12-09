const VERSION = "be24fd4249";
const FILES = ["/", "/assets/app.js", "/assets/core-skf.js", "/assets/core.js", "/assets/fonts.css", "/assets/fonts/OFL.txt", "/assets/fonts/ibm-plex-mono-latin-400-normal.woff2", "/assets/fonts/ibm-plex-mono-latin-500-normal.woff2", "/assets/fonts/ibm-plex-mono-latin-ext-400-normal.woff2", "/assets/fonts/ibm-plex-mono-latin-ext-500-normal.woff2", "/assets/fonts/ibm-plex-sans-condensed-latin-500-normal.woff2", "/assets/fonts/ibm-plex-sans-condensed-latin-600-normal.woff2", "/assets/fonts/ibm-plex-sans-condensed-latin-700-normal.woff2", "/assets/fonts/ibm-plex-sans-condensed-latin-ext-500-normal.woff2", "/assets/fonts/ibm-plex-sans-condensed-latin-ext-600-normal.woff2", "/assets/fonts/ibm-plex-sans-condensed-latin-ext-700-normal.woff2", "/assets/fonts/ibm-plex-sans-latin-400-normal.woff2", "/assets/fonts/ibm-plex-sans-latin-500-normal.woff2", "/assets/fonts/ibm-plex-sans-latin-600-normal.woff2", "/assets/fonts/ibm-plex-sans-latin-ext-400-normal.woff2", "/assets/fonts/ibm-plex-sans-latin-ext-500-normal.woff2", "/assets/fonts/ibm-plex-sans-latin-ext-600-normal.woff2", "/assets/home.css", "/assets/home.js", "/assets/i18n.js", "/assets/icons/icon-180.png", "/assets/icons/icon-192.png", "/assets/icons/icon-32.png", "/assets/icons/icon-512.png", "/assets/img/ekran-atlas.webp", "/assets/img/ekran-simulator.webp", "/assets/img/urun-atlas.webp", "/assets/img/urun-simulator.webp", "/assets/methods-skf.js", "/assets/methods.js", "/assets/page.css", "/assets/render.js", "/assets/render3d.js", "/assets/showcase3d.js", "/assets/sim.css", "/assets/site.css", "/assets/skf-tables.js", "/assets/style.css", "/assets/tables.js", "/assets/units.js", "/assets/vendor/OrbitControls.js", "/assets/vendor/RoomEnvironment.js", "/assets/vendor/three-LICENSE.txt", "/assets/vendor/three.module.min.js", "/bilgi-merkezi/", "/bilgi-merkezi/rulman-montaji/", "/bilgi-merkezi/kaynaklar/", "/bilgi-merkezi/montaj-bilgileri/", "/bilgi-merkezi/montaj-bilgileri/eksenel-surme-yolu/", "/bilgi-merkezi/montaj-bilgileri/germe-ve-cekme-mansonlari/", "/bilgi-merkezi/montaj-bilgileri/hidrolik-somunlar/", "/bilgi-merkezi/montaj-bilgileri/isitarak-montaj/", "/bilgi-merkezi/montaj-bilgileri/konik-delikli-rulmanlar/", "/bilgi-merkezi/montaj-bilgileri/pompalar-enjektorler-ve-manometreler/", "/bilgi-merkezi/montaj-bilgileri/radyal-bosluk-azalmasi/", "/bilgi-merkezi/montaj-bilgileri/skf-drive-up-yontemi/", "/bilgi-merkezi/montaj-bilgileri/somun-sikma-acisi/", "/bilgi-merkezi/montaj-bilgileri/yag-enjeksiyonu-yontemi/", "/de/", "/de/produkte/", "/de/produkte/waelzlager-montagesimulator/", "/de/rechtliches/", "/de/rechtliches/cookie-richtlinie/", "/de/rechtliches/datenschutz/", "/de/rechtliches/impressum/", "/de/rechtliches/nutzungsbedingungen/", "/de/wissen/", "/de/wissen/waelzlagermontage/", "/de/wissen/montagehinweise/", "/de/wissen/montagehinweise/anziehwinkel-der-mutter/", "/de/wissen/montagehinweise/axialer-verschiebeweg/", "/de/wissen/montagehinweise/druckoelverfahren/", "/de/wissen/montagehinweise/hydraulikmuttern/", "/de/wissen/montagehinweise/lager-mit-kegeliger-bohrung/", "/de/wissen/montagehinweise/lagerluftverminderung/", "/de/wissen/montagehinweise/pumpen-injektoren-und-manometer/", "/de/wissen/montagehinweise/skf-drive-up-verfahren/", "/de/wissen/montagehinweise/spann-und-abziehhuelsen/", "/de/wissen/montagehinweise/warmmontage/", "/de/wissen/quellen/", "/en/", "/en/knowledge-centre/", "/en/knowledge-centre/bearing-mounting/", "/en/knowledge-centre/mounting-guide/", "/en/knowledge-centre/mounting-guide/adapter-and-withdrawal-sleeves/", "/en/knowledge-centre/mounting-guide/axial-drive-up/", "/en/knowledge-centre/mounting-guide/clearance-reduction/", "/en/knowledge-centre/mounting-guide/heat-mounting/", "/en/knowledge-centre/mounting-guide/hydraulic-nuts/", "/en/knowledge-centre/mounting-guide/lock-nut-tightening-angle/", "/en/knowledge-centre/mounting-guide/oil-injection-method/", "/en/knowledge-centre/mounting-guide/pumps-injectors-and-pressure-gauges/", "/en/knowledge-centre/mounting-guide/skf-drive-up-method/", "/en/knowledge-centre/mounting-guide/tapered-bore-bearings/", "/en/knowledge-centre/sources/", "/en/legal/", "/en/legal/cookie-policy/", "/en/legal/imprint/", "/en/legal/privacy-policy/", "/en/legal/terms-of-use/", "/en/products/", "/en/products/bearing-mounting-simulator/", "/manifest.webmanifest", "/urunler/", "/urunler/rulman-montaj-simulatoru/", "/yasal/", "/yasal/cerez-politikasi/", "/yasal/gizlilik-politikasi/", "/yasal/kullanim-kosullari/", "/yasal/kunye/"];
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
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("/")))
  );
});
