import test from "node:test"
import assert from "node:assert/strict"
import { coz, kilitUyar, kilitYap, sifrele, sifreliMi } from "../acik/src/sifre.js"

test("parolalı yedek yalnız doğru parolayla açılır", async () => {
  const kutu = sifreliMi(await sifrele("Mehmet Abi 250 ₺", "çınar ağacı"))
  assert.equal(await coz(kutu, "çınar ağacı"), "Mehmet Abi 250 ₺")
  await assert.rejects(coz(kutu, "çınar agacı"), /Parola yanlış/)
  await assert.rejects(coz({ ...kutu, veri: "AAAA" + kutu.veri.slice(4) }, "çınar ağacı"), /Parola yanlış/)
  await assert.rejects(coz({ ...kutu, tur: 1e12 }, "çınar ağacı"), /bozuk/)
})
test("aynı parola her yedekte başka dosya üretir, düz yedek parolalı sanılmaz", async () => {
  assert.notEqual(await sifrele("a", "parola"), await sifrele("a", "parola"))
  assert.equal(sifreliMi('{"uygulama":"deftere-yaz","surum":1}'), null)
  assert.equal(sifreliMi("bozuk"), null)
})
test("şifrenin kendisi saklanmaz", async () => {
  const k = await kilitYap("4821")
  assert.ok(!JSON.stringify(k).includes("4821"))
  assert.equal(await kilitUyar("4821", k), true)
  assert.equal(await kilitUyar("4822", k), false)
})
