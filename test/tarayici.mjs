// Gerçek tarayıcıda uçtan uca deneme. Kullanım: node test/tarayici.mjs [chromium|webkit] [genişlik]
// PLAYWRIGHT: playwright-core klasörü, TARAYICI: tarayıcı dosyası (ikisi de isteğe bağlı).
import assert from "node:assert/strict"
import { once } from "node:events"
import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { sunucu } from "../sunucu.mjs"

const [motor = "chromium", en = "390"] = process.argv.slice(2)
const pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright-core")
sunucu.listen(0, "127.0.0.1"); await once(sunucu, "listening")
const U = `http://127.0.0.1:${sunucu.address().port}/defter/`, tel = +en < 900, etiket = `${motor}-${en}`
const t = await pw[motor].launch({ executablePath: process.env.TARAYICI })
// iphone: webkit denemesinde ana ekran uyarısı da görünsün.
const ua = motor === "webkit" ? { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1" } : {}
const c = await t.newContext({ ...ua, viewport: { width: +en, height: tel ? 760 : 820 }, hasTouch: tel, locale: "tr-TR", acceptDownloads: true })
const p = await c.newPage(); p.setDefaultTimeout(5000)
const hata = []; p.on("pageerror", (e) => hata.push(e.message)); p.on("console", (m) => m.type() === "error" && hata.push(m.text()))
let say = 0
const BITTI = () => !document.querySelector("#satir").value && !document.querySelector("#yaz").disabled
const ok = (ad) => { say++; console.log("  ok  " + ad) }
const cek = (ad) => p.screenshot({ path: new URL(`../ekran-goruntuleri/${etiket}-${ad}.png`, import.meta.url).pathname })
const sigar = async (ad) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".sayfa,.kalem,dialog[open]")].every((e) => e.scrollWidth <= e.clientWidth + 1)), ad + ": yatay taşma")
const yaz = async (m) => { await p.fill("#satir", m); await p.press("#satir", "Enter"); await p.waitForFunction(BITTI) }
const satir = (ad) => p.locator("#kisiler li", { hasText: ad })
const tutar = async (ad) => (await satir(ad).locator(".tutar").textContent()).trim()
const defter = async () => { if (tel && await p.locator(".geri").isVisible()) await p.click(".geri") }

