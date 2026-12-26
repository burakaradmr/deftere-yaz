import test from "node:test"
import assert from "node:assert/strict"
import { once } from "node:events"
import { request } from "node:http"
import { sunucu } from "../sunucu.mjs"

test("sunucu yalnız acik/ klasörünü verir", async (t) => {
  sunucu.listen(0, "127.0.0.1"); await once(sunucu, "listening"); t.after(() => { sunucu.closeAllConnections(); sunucu.close() })
  const { port } = sunucu.address(), al = (yol, o = {}) => fetch(`http://127.0.0.1:${port}${yol}`, { redirect: "manual", ...o })
  const ham = (path) => new Promise((ok) => request({ port, path, host: "127.0.0.1" }, (y) => { y.resume(); ok(y.statusCode) }).end())
  for (const y of ["/", "/defter/", "/gizlilik", "/src/ekran.js", "/defter/manifest.webmanifest", "/font/Figtree.woff2"]) assert.equal((await al(y)).status, 200, y)
  for (const y of ["/package.json", "/sunucu.mjs", "/.git/config", "/yok", "/constructor"]) assert.equal((await al(y)).status, 404, y)
  for (const y of ["/../package.json", "/%2e%2e/package.json", "//etc/passwd"]) assert.equal(await ham(y), 404, y)
  assert.equal((await al("/defter")).headers.get("location"), "/defter/")
  assert.equal((await al("/", { method: "POST" })).status, 405)
  const ilk = await al("/"); assert.match(ilk.headers.get("content-security-policy"), /default-src 'none'/)
  assert.equal((await al("/", { headers: { "If-None-Match": ilk.headers.get("etag") } })).status, 304)
  const sw = await (await al("/defter/sw.js")).text(); assert.doesNotMatch(sw, /__SURUM__/)
  for (const [, y] of sw.match(/const DOSYALAR = \[[^]*?\n\n/)[0].matchAll(/"(\/[^"]+)"/g)) assert.equal((await al(y)).status, 200, `sw: ${y}`)
})
