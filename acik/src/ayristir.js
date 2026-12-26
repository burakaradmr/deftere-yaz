// Tek satırı anlar: "Mehmet abi 250 ekmek" -> kim, ne, ne kadar, borç mu ödeme mi, ne zaman ödeyecek.
// İnternet ve yapay zekâ servisi kullanmaz; anlayamadığını uydurmaz, eksik alanı boş bırakır.
import { rakamOku, kurusa, EN_COK } from "./para.js"

export const kucuk = (s) => s.toLocaleLowerCase("tr")
const DUZ = { ş: "s", ı: "i", ğ: "g", ü: "u", ö: "o", ç: "c", â: "a", î: "i", û: "u" }
// Türkçe harf yazılmadan da eşleşsin diye: "Ayşe" = "ayse".
export const duz = (s) => kucuk(s).normalize("NFC").replace(/[şığüöçâîû]/g, (h) => DUZ[h])

const kume = (s) => new Set(s.trim().split(/\s+/).map(duz))
const HITAP = kume("abi abla ağabey amca teyze dayı hala yenge enişte hoca hocam usta bey hanım kaptan başkan muhtar kardeş dede nine baba anne reis şef")
const BIRIM = kume("kg kilo gr gram lt litre adet tane paket koli kasa çuval şişe kutu metre mt top balya ton teneke bidon torba dilim porsiyon poşet deste düzine çift kalıp tepsi bardak")
const PARA = /^(tl|₺|try|lira(lik|si|yi|ya|nin|dan)?|lire)$/
const KURUS = /^kurus(luk|u)?$/
const ODEME = /^(odedi(ler)?|odeme(si)?|odemis|verdi(ler)?|getirdi(ler)?|yatirdi|gonderdi|tahsilat|tahsil|havale|aldim|kapatti|kapadi|dus(tu|tum|elim)?|dusuldu|iade)$/
const HEPSI = /^(kapatti|kapadi|hepsini|tamamini)$/
const BORC = /^(aldi(lar)?|goturdu|yaz|yazdir|yazdirdi|yazdim|yazildi|borc(u)?|veresiye|verdim|verildi)$/
const SOZ = /^(odeyecek|oder|verecek|getirecek|gonderecek|yatiracak|soz)$/
const BOS = /^(borcunu|borcundan|hesabi|hesabini|hesabina|hesabindan|deftere|icin|olarak|lutfen|ve|de|da|bana|benden|toplam|var|bugun|dun(ku|du)?|kaldi|kalan)$/
const YAKIN = /^(oglu|kizi|esi|karisi|kocasi|kardesi|babasi|annesi|gelini|damadi|ciragi|yegeni|torunu|abisi|ablasi)$/
const TUTAR_EKI = /^(y?e|y?a|lik|luk)$/
const TELEFON = /(?:\+?90[\s-]?|0)?\(?5\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/
const GUNLER = ["pazar", "pazartesi", "sali", "carsamba", "persembe", "cuma", "cumartesi"]
const AYLAR = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"]
export const URUNLER = kume(`ekmek süt yumurta peynir zeytin çay şeker un tuz yağ ayçiçek zeytinyağı makarna pirinç bulgur mercimek
  nohut fasulye salça su kola gazoz ayran soda meyve sebze domates biber patates soğan elma portakal limon sigara tütün çakmak
  deterjan sabun şampuan bez peçete kağıt pil ampul yem saman arpa buğday gübre tohum ilaç mazot benzin tüp kömür odun kahve
  oralet tost simit börek poğaça pasta et kıyma tavuk sucuk salam balık yoğurt tereyağı kaymak bal reçel helva bisküvi çikolata
  cips dondurma sakız defter kalem çivi boya çimento demir kablo hortum tıraş saç sakal market alışveriş erzak borç nakit`)

const BIRLER = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9 }
const ONLAR = { on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 }

