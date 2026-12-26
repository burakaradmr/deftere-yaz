// İnternetsiz açılış: uygulama dosyaları kurulurken saklanır, oradan verilir. Sürümü sunucu dosyaların özetinden yazar.
const SURUM = "defter-__SURUM__"
const DOSYALAR = ["/defter/", "/defter/uygulama.css", "/defter/manifest.webmanifest", "/temel.css",
  "/font/AtkinsonHyperlegibleNext.woff2", "/font/Figtree.woff2", "/font/InterTL.woff2", "/ikon/ikon.svg", "/ikon/192.png", "/ikon/180.png",
  ...["ekran", "dom", "kilit", "sifre", "ayristir", "para", "defter", "metin", "depo"].map((d) => `/src/${d}.js`)]

self.addEventListener("install", (e) => e.waitUntil(caches.open(SURUM)
  .then((c) => c.addAll(DOSYALAR.map((d) => new Request(d, { cache: "reload" }))))
  .then(() => self.skipWaiting())))

self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((a) => Promise.all(a.filter((x) => x.startsWith("defter-") && x !== SURUM).map((x) => caches.delete(x))))
  .then(() => self.clients.claim())))

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(caches.match(e.request, { cacheName: SURUM, ignoreSearch: true }).then((y) => y ?? fetch(e.request)))
})
