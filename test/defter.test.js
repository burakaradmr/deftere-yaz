import test from "node:test"
import assert from "node:assert/strict"
import { bakiye, enEskiBorc, hesapla, toplamAlacak, birlestir, yedekOku, yedekYaz, csv } from "../acik/src/defter.js"
import { hesapMesaji, sozYaz, telefonOku, yasYaz } from "../acik/src/metin.js"
import { rakamOku, yaz } from "../acik/src/para.js"

let n = 0
const k = (tur, tutar, gun, x = {}) => ({ id: "k" + ++n, kisi: "a", tur, tutar, aciklama: "", gun, yazildi: ++n, cizildi: null, ...x })
const kisi = (id, x = {}) => ({ id, ad: id.toUpperCase(), telefon: null, soz: null, acildi: 1, degisti: 1, ...x })

test("kuruşlar kaybolmaz", () => {
  const on = Array.from({ length: 1000 }, () => k("borc", 10, "2026-12-01"))
  assert.equal(bakiye(on), 10000)
  assert.equal(yaz(123456789), "1.234.567,89")
  assert.equal(yaz(250000), "2.500")
  assert.deepEqual(["2.400", "2.50", "2,5", "1.234.567,89", "12.34.5", "1e5", "-5", ""].map(rakamOku), [2400, 2.5, 2.5, 1234567.89, null, null, null, null])
})

test("üstü çizilen hesaba girmez", () => {
  assert.equal(bakiye([k("borc", 5000, "2026-12-01"), k("borc", 9000, "2026-12-02", { cizildi: 5 }), k("odeme", 2000, "2026-12-03")]), 3000)
})

test("ödeme en eski borçtan düşer", () => {
  const h = [k("borc", 5000, "2026-10-01"), k("borc", 7000, "2026-12-01")]
  assert.equal(enEskiBorc(h), "2026-10-01")
  assert.equal(enEskiBorc([...h, k("odeme", 4999, "2026-12-05")]), "2026-10-01")
  assert.equal(enEskiBorc([...h, k("odeme", 5000, "2026-12-05")]), "2026-12-01")
  assert.equal(enEskiBorc([...h, k("odeme", 12000, "2026-12-05")]), null)
})

test("fazla ödeyenin alacağı toplamı küçültmez, borç bitince söz düşer", () => {
  const soz = { tarih: "2026-12-20", tutar: null }
  const o = hesapla([kisi("a", { soz }), kisi("b", { soz })], [k("borc", 5000, "2026-12-01"), k("odeme", 9000, "2026-12-01", { kisi: "b" })], "2026-12-26")
  assert.equal(toplamAlacak(o), 5000)
  assert.deepEqual([o[0].soz.kalan, o[0].yas, o[1].soz, o[1].bakiye], [-6, 25, null, -9000])
})

test("yaz saati ve yıl dönümü gün sayısını bozmaz", () => {
  const o = hesapla([kisi("a")], [k("borc", 1, "2026-03-28")], "2026-03-30")
  assert.equal(o[0].yas, 2)
  assert.equal(hesapla([kisi("a")], [k("borc", 1, "2026-12-31")], "2027-01-01")[0].yas, 1)
})

test("iki telefonun defteri birleşir: çift kayıt olmaz, çizik kaybolmaz", () => {
  const ortak = k("borc", 100, "2026-12-01"), a2 = k("borc", 200, "2026-12-02"), b2 = k("odeme", 50, "2026-12-03")
  const a = { kisiler: [kisi("a", { ad: "Eski", degisti: 1 })], kayitlar: [ortak, a2] }
  const b = { kisiler: [kisi("a", { ad: "Yeni", degisti: 9 })], kayitlar: [{ ...ortak, cizildi: 7 }, b2] }
  for (const s of [birlestir(a, b), birlestir(b, a)]) {
    assert.deepEqual([s.kisiler.length, s.kisiler[0].ad, s.kayitlar.length, bakiye(s.kayitlar)], [1, "Yeni", 3, 150])
  }
  const bir = birlestir(a, b)
  assert.deepEqual(birlestir(bir, b).kayitlar.length, 3, "aynı yedek iki kez alınınca bir şey değişmez")
})

test("yedek gidiş dönüşte aynı kalır, bozuk ve yabancı dosya reddedilir", () => {
  const d = { ad: "Bakkal", kisiler: [kisi("a", { telefon: "5321112233", soz: { tarih: "2027-01-01", tutar: 500 } })], kayitlar: [k("borc", 100, "2026-12-01", { aciklama: "ekmek" })] }
  assert.deepEqual(yedekOku(yedekYaz(d)), d)
  const boz = (f) => { const y = JSON.parse(yedekYaz(d)); f(y); return () => yedekOku(JSON.stringify(y)) }
  for (const f of [(y) => { y.uygulama = "x" }, (y) => { y.surum = 2 }, (y) => { y.kayitlar[0].tutar = -5 }, (y) => { y.kayitlar[0].tutar = 1.5 }, (y) => { y.kayitlar[0].kisi = "yok" },
    (y) => { y.kayitlar[0].gun = "2026-13-01" }, (y) => { y.kisiler[0].id = "<img>" }, (y) => { y.kisiler[0].ad = " " }, (y) => { y.kayitlar[0] = null }]) assert.throws(boz(f), Error)
  assert.throws(() => yedekOku("merhaba"), /yedeği değil/)
  assert.throws(() => yedekOku("null"), /yedeği değil/)
  assert.equal(yedekOku(JSON.stringify({ ...JSON.parse(yedekYaz(d)), fazla: 1 })).fazla, undefined)
})

test("csv formül çalıştırmaz", () => {
  const c = csv([kisi("a", { ad: "=HYPERLINK(1)" })], [k("borc", 12345, "2026-12-01", { aciklama: 'a "b"; c' })])
  assert.match(c, /"01\.12\.2026";"'=HYPERLINK\(1\)";"a ""b""; c";"123,45";""/)
})

test("mesaj borcu olmayandan para istemez", () => {
  const b = [k("borc", 125000, "2026-12-01", { aciklama: "yem" }), k("borc", 900, "2026-12-02", { cizildi: 3, aciklama: "yanlış" })]
  const m = hesapMesaji("Ali Market", { ad: "Mehmet Abi" }, b)
  assert.match(m, /Merhaba Mehmet Abi, Ali Market defterinde hesabınız 1\.250\s₺\./)
  assert.doesNotMatch(m, /yanlış/)
  assert.doesNotMatch(hesapMesaji("", { ad: "X" }, [...b, k("odeme", 125000, "2026-12-03")]), /uğrarsanız|₺\.$/m)
})

test("telefon ve söz yazıları", () => {
  assert.deepEqual(["0532 111 22 33", "+90 (532) 111-22-33", "5321112233", "0242 111 22 33", "532"].map(telefonOku), ["5321112233", "5321112233", "5321112233", null, null])
  assert.deepEqual([-3, -1, 0, 1].map((kalan) => sozYaz({ tarih: "2026-12-26", kalan })), ["sözü 3 gün geçti", "sözü dün geçti", "bugün verecek", "yarın verecek"])
  assert.equal(yasYaz(95), "3 aydır açık")
})
