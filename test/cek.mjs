// Uydurma defterle ekran görüntüsü alır: node test/cek.mjs <klasör>
import { once } from "node:events"
import { createRequire } from "node:module"
import { yedekYaz } from "../acik/src/defter.js"
import { sunucu } from "../sunucu.mjs"
import { ornekDefter } from "./ornek.mjs"

const yer = process.argv[2]
const pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright-core")
sunucu.listen(0, "127.0.0.1"); await once(sunucu, "listening")
const U = `http://127.0.0.1:${sunucu.address().port}/defter/`
const t = await pw.chromium.launch({ executablePath: process.env.TARAYICI })
await Promise.all([[390, 844], [1280, 800], [320, 568]].map(async ([w, h]) => {
  const p = await (await t.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 900 ? 2 : 1, hasTouch: w < 900, locale: "tr-TR", reducedMotion: "reduce" })).newPage()
  p.setDefaultTimeout(6000); p.on("pageerror", (e) => console.log(w, "HATA", e.message)); p.on("console", (m) => m.type() === "error" && console.log(w, m.text()))
  const cek = (ad) => p.screenshot({ path: `${yer}/${w}-${ad}.png` })
  await p.goto(U); await p.waitForSelector(".ornek"); await cek("bos")
  await p.click("#ayar-ac"); await p.setInputFiles("dialog input[type=file]", { name: "y.json", mimeType: "application/json", buffer: Buffer.from(yedekYaz(ornekDefter())) })
  await p.waitForSelector("#kisiler a"); await p.reload(); await p.waitForSelector("#kisiler a"); await cek("liste")
  await p.fill("#satir", "ayşe teyze 120 ekmek süt"); await cek("onizleme"); await p.fill("#satir", "")
  await p.click("#ayar-ac"); await cek("ayar")
  await p.click("dialog >> text=Yedek al"); await cek("yedek"); await p.click("dialog >> text=Vazgeç")
  await p.locator("#kisiler li", { hasText: "Mehmet Usta" }).locator("a").click(); await p.waitForSelector("#hesap table"); await cek("hesap")
  await p.click("#hesap td button"); await cek("satir"); await p.click("dialog >> text=Vazgeç")
  if (w < 900) await p.click(".geri")
  await p.click("#ayar-ac"); await p.click("dialog >> text=Şifre"); await p.waitForSelector("#kilit button"); await p.keyboard.type("12"); await cek("kilit")
}))
await t.close(); process.exit(0)
