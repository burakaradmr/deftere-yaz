import test from "node:test"
import assert from "node:assert/strict"
import { ayristir, eksik } from "../acik/src/ayristir.js"

const bugun = new Date(2026, 11, 26) // cumartesi
const kisiler = ["Mehmet Abi", "Ayşe Teyze", "Ali", "Mehmet Usta", "Hüseyin Kaya", "Can"].map((ad, i) => ({ id: String(i), ad }))
const a = (m, k = kisiler) => ayristir(m, { kisiler: k, bugun })
const oz = (s) => [s.kisi?.ad ?? s.yeniAd ?? s.adaylar.map((x) => x.ad), s.tur, s.tutar, s.aciklama]

test("günlük satırlar", () => {
  for (const [m, ...b] of [
    ["Mehmet abi 250 ekmek", "Mehmet Abi", "borc", 25000, "ekmek"],
    ["mehmet abi 250 lira ekmek süt aldı", "Mehmet Abi", "borc", 25000, "ekmek süt"],
    ["ayse teyze 500 odedi", "Ayşe Teyze", "odeme", 50000, ""],
    ["Ayşe teyzeden 500 aldım", "Ayşe Teyze", "odeme", 50000, ""],
    ["Mehmet abi 3 çuval yem 2.400", "Mehmet Abi", "borc", 240000, "3 çuval yem"],
    ["Ali'ye 120 tl yaz", "Ali", "borc", 12000, ""],
    ["Ali’nin hesabına 75,50 çay", "Ali", "borc", 7550, "çay"],
    ["250 lira Ali ekmek", "Ali", "borc", 25000, "ekmek"],
    ["Ali 5 ekmek 60", "Ali", "borc", 6000, "5 ekmek"],
    ["Ali 60 lira 5 ekmek", "Ali", "borc", 6000, "5 ekmek"],
    ["Ali 120 lira 50 kuruş şeker", "Ali", "borc", 12050, "şeker"],
    ["Ali ₺80 kola", "Ali", "borc", 8000, "kola"],
    ["Ali 80₺ kola.", "Ali", "borc", 8000, "kola"],
    ["Ali 3x15 simit", "Ali", "borc", 4500, "simit"],
    ["hüseyin kaya 1200 mazot", "Hüseyin Kaya", "borc", 120000, "mazot"],
    ["Hüseyin 1200 mazot", "Hüseyin Kaya", "borc", 120000, "mazot"],
    ["Ali 200 getirdi", "Ali", "odeme", 20000, ""]
  ]) assert.deepEqual(oz(a(m)), b, m)
})

test("yazıyla tutar (sesle söylenince)", () => {
  for (const [m, t] of [
    ["Ali yüz elli lira ekmek", 15000], ["Ali iki bin beş yüz yem", 250000], ["Ali bin iki yüz", 120000], ["Ali iki yüz elli", 25000],
    ["Ali bir buçuk bin lira", 150000], ["Ali 2 bin", 200000], ["Ali 1,5 bin", 150000], ["Ali doksan dokuz lira", 9900],
    ["Ali bin lira", 100000], ["Ali otuz beş bin altı yüz yirmi", 3562000], ["Ali on lira", 1000]
  ]) assert.equal(a(m).tutar, t, m)
})

test("miktar tutar sanılmaz", () => {
  assert.equal(a("Ali 3 kilo peynir").tutar, null)
  assert.equal(eksik(a("Ali 3 kilo peynir")), "tutar")
  assert.equal(a("Ali bir ekmek").tutar, null)
  assert.equal(a("Ali bir ekmek").aciklama, "bir ekmek")
  assert.deepEqual(oz(a("Ali 2 paket sigara 160 çakmak")), ["Ali", "borc", 16000, "2 paket sigara çakmak"])
})

test("iki olası tutar varsa söyler", () => {
  assert.equal(a("Ali 40 ekmek 60 süt").fazlaSayi, true)
  assert.equal(a("Ali 5 kilo un 60").fazlaSayi, false)
})

test("aynı adlı iki kişi varsa seçtirir, hitap ayırır", () => {
  const s = a("Mehmet 100 ekmek")
  assert.equal(s.kisi, null)
  assert.deepEqual(s.adaylar.map((x) => x.ad), ["Mehmet Abi", "Mehmet Usta"])
  assert.equal(eksik(s), "kim")
  assert.equal(a("Mehmet usta 100").kisi.ad, "Mehmet Usta")
  assert.equal(a("Mehmet dayı 100").kisi, null)
  assert.equal(a("Mehmet dayı 100").yeniAd, "Mehmet Dayı")
})

test("benzeyen ama başka ad", () => {
  const s = a("Aliye 100 ekmek")
  assert.equal(s.yeniAd, "Aliye", "yeni kişi seçeneği de sunulur")
  assert.equal(a("Canan 100 ekmek").kisi, null)
  assert.equal(a("Canan 100 ekmek").yeniAd, "Canan")
  assert.equal(a("Alican 100").kisi, null)
  const ikisi = [...kisiler, { id: "x", ad: "Aliye" }]
  assert.equal(a("Aliye 100", ikisi).kisi.ad, "Aliye")
})

test("yeni kişi", () => {
  for (const [m, ad, ac] of [
    ["Fatma abla 90 deterjan", "Fatma Abla", "deterjan"], ["fatma 90 deterjan", "Fatma", "deterjan"], ["fatma deterjan 90", "Fatma", "deterjan"],
    ["veli yılmaz 300 gübre", "Veli Yılmaz", "gübre"], ["Kahveci Osman'a 45 çay", "Kahveci Osman", "çay"], ["ışık 20 su", "Işık", "su"], ["İsmail 20 su", "İsmail", "su"]
  ]) { const s = a(m); assert.deepEqual([s.yeniAd, s.aciklama, s.kisi], [ad, ac, null], m) }
})