// Kelimeyi ve düz halini tutar; "250tl" ikiye ayrılır, sondaki noktalama atılır.
function parcala(metin) {
  return metin
    .replace(/₺/g, " ₺ ")
    .replace(/(\d)\s*[xX×*]\s*(\d)/g, "$1 × $2")
    .replace(/(\d)(tl|lira|kuruş|kg|gr|lt)(?=\s|$|[.,;!?])/giu, "$1 $2")
    .split(/[\s;]+/)
    .map((k) => k.replace(/^[("“]+|[.,!?)"”:]+$/g, ""))
    .filter(Boolean)
    .map((ham) => ({ ham, d: duz(ham).replace(/[’`´]/g, "'") }))
}

// i'den başlayan sayı: rakam ya da yazıyla. { deger, son } ya da null.
function sayi(k, i) {
  let toplam = 0, bolum = 0, son = i, bulundu = false
  for (let j = i; j < k.length; j++) {
    const s = k[j].d
    const r = /^0\d/.test(s) ? null : rakamOku(s.replace(/'(y?e|y?a|y?i|y?u|lik|luk|[dt][ea]n)$/, ""))
    if (r !== null) {
      if (bulundu) break // yan yana iki rakam iki ayrı sayıdır
      bolum = r
    } else if (s in BIRLER) { if (bulundu && bolum % 10) break; bolum += BIRLER[s] }
    else if (s in ONLAR) { if (bulundu && bolum % 100) break; bolum += ONLAR[s] }
    else if (s === "yuz") bolum = bolum >= 100 && bolum % 100 === 0 ? bolum + 100 : (bolum || 1) * 100
    else if (s === "bin") { toplam += (bolum || 1) * 1000; bolum = 0 }
    else if (s === "milyon" && bulundu) { toplam += bolum * 1_000_000; bolum = 0 }
    else if (s === "bucuk" && bulundu) {
      // "bir buçuk bin" 1500, "iki bin buçuk" denmez, "yüz buçuk" denmez
      bolum += 0.5
    } else break
    bulundu = true
    son = j + 1
  }
  return bulundu ? { deger: toplam + bolum, son } : null
}

const gunEkle = (t, n) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + n)
const isoGun = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`

// Ayın verilen günü; geçtiyse sonraki ay. 31 olmayan ayda son güne çekilir.
function ayinGunu(bugun, gun, ay = null) {
  const kur = (y, a) => new Date(y, a, Math.min(gun, new Date(y, a + 1, 0).getDate()))
  let t = ay === null ? kur(bugun.getFullYear(), bugun.getMonth()) : kur(bugun.getFullYear(), ay)
  if (t < gunEkle(bugun, 0)) t = ay === null ? kur(bugun.getFullYear(), bugun.getMonth() + 1) : kur(bugun.getFullYear() + 1, ay)
  return t
}

// Ödeme sözündeki günü bulur ve kullandığı kelimeleri listeden çıkarır.
function gunBul(k, bugun) {
  const al = (i, n, t) => { k.splice(i, n); return isoGun(t) }
  for (let i = 0; i < k.length; i++) {
    const s = k[i].d, s2 = k[i + 1]?.d ?? ""
    if (s === "bugun") return al(i, 1, bugun)
    if (/^yarin(a)?$/.test(s)) return al(i, 1, gunEkle(bugun, 1))
    if (/^(obur|ertesi)$/.test(s) && /^gun(e)?$/.test(s2)) return al(i, 2, gunEkle(bugun, 2))
    if (/^haftaya$/.test(s)) {
      const g = GUNLER.findIndex((x) => s2 === x || s2 === x + "ye" || s2 === x + "ya")
      if (g < 0) return al(i, 1, gunEkle(bugun, 7))
      const pazartesi = gunEkle(bugun, 7 - ((bugun.getDay() + 6) % 7))
      return al(i, 2, gunEkle(pazartesi, (g + 6) % 7))
    }
    if (/^(aybasi(nda)?|ay)$/.test(s) && (s !== "ay" || /^basi(nda)?$/.test(s2))) return al(i, s === "ay" ? 2 : 1, new Date(bugun.getFullYear(), bugun.getMonth() + 1, 1))
    if (s === "ay" && /^sonu(nda)?$/.test(s2)) return al(i, 2, new Date(bugun.getFullYear(), bugun.getMonth() + 1, 0))
    const g = GUNLER.findIndex((x) => s === x || new RegExp(`^${x}(ye|ya|si|gunu)$`).test(s))
    if (g >= 0) return al(i, /^gun(u)?$/.test(s2) ? 2 : 1, gunEkle(bugun, ((g - bugun.getDay() + 6) % 7) + 1))
    const m = s.match(/^(\d{1,2})('?(inde|unde|sinde|si|i|u|ne|ine|una|une))?$/)
    if (m && +m[1] >= 1 && +m[1] <= 31) {
      const ay = AYLAR.findIndex((x) => s2 === x || new RegExp(`^${x}'?(ta|te|da|de)$`).test(s2))
      if (ay >= 0) return al(i, 2, ayinGunu(bugun, +m[1], ay))
      const once = k[i - 1]?.d
      if (once === "ayin") return al(i - 1, 2, ayinGunu(bugun, +m[1]))
      if (/'?(inde|unde|sinde)$/.test(s)) return al(i, 1, ayinGunu(bugun, +m[1]))
    }
  }
  return null
}

const EK = /^(y?e|y?a|y?i|y?u|n?in|n?un|[dt]en|[dt]an|[dt]e|[dt]a)$/
// Kelime ada uyuyor mu: 3 tam, 2 kesmeli ek ("Ahmet'e"), 1 kesmesiz ek ("ahmete"), 0 hayır.
function uyar(kelime, ad) {
  if (kelime === ad) return 3
  if (!kelime.startsWith(ad)) return 0
  const kalan = kelime.slice(ad.length)
  if (kalan[0] === "'") return EK.test(kalan.slice(1)) ? 2 : 0
  return ad.length >= 3 && EK.test(kalan) ? 1 : 0
}

// Defterdeki kişilerden en iyi uyanlar. Aynı güçte birden çok kişi varsa hepsi döner, seçimi kullanıcı yapar.
function kisiBul(k, kisiler) {
  let en = null
  for (let bas = 0; bas < k.length; bas++) {
    for (const kisi of kisiler) {
      const ad = duz(kisi.ad).split(/\s+/)
      let n = 0, puan = 0
      while (n < ad.length && bas + n < k.length) {
        const u = uyar(k[bas + n].d, ad[n])
        if (!u) break
        puan += u
        n++
        if (u < 3) break // ek almış kelime adın sonudur
      }
      if (!n) continue
      // "Mehmet usta" yazıldıysa "Mehmet abi" değildir.
      const sonraki = k[bas + n]?.d.split("'")[0]
      if (n < ad.length && sonraki && HITAP.has(sonraki)) continue
      const deger = n * 100 + puan * 10 + (n === ad.length ? 5 : 0)
      if (!en || deger > en.deger) en = { deger, bas, n, adaylar: [kisi], kesin: puan >= n * 2 }
      else if (deger === en.deger && bas === en.bas) en.adaylar.push(kisi)
    }
    if (en) break
  }
  return en
}

const basHarf = (s) => s.charAt(0).toLocaleUpperCase("tr") + s.slice(1)
const ekAt = (s) => s.replace(/['’`´][a-zçğıöşü]+$/iu, "")

// "amcaya" -> "amca"; başka adın son hecesine dokunulmaz.
function hitapEki(ham) {
  const d = duz(ham)
  for (const h of HITAP) if (d !== h && d.startsWith(h) && EK.test(d.slice(h.length))) return ham.slice(0, h.length)
  return ham
}

/**
 * @param {string} metin
 * @param {{kisiler?: {id:string, ad:string}[], urunler?: Set<string>, bugun?: Date, varsayilan?: {id:string, ad:string}}} [b] varsayilan: hesabı açık olan kişi
 */
export function ayristir(metin, { kisiler = [], urunler = new Set(), bugun = new Date(), varsayilan = null } = {}) {
  const tel = metin.match(TELEFON)
  const k = parcala(tel ? metin.replace(tel[0], " ") : metin)
  const sonuc = { gun: 0, telefon: tel ? tel[0].replace(/\D/g, "").slice(-10) : null, supheli: false, tur: null, tutar: null, hepsi: false, aciklama: "", kisi: null, adaylar: [], yeniAd: null, soz: null, fazlaSayi: false }
  if (!k.length) return sonuc
  if (k.some((x) => /^dun(ku|du)?$/.test(x.d))) sonuc.gun = -1

  const sozVar = k.some((x) => SOZ.test(x.d))
  if (sozVar) sonuc.soz = { tarih: gunBul(k, bugun), tutar: null }

  // Sayıları bul. Para birimi yazılan kazanır; yoksa miktar ("3 çuval") olmayan son sayı.
  const sayilar = []
  for (let i = 0; i < k.length; i++) {
    const s = sayi(k, i)
    if (!s) continue
    let { deger, son } = s
    if (k[son]?.d === "×") {
      const carpan = sayi(k, son + 1)
      if (carpan) { deger *= carpan.deger; son = carpan.son }
    }
    const paraMi = PARA.test(k[son]?.d ?? "") || k[i - 1]?.d === "₺"
    if (PARA.test(k[son]?.d ?? "")) {
      son++
      const kr = sayi(k, son)
      if (kr && KURUS.test(k[kr.son]?.d ?? "")) { deger += kr.deger / 100; son = kr.son + 1 }
    }
    const tekBir = son - i === 1 && k[i].d === "bir"
    sayilar.push({ bas: k[i - 1]?.d === "₺" ? i - 1 : i, son, deger, para: paraMi, miktar: !paraMi && (tekBir || BIRIM.has(k[son]?.d)), kalan: /^(kaldi|kalan)$/.test(k[son]?.d ?? "") })
    i = son - 1
  }
  const paralar = sayilar.filter((s) => s.para && !s.kalan)
  let adaylar = paralar.length ? paralar : sayilar.filter((s) => !s.miktar && !s.kalan)
  // "120 ekmek" tek sayıysa tutardır; "5 ekmek 60" ise son sayı.
  const secilen = adaylar.at(-1)
  const ardinda = (s) => k[s.son] && !ODEME.test(k[s.son].d) && !BORC.test(k[s.son].d)
  if (secilen && !ardinda(secilen)) adaylar = adaylar.filter((s) => s === secilen || s.para || !ardinda(s)) // "12 yumurta 90"
  sonuc.fazlaSayi = adaylar.length > 1
  if (secilen && secilen.deger > 0 && kurusa(secilen.deger) <= EN_COK) {
    sonuc.tutar = kurusa(secilen.deger)
    for (let i = secilen.bas; i < secilen.son; i++) k[i].tutar = true
    if (TUTAR_EKI.test(k[secilen.son]?.d ?? "")) k[secilen.son].tutar = true
    // "12 yumurta": on iki lira mı, on iki tane mi? Yazılır ama sorulur.
    sonuc.supheli = !secilen.para && adaylar.length === 1 && Number.isInteger(secilen.deger) && secilen.deger <= 20 && !!ardinda(secilen)
  }
  for (const x of sayilar) if (x.kalan) for (let i = x.bas; i < x.son; i++) k[i].tutar = true // "50 kaldı" deftere değil, sana not
  const tutarYeri = secilen ? secilen.bas : k.length

  const odeme = k.some((x) => ODEME.test(x.d))
  sonuc.hepsi = sonuc.tutar === null && k.some((x) => HEPSI.test(x.d))
  k.forEach((x, i) => { x.sira = i })
  const kalan = k.filter((x) => !x.tutar && x.d !== "×" && !ODEME.test(x.d) && !HEPSI.test(x.d) && !BORC.test(x.d) && !SOZ.test(x.d) && !BOS.test(x.d))

  const urunMu = (x) => URUNLER.has(x.d) || urunler.has(x.d)
  let bulunan = kisiBul(kalan, kisiler)
  // "muhtarın oğlu" muhtar değildir.
  if (bulunan && YAKIN.test(kalan[bulunan.bas + bulunan.n]?.d ?? "")) bulunan = null
  let aciklama = kalan
  if (bulunan) {
    sonuc.adaylar = bulunan.adaylar
    if (bulunan.adaylar.length === 1) sonuc.kisi = bulunan.adaylar[0]
    // "Aliye" yazılınca "Ali" çıkarsa yeni kişi seçeneği de sunulur.
    if (!bulunan.kesin) sonuc.yeniAd = basHarf(kucuk(ekAt(kalan[bulunan.bas].ham)))
    aciklama = kalan.filter((_, i) => i < bulunan.bas || i >= bulunan.bas + bulunan.n)
    // "Ali Veli 50 su": defterde Ali var ama başka biri kastedilmiş olabilir.
    const sonraki = kalan[bulunan.bas + bulunan.n]
    if (bulunan.kesin && sonraki && sonraki.sira === kalan[bulunan.bas + bulunan.n - 1].sira + 1 && sonraki.sira < tutarYeri &&
        !/\d/.test(sonraki.d) && !urunMu(sonraki) && !BIRIM.has(sonraki.d) && !(sonraki.d in BIRLER) && !(sonraki.d in ONLAR))
      sonuc.yeniAd = [...kalan.slice(bulunan.bas, bulunan.bas + bulunan.n), sonraki].map((x) => basHarf(kucuk(ekAt(x.ham)))).join(" ")
  } else {
    const ad = []
    for (const x of kalan) {
      if (/\d/.test(x.d) || BIRIM.has(x.d) || x.d in BIRLER || (urunMu(x) && !HITAP.has(x.d))) break
      const once = ad.at(-1)
      if (once && x.sira > tutarYeri && once.sira < tutarYeri && !HITAP.has(x.d)) break // ad tutarın öbür yanına taşmaz
      const hitapBitti = once && HITAP.has(once.d.split("'")[0]) && ad.length > 1
      if (hitapBitti || ad.length === 3) break
      ad.push(x)
      if (/['’`´]/.test(x.ham)) break // ek almışsa ad burada biter
    }
    if (ad.length) {
      sonuc.yeniAd = ad.map((x, i) => basHarf(kucuk(i ? hitapEki(ekAt(x.ham)) : ekAt(x.ham)))).join(" ")
      aciklama = kalan.filter((x) => !ad.includes(x))
    }
    // Birinin hesabı açıkken "tornavida 120" yeni kişi değil, onun aldığıdır.
    if (varsayilan) { sonuc.kisi = varsayilan; aciklama = kalan }
  }
  if (k.some((x) => x.d === "iade")) aciklama = [{ ham: "iade" }, ...aciklama]
  sonuc.aciklama = aciklama.map((x) => x.ham).join(" ").slice(0, 120)

  if (sonuc.soz && !sonuc.aciklama && !odeme) {
    // "Ali cuma 500 verecek": borç değil, sözün tutarı.
    sonuc.soz.tutar = sonuc.tutar
    sonuc.tutar = null
    sonuc.tur = "soz"
  } else sonuc.tur = odeme ? "odeme" : "borc"
  return sonuc
}

// Yazılmaya hazır mı? Değilse eksiği söyler.
export function eksik(s) {
  if (s.adaylar.length > 1 && !s.kisi) return "kim"
  if (!s.kisi && !s.yeniAd) return "kim"
  if (s.tur === "soz") return s.soz.tarih ? null : "gun"
  if (s.tutar === null && !s.hepsi) return "tutar"
  if (s.soz && !s.soz.tarih) return "gun"
  return null
}
