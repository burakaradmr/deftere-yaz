// İnternetsiz açılış: uygulama dosyaları kurulurken saklanır, oradan verilir. Dosya değişince SURUM'ü artır.
const SURUM = "defter-1"
const DOSYALAR = ["./", "uygulama.css", "manifest.webmanifest", "font/AtkinsonHyperlegibleNext.ttf", "font/Figtree.ttf", "ikon/192.png", "ikon/180.png",
  "src/ekran.js", "src/ayristir.js", "src/para.js", "src/defter.js", "src/metin.js", "src/depo.js"]

self.addEventListener("install", (e) => e.waitUntil(caches.open(SURUM).then((c) => c.addAll(DOSYALAR.map((d) => new Request(d, { cache: "reload" })))).then(() => self.skipWaiting())))
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((a) => Promise.all(a.filter((x) => x.startsWith("defter-") && x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(caches.match(e.request.mode === "navigate" ? "./" : e.request, { cacheName: SURUM, ignoreSearch: true }).then((y) => y ?? fetch(e.request)))
})
