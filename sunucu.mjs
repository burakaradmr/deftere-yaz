// Dosyaları veren küçük sunucu. Yalnız aşağıdaki listedekiler açılır; defter verisi buraya hiç gelmez.
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"

const TUR = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", png: "image/png", ttf: "font/ttf", webmanifest: "application/manifest+json", txt: "text/plain; charset=utf-8" }
const DOSYA = new Set(["index.html", "uygulama.css", "manifest.webmanifest", "sw.js", "font/AtkinsonHyperlegibleNext.ttf", "font/Figtree.ttf", "font/OFL-Atkinson.txt", "font/OFL-Figtree.txt", "ikon/192.png", "ikon/512.png", "ikon/180.png", "ikon/maske.png",
  ...["ekran", "ayristir", "para", "defter", "metin", "depo"].map((d) => `src/${d}.js`)])
const BASLIK = {
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Permissions-Policy": "microphone=(self), camera=(), geolocation=()", "Cache-Control": "no-cache"
}

export const sunucu = createServer(async (istek, yanit) => {
  const yol = (istek.url ?? "/").split("?")[0].slice(1) || "index.html"
  if (!["GET", "HEAD"].includes(istek.method) || !DOSYA.has(yol)) return yanit.writeHead(404, { "Content-Type": TUR.txt, ...BASLIK }).end("Bulunamadı")
  const icerik = await readFile(new URL(yol, import.meta.url))
  yanit.writeHead(200, { "Content-Type": TUR[yol.split(".").at(-1)], "Content-Length": icerik.length, ...BASLIK }).end(istek.method === "HEAD" ? undefined : icerik)
})

if (process.argv[1] === import.meta.filename) {
  const { PORT = 8177, HOST = "127.0.0.1" } = process.env
  sunucu.listen(PORT, HOST, () => console.log(`Deftere Yaz: http://${HOST}:${PORT}`))
}