test("ödeme sözleri", () => {
  for (const [m, t] of [
    ["Ali cuma ödeyecek", "2027-01-01"], ["Ali yarın verecek", "2026-12-27"], ["Ali haftaya verecek", "2027-01-02"], ["Ali cumartesi ödeyecek", "2027-01-02"],
    ["Ali ayın 15'inde ödeyecek", "2027-01-15"], ["Ali 28'inde verecek", "2026-12-28"], ["Ali ay başında ödeyecek", "2027-01-01"], ["Ali ay sonunda ödeyecek", "2026-12-31"],
    ["Ali 5 ocakta ödeyecek", "2027-01-05"], ["Ali pazartesiye ödeyecek", "2026-12-28"], ["Ali haftaya salı ödeyecek", "2026-12-29"], ["Ali öbür gün verecek", "2026-12-28"]
  ]) { const s = a(m); assert.deepEqual([s.tur, s.soz?.tarih, s.tutar, eksik(s)], ["soz", t, null, null], m) }
  assert.deepEqual(a("Ali cuma 500 verecek").soz, { tarih: "2027-01-01", tutar: 50000 })
  const hem = a("Ali 120 ekmek cuma verecek")
  assert.deepEqual([hem.tur, hem.tutar, hem.soz.tarih, hem.aciklama], ["borc", 12000, "2027-01-01", "ekmek"])
  assert.equal(eksik(a("Ali ödeyecek")), "gun")
})

test("31 çeken gün kısa ayda son güne iner", () => {
  assert.equal(ayristir("Ali 31'inde ödeyecek", { kisiler, bugun: new Date(2027, 1, 3) }).soz.tarih, "2027-02-28")
})

test("hesabı kapattı", () => {
  const s = a("Ali hesabı kapattı")
  assert.deepEqual([s.kisi.ad, s.tur, s.hepsi, s.tutar, eksik(s)], ["Ali", "odeme", true, null, null])
  assert.deepEqual([a("Ali 500 verdi kapattı").hepsi, a("Ali 500 verdi kapattı").tutar], [false, 50000])
})

test("eksik ve bozuk girdi uydurulmaz", () => {
  assert.equal(eksik(a("")), "kim")
  assert.equal(eksik(a("250")), "kim")
  assert.equal(eksik(a("Ali")), "tutar")
  assert.equal(a("Ali 0 ekmek").tutar, null)
  assert.equal(a("Ali 99999999999999").tutar, null)
  assert.equal(a("Ali -50").tutar, null)
  assert.doesNotThrow(() => a("<script>alert(1)</script> 5 '''' ₺₺ × × x 3x"))
})

test("borçtan düşme, iade ve kalan", () => {
  assert.deepEqual(oz(a("ali borcundan 300 düştü")), ["Ali", "odeme", 30000, ""])
  assert.deepEqual(oz(a("ali 300 düş")), ["Ali", "odeme", 30000, ""])
  assert.deepEqual(oz(a("ali 100 verdi 50 kaldı")).slice(0, 3), ["Ali", "odeme", 10000])
  assert.deepEqual(oz(a("ali 60 iade ekmek")), ["Ali", "odeme", 6000, "iade ekmek"])
  assert.deepEqual(oz(a("ali 200 lira verdim")), ["Ali", "borc", 20000, ""], "verdim: dükkân verdi, borçtur")
})

test("dün yazılmamış satır", () => {
  assert.deepEqual([a("ali dün 80 ekmek").gun, a("ali dün 80 ekmek").aciklama], [-1, "ekmek"])
  assert.equal(a("bugün ali 80 ekmek").gun, 0)
})

test("birinin yakını o kişi değildir", () => {
  const s = a("Alinin oğlu 60 gazoz")
  assert.deepEqual([s.kisi, s.yeniAd, s.aciklama], [null, "Alinin Oğlu", "gazoz"])
})

test("ek almış hitap ve soyadı seçeneği", () => {
  assert.equal(a("bekir amcaya beş yüz lira yem").yeniAd, "Bekir Amca")
  const s = a("Ali Veli 50 su")
  assert.deepEqual([s.kisi.ad, s.yeniAd], ["Ali", "Ali Veli"])
  assert.equal(a("Ali ekmek 50").yeniAd, null)
})

test("telefon tutar sanılmaz", () => {
  for (const m of ["ali 0532 111 22 33", "ali 05321112233", "ali +90 532 111 22 33"]) assert.deepEqual([a(m).telefon, a(m).tutar], ["5321112233", null], m)
})

test("küçük sayı adet olabilir, sorulur", () => {
  assert.equal(a("ali 12 yumurta").supheli, true)
  assert.equal(a("ali 12 lira yumurta").supheli, false)
  assert.equal(a("ali 250 ekmek").supheli, false)
  assert.deepEqual([a("ali 12 yumurta 90").fazlaSayi, a("ali 12 yumurta 90").tutar], [false, 9000])
  assert.equal(a("ali 250'lik kontör").tutar, 25000)
  assert.equal(a("mustafa kemal 40 kalem").tutar, 4000)
})

test("hesabı açık kişi", () => {
  const v = (m) => ayristir(m, { kisiler, bugun, varsayilan: kisiler[2] })
  assert.deepEqual(oz(v("tornavida 120")), ["Ali", "borc", 12000, "tornavida"])
  assert.deepEqual(oz(v("500 ödedi")), ["Ali", "odeme", 50000, ""])
  assert.equal(v("Ayşe teyze 40 süt").kisi.ad, "Ayşe Teyze", "başka kişinin adı yazılırsa ona gider")
})