await p.goto(U); await p.waitForSelector(".ornek"); await sigar("boş"); await cek("1-bos")
const en2 = await p.evaluate(async () => { await document.fonts.ready; const c = document.createElement("canvas").getContext("2d"); const o = (f, m) => { c.font = `650 40px ${f}`; return c.measureText(m).width }; return ["Mehmet Işık", "1.280,50"].map((m) => [o("Atkinson, monospace", m), o("monospace", m), o("system-ui", m)]) })
for (const [a, m, s] of en2) assert.ok(Math.abs(a - m) > 2 && Math.abs(a - s) > 0.5, "yazı tipi yüklenmedi"); ok("harfler ve rakamlar kendi yazı tipinde")
assert.equal(await p.locator(".serit").count(), motor === "webkit" ? 1 : 0); ok("iPhone uyarısı yalnız iPhone'da")
await p.locator(".ornek", { hasText: "Mehmet abi 250 ekmek" }).click(); assert.equal(await p.inputValue("#satir"), "Mehmet abi 250 ekmek"); await p.waitForSelector("#onizleme.tamam"); await cek("2-onizleme"); ok("boş defterdeki örnek satıra geçiyor")
await p.click("#yaz"); await p.waitForSelector(".yazildi, #kisiler a"); assert.equal(await tutar("Mehmet Abi"), "250"); ok("yeni kişi ve ilk borç")
await yaz("mehmet abi 100 ödedi"); assert.equal(await tutar("Mehmet Abi"), "150"); ok("ödeme düştü")
await p.click("#haber button"); await p.waitForFunction(() => document.querySelector("#kisiler .tutar").textContent === "250"); assert.equal(await p.inputValue("#satir"), "mehmet abi 100 ödedi"); ok("geri al hem hesabı hem yazıyı geri getirdi")
await yaz("mehmet abi 100 ödedi"); await yaz("Mehmet usta 1.240,50 boya cuma verecek"); await yaz("ayşe teyze 85 süt yumurta"); await yaz("Kahveci Osman 640 çay şeker"); await yaz("Hüseyin kaya 2 çuval yem 1850")
await p.fill("#satir", "mehmet 40 su"); await p.waitForSelector(".kimler"); assert.equal(await p.locator("#onizleme.tamam").count(), 0); await cek("3-hangisi"); await p.press("#satir", "Enter"); assert.equal(await p.inputValue("#satir"), "mehmet 40 su"); ok("iki Mehmet varken yazmadı, sordu")
await p.locator(".kimler button", { hasText: "Mehmet Usta" }).click(); await p.waitForSelector("#onizleme.tamam"); await p.click("#yaz"); await p.waitForFunction(BITTI); assert.equal(await tutar("Mehmet Usta"), "1.280,50"); ok("seçilen kişiye yazıldı")
await p.fill("#satir", "ayşe teyze 85"); await p.click(".tur >> text=Verdi"); await p.fill("#satir", "ayşe teyze 85 "); assert.equal(await p.textContent(".tur [aria-pressed=true]"), "Verdi"); await p.click("#yaz"); await p.waitForFunction(BITTI); assert.equal(await tutar("Ayşe Teyze"), "0"); ok("borç/ödeme elle değişti")
await yaz('Fatma 30 <img src=x onerror=alert(1)>'); await yaz("Veli 0532 111 22 33"); await sigar("liste"); await cek("4-liste"); ok("telefon tek başına yazılabiliyor")
await yaz("Fatma 987654321,99 traktör"); const kesik = () => p.evaluate(() => [...document.querySelectorAll(".sayi,.tutar,#toplam b,.hesap__durum b")].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").length); assert.equal(await kesik(), 0); await sigar("büyük tutar"); await cek("8-buyuk"); await p.click("#haber button"); await p.waitForFunction(() => document.querySelector("#satir").value !== ""); await p.fill("#satir", ""); ok("dokuz haneli tutar kesilmeden sığıyor")
await satir("Fatma").locator("a").click(); await p.waitForSelector("#hesap table"); assert.equal(await p.locator("#hesap img").count(), 0); assert.match(await p.textContent("#hesap .ne"), /<img/); ok("yazıdaki HTML çalışmıyor"); await defter()
await satir("Mehmet Usta").locator("a").click(); await p.waitForSelector("#hesap table"); await yaz("tornavida 120"); assert.match(await p.textContent(".hesap__durum"), /1\.400,50/); ok("hesap açıkken adsız satır o kişiye")
await p.locator("#hesap td button", { hasText: "tornavida" }).click(); await cek("5-satir"); await p.click("dialog button:has-text(\"Üstünü çiz\")"); await p.waitForSelector(".cizik"); assert.equal(await p.locator("#haber:visible").count(), 0); assert.match(await p.textContent(".hesap__durum"), /1\.280,50/); await sigar("hesap"); await p.waitForTimeout(600); await cek("6-hesap"); ok("üstü çizilen satır duruyor, hesaptan düştü")
const wa = decodeURIComponent((await p.getAttribute(".hesap__is a", "href")).replaceAll("+", " ")); assert.match(wa, /hesabınız 1\.280,50\s₺/); assert.doesNotMatch(wa, /tornavida/); ok("WhatsApp yazısı doğru, çizili satır yok")
await p.click("[aria-label=\"Sözü kaldır\"]"); await p.waitForSelector(".hesap__soz", { state: "detached" }); await yaz("cuma verecek"); await p.waitForSelector(".hesap__soz"); await p.click("text=Hepsini ödedi"); await p.click("#yaz"); await p.waitForFunction(() => /kapalı/.test(document.querySelector(".hesap__durum").textContent)); assert.equal(await p.locator(".hesap__soz").count(), 0); ok("hesap kapandı, sözü de düştü")
await p.fill("#satir", "hesabı kapattı"); await p.press("#satir", "Enter"); assert.match(await p.textContent("#onizleme"), /borcu yok/); await p.fill("#satir", ""); ok("borcu olmayana sıfır ödeme yazılmıyor")
await p.click("text=Düzenle"); await p.fill("dialog input >> nth=0", "Mehmet Abi"); await p.click("dialog >> text=Kaydet"); assert.match(await p.textContent(".form-hata"), /Karışmasın/); await p.fill("dialog input >> nth=0", "Mehmet Usta"); await p.fill("dialog input >> nth=1", "12"); await p.click("dialog >> text=Kaydet"); assert.match(await p.textContent(".form-hata"), /05xx/); await p.fill("dialog input >> nth=1", "0533 444 55 66"); await p.click("dialog >> text=Kaydet"); await p.waitForFunction(() => !document.querySelector("dialog").open); assert.match(await p.getAttribute(".hesap__is a", "href"), /wa\.me\/905334445566/); ok("aynı ad ve bozuk telefon kabul edilmedi")
if (tel) { await p.goBack(); await p.waitForFunction(() => document.body.dataset.sayfa === "liste"); ok("telefonun geri tuşu deftere dönüyor") }
// yedek: indir, boş defterde yükle
await p.click("#ayar-ac"); await cek("7-ayar"); await p.click("dialog >> text=Dükkânın adı"); await p.fill("dialog input", "Ali Market"); await p.click("dialog >> text=Kaydet"); await p.waitForFunction(() => /Ali Market/.test(document.querySelector("#dukkan").textContent))
await p.evaluate(() => { navigator.canShare = () => false }); const yedekle = async (parola) => { await p.click("#ayar-ac"); await p.click("dialog >> text=Yedek al"); await p.fill("dialog input", parola); const [i] = await Promise.all([p.waitForEvent("download"), p.click("dialog button[type=submit]")]); return i }
await p.click("#ayar-ac"); await p.click("dialog >> text=Yedek al"); await p.fill("dialog input", "kısa"); await p.click("dialog button[type=submit]"); assert.match(await p.textContent(".form-hata"), /en az 6/); await p.click("dialog >> text=Vazgeç")
const gizliDosya = await readFile(await (await yedekle("çınar ağacı")).path(), "utf8"); assert.doesNotMatch(gizliDosya, /Mehmet|Ali Market|kisiler/); ok("parolalı yedeğin içi okunmuyor")
const ind = await yedekle(""); const yol = await ind.path(); const yedek = await readFile(yol, "utf8"); assert.equal(JSON.parse(yedek).ad, "Ali Market"); ok("yedek indi")
const onceki = await p.textContent("#toplam"); const c2 = await t.newContext({ viewport: { width: +en, height: 760 } }), q = await c2.newPage(); q.setDefaultTimeout(5000); await q.goto(U); await q.waitForSelector(".ornek"); await q.click("#ayar-ac"); await q.setInputFiles("dialog input[type=file]", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") }); assert.match(await q.textContent(".form-hata"), /yedeği değil/); await q.setInputFiles("dialog input[type=file]", { name: "y.json", mimeType: "application/json", buffer: Buffer.from(gizliDosya) }); await q.fill("dialog input", "yanlış parola"); await q.click("dialog >> text=Yükle"); await q.waitForSelector(".form-hata"); assert.match(await q.textContent(".form-hata"), /Parola yanlış/); await q.fill("dialog input", "çınar ağacı"); await q.click("dialog >> text=Yükle"); await q.waitForFunction((o) => document.querySelector("#toplam").textContent === o, onceki); assert.equal(await q.textContent("#dukkan"), "Ali Market"); await c2.close(); ok("parolalı yedek başka cihazda aynı toplamı verdi, yanlış parola ve bozuk dosya reddedildi")
// arama
await p.click("#ayar-ac"); await p.setInputFiles("dialog input[type=file]", { name: "a.json", mimeType: "application/json", buffer: Buffer.from(yedek) }); await p.waitForFunction(() => /zaten defterde/.test(document.querySelector("#haber").textContent)); ok("aynı yedek iki kez yüklenince satır çoğalmıyor")
await p.fill("#ara", "AYSE"); assert.equal(await p.locator("#kisiler a").count(), 1); await p.fill("#ara", "zzz"); assert.match(await p.textContent("#kisiler"), /kimse yok/); await p.fill("#ara", ""); assert.ok(await p.locator("#kisiler a").count() > 4); ok("arama büyük küçük harfe ve ş/s farkına takılmıyor")
// şifre
const tusla = async (x) => { for (const r of x) await p.locator(".kilit__tus button", { hasText: r }).click() }, soru = (m) => p.waitForFunction((x) => document.querySelector("#kilit").textContent.includes(x), m)
await p.click("#ayar-ac"); await p.click("dialog >> text=Şifre"); await tusla("1234"); await soru("Bir kez daha"); await tusla("1235"); await soru("aynı değildi"); await tusla("1234"); await soru("Bir kez daha"); await tusla("1234"); await p.waitForSelector("#kilit", { state: "hidden" })
await p.reload(); await soru("Şifreni yaz"); assert.doesNotMatch(await p.textContent("body"), /Mehmet|Ayşe|Ali Market/); await cek("9-kilit"); ok("şifreliyken sayfada defterden hiçbir şey yok")
await tusla("9999"); await soru("Şifre yanlış"); await tusla("1234"); await p.waitForSelector("#kisiler a"); assert.equal(await p.textContent("#toplam"), onceki); ok("yanlış şifre açmadı, doğrusu açtı")
await p.reload(); for (let i = 0; i < 5; i++) { await soru("Şifreni yaz"); await tusla("0000"); await p.waitForFunction(() => !document.querySelector(".kilit__nokta .dolu")) } await soru("Çok kez yanlış"); await p.keyboard.type("1234"); assert.ok(await p.locator("#kilit").isVisible()); await p.reload(); await soru("Çok kez yanlış"); ok("beş yanlışta bekletiyor, sayfayı yenilemek kurtarmıyor")
await p.click("text=Şifremi unuttum"); await p.click("dialog button:has-text(\"Defteri sil\")"); assert.match(await p.textContent(".form-hata"), /SİL yazmadan/); await p.click("dialog >> text=Vazgeç")
await p.evaluate(() => localStorage.removeItem("kilit-hata")); await p.reload(); await soru("Şifreni yaz"); await tusla("1234"); await p.waitForSelector("#kisiler a"); await p.click("#ayar-ac"); await p.click("dialog >> text=Şifre"); await soru("Şimdiki şifren"); await tusla("1234"); await p.click("dialog button:has-text(\"Kapat\")"); await p.waitForFunction(() => /kapatıldı/.test(document.querySelector("#haber").textContent)); await p.reload(); await p.waitForSelector("#kisiler a"); ok("şifre kapatıldı")
// internetsiz açılış
await p.evaluate(() => navigator.serviceWorker?.ready.then(() => true)).catch(() => {}); await p.reload(); await p.waitForSelector("#kisiler a")
if (motor === "chromium") { sunucu.closeAllConnections(); await new Promise((r) => sunucu.close(r)); await p.reload(); await p.waitForSelector("#kisiler a"); assert.equal(await p.textContent("#toplam"), onceki); await yaz("ayşe teyze 25 ekmek"); await p.reload(); await p.waitForSelector("#kisiler a"); assert.equal(await tutar("Ayşe Teyze"), "25"); hata.splice(0, hata.length, ...hata.filter((h) => !/ERR_CONNECTION|Failed to (load|fetch)|service ?worker/i.test(h))); ok("sunucu kapalıyken açıldı, yazdı, hatırladı") }
// WebKit'te ekran görüntüsü alan araç sayfaya stil ekler ve CSP bunu engeller; interactive-widget'ı yalnız Android bilir.
let cekim = 9
const kalan = hata.filter((h) => !(motor === "webkit" && (/interactive-widget/.test(h) || (/Refused to apply a stylesheet/.test(h) && cekim-- > 0))))
assert.deepEqual(kalan, []); console.log(`${etiket}: ${say} adım, hata yok`)
await t.close(); process.exit(0)
