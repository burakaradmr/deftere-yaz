// acik/ klasöründeki dosyaları veren küçük sunucu. Defter verisi buraya hiç gelmez, istek kaydı tutulmaz.
import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, relative, sep } from "node:path"

const KOK = join(import.meta.dirname, "acik")
const TUR = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2"
}
const BASLIK = {
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "Strict-Transport-Security": "max-age=31536000", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "microphone=(self), camera=(), geolocation=()", "Cache-Control": "no-cache"
}
const ozet = (x) => createHash("sha256").update(x).digest("hex").slice(0, 16)

// Dosyalar açılışta belleğe alınır; istekteki yol diske hiç uğramaz, klasör dışına çıkılamaz.
const dosyalar = new Map()
for (const d of readdirSync(KOK, { recursive: true, withFileTypes: true })) {
  const tam = join(d.parentPath, d.name), tur = TUR[extname(d.name)]
  if (d.isFile() && tur) dosyalar.set("/" + relative(KOK, tam).split(sep).join("/"), { icerik: readFileSync(tam), tur })
}
// Çevrimdışı kopyanın sürümü dosyaların özetidir: bir dosya değişince telefonlar yenisini alır.
const surum = ozet([...dosyalar].sort(([a], [b]) => (a < b ? -1 : 1)).map(([y, d]) => y + ozet(d.icerik)).join())
const sw = dosyalar.get("/defter/sw.js")
sw.icerik = Buffer.from(sw.icerik.toString().replace("__SURUM__", surum))
for (const d of dosyalar.values()) d.etiket = `"${ozet(d.icerik)}"`

const cevapla = (istek, yanit) => {
  const [yol] = (istek.url ?? "/").split("?")
  if (!["GET", "HEAD"].includes(istek.method)) return yanit.writeHead(405, { Allow: "GET, HEAD", ...BASLIK }).end()
  if (yol === "/defter") return yanit.writeHead(301, { Location: "/defter/", ...BASLIK }).end()
  const bulunan = dosyalar.get(yol.endsWith("/") ? yol + "index.html" : yol) ?? dosyalar.get(yol + ".html")
  const d = bulunan ?? dosyalar.get("/404.html")
  if (bulunan && istek.headers["if-none-match"]?.replace(/^W\//, "") === d.etiket) return yanit.writeHead(304, { ETag: d.etiket, ...BASLIK }).end()
  yanit.writeHead(bulunan ? 200 : 404, { "Content-Type": d.tur, "Content-Length": d.icerik.length, ETag: d.etiket, ...BASLIK })
  yanit.end(istek.method === "HEAD" ? undefined : d.icerik)
}
export const sunucu = createServer(cevapla)

if (process.argv[1] === import.meta.filename) {
  const { PORT = 8177, HOST = "127.0.0.1" } = process.env // HOST virgülle birden çok adres alabilir
  const hepsi = HOST.split(",").map((h, i) => (i ? createServer(cevapla) : sunucu).listen(PORT, h, () => console.log(`Deftere Yaz: http://${h}:${PORT}`)))
  for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { for (const x of hepsi) { x.close(); x.closeIdleConnections() } })
}
