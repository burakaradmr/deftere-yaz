// İkonları, tanıtımdaki ekranları ve paylaşım resmini üretir (PNG): node test/resim.mjs <geçici klasör>
import { once } from "node:events"
import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { yedekYaz } from "../acik/src/defter.js"
import { sunucu } from "../sunucu.mjs"
import { ornekDefter } from "./ornek.mjs"

const yer = process.argv[2], pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright-core")
sunucu.listen(0, "127.0.0.1"); await once(sunucu, "listening")
const U = `http://127.0.0.1:${sunucu.address().port}`
const t = await pw.chromium.launch({ executablePath: process.env.TARAYICI })
const svg = await readFile(new URL("../acik/ikon/ikon.svg", import.meta.url), "utf8")
for (const [ad, en, kutu] of [["180", 180, "0 0 512 512"], ["192", 192, "0 0 512 512"], ["512", 512, "0 0 512 512"], ["maske", 512, "-70 -70 652 652"]]) {
  const p = await t.newPage({ viewport: { width: en, height: en } })
  await p.setContent(`<style>body{margin:0;background:#103a2a}svg{display:block}</style>${svg.replace('viewBox="0 0 512 512"', `viewBox="${kutu}" width="${en}" height="${en}"`)}`)
  await p.screenshot({ path: `${yer}/${ad}.png` }); await p.close()
}
const c = await t.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 2, locale: "tr-TR", reducedMotion: "reduce" }), p = await c.newPage()
await p.goto(U + "/defter/"); await p.waitForSelector(".ornek"); await p.click("#ayar-ac")
await p.setInputFiles("dialog input[type=file]", { name: "y.json", mimeType: "application/json", buffer: Buffer.from(yedekYaz(ornekDefter())) }); await p.waitForSelector("#kisiler a")
await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open("deftere-yaz"); r.onsuccess = () => { const x = r.result.transaction("ayar", "readwrite"); x.objectStore("ayar").put(Date.now(), "yedek"); x.oncomplete = ok } }))
await p.reload(); await p.waitForSelector("#kisiler a"); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${yer}/liste.png` })
await p.locator("#kisiler li", { hasText: "Mehmet Usta" }).locator("a").click(); await p.waitForSelector("#hesap table"); await p.screenshot({ path: `${yer}/hesap.png` })
const o = await t.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" }); await o.goto(U)
await o.evaluate(() => {
  document.querySelector("main").remove(); document.querySelector("footer").remove(); document.querySelectorAll(".ust .dugme, .giris__yazi .dugme, .d-ornek").forEach((e) => e.remove())
  document.querySelector(".acilis").style.minHeight = "630px"; document.querySelector("#d-yazi").value = "Mehmet abi 250 ekmek"; document.querySelector("#d-yazi").dispatchEvent(new Event("input"))
}); await o.evaluate(() => document.fonts.ready); await o.screenshot({ path: `${yer}/paylas.png` })
await t.close(); process.exit(0)
