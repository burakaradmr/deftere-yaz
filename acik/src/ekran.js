import { ayristir, eksik, duz } from "./ayristir.js"
import * as depo from "./depo.js"
import { bakiye, birlestir, csv, gunu, hesapla, SIRALAR, sirala, toplamAlacak, yedekOku, yedekYaz } from "./defter.js"
import { $, buyukTutar, el, ikon } from "./dom.js"
import { hataSil, sifreSor } from "./kilit.js"
import { gunYaz, hesapMesaji, sozYaz, telefonOku, whatsapp, yasYaz } from "./metin.js"
import { tl, yaz } from "./para.js"
import { coz as sifreCoz, kilitUyar, kilitYap, sifrele, sifreliMi, sifreVar } from "./sifre.js"

let d = { kisiler: [], kayitlar: [], ad: "", yedek: null, kilit: null }
let sira = localStorage.getItem("sira") in SIRALAR ? localStorage.getItem("sira") : "son"
let yeniSatir = null // az önce yazılan; ekranda kısa süre yeşil kalır
let kilitli = false // kilitliyken ekrana defterden hiçbir şey basılmaz
const genis = () => matchMedia("(min-width: 900px)").matches

const kisiBul = (id) => d.kisiler.find((k) => k.id === id)
const kayitlari = (id) => d.kayitlar.filter((k) => k.kisi === id)
const acikKisi = () => kisiBul(location.hash.match(/^#kisi=([\w-]+)$/)?.[1])
const yeniId = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join(""))

// ---------- kaydetme ----------

// Önce depoya yazılır, ancak yazıldıysa ekrana geçer.
async function kaydet(is) {
  try { await depo.yaz(is) } catch (h) {
    console.error(h)
    haber("Yazılamadı. Telefonda yer kalmamış olabilir, satır deftere geçmedi.", { hata: true })
    return false
  }
  d = uygula(d, is)
  ciz()
  return true
}

// Depoya giden değişikliği eldeki deftere de işler; her yazışta bütün defter baştan okunmaz.
function uygula(d, { kisiler = [], kayitlar = [], sil = [], ayar = {} }) {
  const birak = (yer) => new Set(sil.filter(([y]) => y === yer).map(([, id]) => id))
  const isle = (liste, yeni, cikan) => {
    if (!yeni.length && !cikan.size) return liste
    const m = new Map(liste.map((x) => [x.id, x]))
    for (const x of yeni) m.set(x.id, x)
    for (const id of cikan) m.delete(id)
    return [...m.values()]
  }
  return { ...d, ...ayar, kisiler: isle(d.kisiler, kisiler, birak("kisiler")), kayitlar: isle(d.kayitlar, kayitlar, birak("kayitlar")) }
}

// Sütun, içindeki en uzun tutara göre genişler; tutarın bir hanesi bile kesilmez.
const genislik = (tutarlar, basamak) => { const n = Math.max(0, ...tutarlar.map((t) => t.length)); return `${Math.max(basamak[0], Math.ceil(n * basamak[1]) + basamak[2])}px` }

let haberZaman
function haber(yazi, { geri = null, hata = false } = {}) {
  clearTimeout(haberZaman)
  const h = $("haber")
  h.className = hata ? "haber haber--hata" : "haber"
  h.replaceChildren(el("span", {}, yazi), geri ? el("button", { type: "button", onclick: async () => { h.hidden = true; await geri() } }, "Geri al") : "")
  h.hidden = false
  haberZaman = setTimeout(() => { h.hidden = true }, hata ? 9000 : geri ? 7000 : 3500)
}

// ---------- liste ----------

function ciz() {
  if (kilitli) return
  const ozet = hesapla(d.kisiler, d.kayitlar, gunu(new Date())).sort(SIRALAR[sira])
  const acik = acikKisi()
  document.body.dataset.sayfa = acik ? "hesap" : "liste"
  $("dukkan").replaceChildren(el("span", {}, d.ad || "Dükkânının adını yaz"), d.ad ? "" : ikon("kalem"))
  const alacak = toplamAlacak(ozet), borclu = ozet.filter((o) => o.bakiye > 0).length
  $("toplam").replaceChildren(tutarBuyuk(alacak), borclu ? `${borclu} kişiden alacağın var` : d.kisiler.length ? "Kimseden alacağın yok" : "Defterin boş")
  document.title = acik ? `${acik.ad}, Deftere Yaz` : "Deftere Yaz"

  $("arac").hidden = d.kisiler.length < 2
  $("sira").value = sira
  listeCiz(ozet, acik)
  hesapCiz(acik, ozet.find((o) => o.kisi === acik))
  seritler()
  yerYaz()
  yorumla()
  yeniSatir = null
}

function listeCiz(ozet, acik) {
  if (!ozet.length) return $("kisiler").replaceChildren(ilkSayfa())
  const aranan = duz($("ara").value.trim())
  if (aranan) {
    const bulunan = ozet.filter((o) => duz(o.kisi.ad).includes(aranan) || o.kisi.telefon?.includes(aranan.replace(/^0/, "")))
    return $("kisiler").replaceChildren(...(bulunan.length ? bulunan.map((o) => kisiSatiri(o, acik)) : [el("li", { class: "yok" }, "Defterde bu adda kimse yok.")]))
  }
  // Sözünün günü gelenler, sıralama ne olursa olsun en üstte durur.
  const gelen = ozet.filter((o) => o.soz?.kalan <= 0).sort((a, b) => a.soz.kalan - b.soz.kalan)
  const kalan = ozet.filter((o) => !gelen.includes(o))
  const baslik = (m) => el("li", { class: "baslik" }, m)
  $("kisiler").replaceChildren(...(gelen.length ? [baslik("Sözünün günü gelenler"), ...gelen.map((o) => kisiSatiri(o, acik)), kalan.length ? baslik("Diğerleri") : ""] : []), ...kalan.map((o) => kisiSatiri(o, acik)))
}

function kisiSatiri(o, acik) {
  const alt = o.soz ? buyukBas(sozYaz(o.soz)) : o.bakiye > 0 ? buyukBas(yasYaz(o.yas)) : o.bakiye < 0 ? "Fazla ödemiş, alacağı var" : o.bos ? "Henüz satırı yok" : "Hesabı kapalı"
  return el("li", { class: yeniSatir?.kisi === o.kisi.id ? "yazildi" : null },
    el("a", { href: `#kisi=${o.kisi.id}`, "aria-current": o.kisi === acik ? "true" : null },
      el("span", { class: "ad" }, o.kisi.ad),
      el("span", { class: `alt${o.soz && o.soz.kalan <= 0 ? " gecti" : ""}` }, alt),
      el("span", { class: `tutar${o.bakiye <= 0 ? " sonuk" : ""}` }, o.bakiye ? kalanYaz(o.bakiye) : o.bos ? "" : "0")))
}
const kalanYaz = (b) => (b < 0 ? `−${yaz(-b)}` : yaz(b))
const buyukBas = (m) => m.charAt(0).toLocaleUpperCase("tr") + m.slice(1)
const tutarBuyuk = (kurus) => { const b = buyukTutar(kurus); if (yaz(kurus).length > 10) b.classList.add("buyuk--uzun"); return b }

function ilkSayfa() {
  const ornek = (m, a) => el("button", { type: "button", class: "ornek", onclick: () => { $("satir").value = m; $("satir").focus(); yorumla() } }, el("span", {}, el("b", {}, m), a), ikon("ileri"))
  return el("li", {},
    el("div", { class: "ilk" }, el("h2", {}, "İlk satırını yaz"), el("p", {}, "Kimin, ne kadar, ne aldığını tek satırda yaz. Örneklerden birine dokunup deneyebilirsin.")),
    ornek("Mehmet abi 250 ekmek", "Borç yazar"),
    ornek("Mehmet abi 100 ödedi", "Borcundan düşer"),
    ornek("Mehmet abi cuma verecek", "Günü gelince hatırlatır"))
}

// ---------- kişinin hesabı ----------

function hesapCiz(kisi, o, bastanSona = false) {
  const yer = $("hesap")
  if (!kisi) {
    yer.replaceChildren(el("header", { class: "bant" }), el("div", { class: "bos-sayfa" }, el("img", { src: "/ikon/ikon.svg", alt: "", width: 64, height: 64 }), d.kisiler.length ? "Hesabını görmek için soldan birini seç." : "Yazdığın kişinin hesabı burada açılır."))
    return
  }
  const kay = sirala(kayitlari(kisi.id)), b = o.bakiye
  let kalan = 0
  const satirlar = kay.map((k) => { if (!k.cizildi) kalan += k.tur === "borc" ? k.tutar : -k.tutar; return kayitSatiri(k, kalan) })
  if (!bastanSona) satirlar.reverse() // ekranda en yeni üstte, kâğıtta defter sırası
  const is = (simge, ad, oz) => el(oz.href ? "a" : "button", { class: "is", type: oz.href ? null : "button", ...oz }, ikon(simge), ad)
  yer.replaceChildren(
    el("header", { class: "bant" },
      el("div", { class: "bant__ust" }, el("a", { href: "#", class: "geri" }, ikon("geri"), "Defter"), el("button", { type: "button", class: "hesap__duzen", onclick: () => kisiPencere(kisi) }, ikon("kalem"), "Düzenle")),
      el("h2", {}, kisi.ad),
      el("p", { class: "hesap__durum" }, tutarBuyuk(Math.abs(b)), b > 0 ? "borcu var" : b < 0 ? "alacağı var" : kay.length ? "Hesabı kapalı" : "Henüz satırı yok"),
      o.soz ? el("p", { class: `hesap__soz${o.soz.kalan <= 0 ? " gecti" : ""}` }, ikon("saat"), buyukBas(sozYaz(o.soz)), o.soz.tutar ? `, ${tl(o.soz.tutar)}` : "",
        el("button", { type: "button", "aria-label": "Sözü kaldır", title: "Sözü kaldır", onclick: () => kaydet({ kisiler: [{ ...kisi, soz: null, degisti: Date.now() }] }) }, ikon("kapat"))) : null,
      el("div", { class: "hesap__is" },
        is("mesaj", "WhatsApp", { href: whatsapp(kisi.telefon, hesapMesaji(d.ad, kisi, kay)), target: "_blank", rel: "noopener", "aria-label": "Hesabını WhatsApp'tan gönder" }),
        b > 0 ? is("tamam", "Hepsini ödedi", { onclick: () => { $("satir").value = "hesabı kapattı"; yorumla(); $("yaz").focus() } }) : null,
        is("yazici", "Yazdır", { onclick: () => { hesapCiz(kisi, o, true); window.print(); hesapCiz(kisi, o) } }))),
    el("div", { class: "hesap__kap" }, el("table", {},
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Açıklama"), el("th", { scope: "col" }, "Aldı"), el("th", { scope: "col" }, "Verdi"), el("th", { scope: "col", class: "kalan" }, "Kalan"))),
      el("tbody", {}, satirlar.length ? satirlar : el("tr", {}, el("td", { colspan: "4", class: "bilgi" }, "Aşağıya yazınca ilk satır buraya gelir."))))))
  for (const [sutun, tur] of [["--aldi", "borc"], ["--verdi", "odeme"]])
    yer.lastElementChild.style.setProperty(sutun, genislik(kay.filter((k) => k.tur === tur).map((k) => yaz(k.tutar)), genis() ? [120, 10.6, 28] : tur === "borc" ? [84, 10.6, 14] : [96, 10.6, 34]))
}

function kayitSatiri(k, kalan) {
  const ad = k.aciklama || (k.tur === "odeme" ? "Ödeme" : "Alışveriş")
  return el("tr", { class: [k.cizildi && "cizik", yeniSatir?.id === k.id && "yazildi"].filter(Boolean).join(" ") || null },
    el("td", {}, el("button", { type: "button", onclick: () => kayitPencere(k), "aria-label": `${gunYaz(k.gun)}, ${ad}, ${tl(k.tutar)}${k.cizildi ? ", üstü çizili" : ""}` },
      el("span", { class: "ne" }, buyukBas(ad)), el("span", { class: "gun" }, gunYaz(k.gun)))),
    el("td", { class: "sayi" }, k.tur === "borc" ? yaz(k.tutar) : ""),
    el("td", { class: "sayi sayi--odeme" }, k.tur === "odeme" ? yaz(k.tutar) : ""),
    el("td", { class: "kalan" }, k.cizildi ? "" : kalanYaz(kalan)))
}

// ---------- kalem: tek satır ----------

let secim = {} // önizlemede elle yapılan seçim: { anahtar, kisi | yeni, tur }

// Daha önce yazılmış ürünler; defter değişmedikçe yeniden toplanmaz.
let urunDefteri = null, urunler
function bilinenUrunler() {
  if (urunDefteri !== d.kayitlar) {
    urunler = new Set([...new Set(d.kayitlar.map((k) => k.aciklama))].flatMap((a) => duz(a).split(/\s+/)).filter((u) => u.length > 2 && !/\d/.test(u)))
    urunDefteri = d.kayitlar
  }
  return urunler
}

function coz() {
  const kisi = acikKisi()
  const s = ayristir($("satir").value, { kisiler: d.kisiler, urunler: bilinenUrunler(), varsayilan: kisi ?? null })
  // Aynı kişi sorusu sürdükçe seçim korunur, ad değişince düşer.
  const anahtar = [s.kisi?.id, s.yeniAd, ...s.adaylar.map((k) => k.id)].join()
  if (secim.anahtar !== anahtar) secim = { anahtar, tur: secim.metinVar ? secim.tur : null }
  secim.metinVar = $("satir").value.trim() !== ""
  const oneriler = [...(s.adaylar.length > 1 ? s.adaylar : s.kisi ? [s.kisi] : [])]
  if (secim.yeni) { s.kisi = null; s.adaylar = [] } else if (secim.kisi) s.kisi = kisiBul(secim.kisi) ?? s.kisi
  if (secim.tur && s.tur !== "soz") s.tur = secim.tur
  if (s.hepsi && s.kisi) s.tutar = Math.max(0, bakiye(kayitlari(s.kisi.id))) || null
  return { s, oneriler }
}

function yorumla() {
  const kutu = $("onizleme")
  if (!$("satir").value.trim()) { kutu.hidden = true; return }
  const { s, oneriler } = coz()
  const eks = eksik(s)
  const sec = (x) => () => { secim = { ...secim, kisi: null, yeni: false, ...x }; yorumla(); $("satir").focus() }

  const kimler = []
  for (const k of oneriler) if (oneriler.length > 1 || s.yeniAd) kimler.push(el("button", { type: "button", "aria-pressed": String(s.kisi === k), onclick: sec({ kisi: k.id }) }, k.ad))
  if (s.yeniAd && oneriler.length) kimler.push(el("button", { type: "button", "aria-pressed": String(!s.kisi && !s.adaylar.length), onclick: sec({ yeni: true }) }, `${s.yeniAd} (yeni)`))

  const ad = s.kisi?.ad ?? (s.adaylar.length > 1 ? "Hangisi?" : s.yeniAd ?? "Kim?")
  const ne = [s.aciklama, s.gun === -1 && "dün", s.soz?.tarih && `${gunYaz(s.soz.tarih)} verecek`, s.telefon && "telefonu yazılacak"].filter(Boolean).join(", ")
  const ipucu = eks === "kim" ? (s.adaylar.length > 1 ? "Aynı adda birden çok kişi var, birini seç." : "Kimin hesabına yazılacak?")
    : eks === "gun" ? "Hangi gün? Örnek: cuma, yarın, ayın 15'inde"
    : eks === "tutar" ? (s.telefon ? "" : "Tutarı da yaz.")
    : s.hepsi && !s.tutar ? "Bu kişinin borcu yok."
    : s.supheli ? `${yaz(s.tutar)} lira olarak yazılacak. Adetse sonuna tutarı ekle.`
    : s.fazlaSayi ? `Birden çok sayı var, ${tl(s.tutar)} yazılacak.` : ""

  const tur = (t, m) => el("button", { type: "button", "aria-pressed": String(s.tur === t), onclick: () => { secim.tur = t; yorumla() } }, m)
  kutu.replaceChildren(
    el("div", { class: "onizleme__satir" },
      el("span", { class: `ad${s.kisi || (s.yeniAd && !s.adaylar.length) ? "" : " eksik"}` }, ad, !s.kisi && s.yeniAd && !s.adaylar.length ? el("i", {}, "yeni") : null),
      el("span", { class: "alt" }, buyukBas(ne)),
      el("span", { class: `tutar${s.tutar || s.soz?.tutar ? "" : " sonuk"}` }, s.tur === "soz" ? (s.soz.tutar ? tl(s.soz.tutar) : "Söz") : s.tutar ? tl(s.tutar) : "Tutar?")),
    s.tur === "soz" ? "" : el("div", { class: "tur", role: "group", "aria-label": "Borç mu ödeme mi" }, tur("borc", "Aldı"), tur("odeme", "Verdi")),
    kimler.length ? el("div", { class: "kimler", role: "group", "aria-label": "Kişiyi seç" }, kimler) : "",
    ipucu ? el("p", { class: "ipucu" }, ipucu) : "")
  kutu.classList.toggle("tamam", !eks)
  kutu.hidden = false
}

$("kalem").addEventListener("submit", async (e) => {
  e.preventDefault()
  if (!$("satir").value.trim()) return $("satir").focus()
  const { s } = coz()
  const eks = eksik(s)
  const yalnizTelefon = eks === "tutar" && s.telefon
  if ((eks && !yalnizTelefon) || (s.hepsi && !s.tutar)) {
    yorumla()
    $("onizleme").animate([{ transform: "none" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "none" }], { duration: hareketsiz() ? 0 : 180 })
    return $("satir").focus()
  }
  const simdi = Date.now()
  const eski = s.kisi
  const kisi = { ...(eski ?? { id: yeniId(), ad: s.yeniAd, telefon: null, soz: null, acildi: simdi }) }
  if (s.telefon) kisi.telefon = s.telefon
  if (s.soz) kisi.soz = s.soz
  const kisiDegisti = !eski || s.telefon || s.soz
  if (kisiDegisti) kisi.degisti = simdi
  const gun = new Date()
  gun.setDate(gun.getDate() + s.gun)
  const kayit = s.tutar && s.tur !== "soz" ? { id: yeniId(), kisi: kisi.id, tur: s.tur, tutar: s.tutar, aciklama: s.aciklama, gun: gunu(gun), yazildi: simdi, cizildi: null } : null
  $("yaz").disabled = true
  yeniSatir = { id: kayit?.id, kisi: kisi.id }
  const yazi = $("satir").value
  $("satir").value = ""
  $("ara").value = ""
  secim = {}
  const oldu = await kaydet({ kisiler: kisiDegisti ? [kisi] : [], kayitlar: kayit ? [kayit] : [] })
  $("yaz").disabled = false
  if (!oldu) { $("satir").value = yazi; return yorumla() }
  if (d.kayitlar.length === 1) depo.kaliciYap()
  $("satir").focus({ preventScroll: true })
  haber(kayit ? `${kisi.ad}: ${tl(kayit.tutar)} ${kayit.tur === "borc" ? "aldı" : "verdi"}` : `${kisi.ad} yazıldı`, {
    geri: async () => {
      const sil = kayit ? [["kayitlar", kayit.id]] : []
      if (!eski) sil.push(["kisiler", kisi.id])
      if (await kaydet({ sil, kisiler: eski && kisiDegisti ? [eski] : [] })) { $("satir").value = yazi; yorumla(); $("satir").focus() }
    }
  })
})

$("satir").addEventListener("input", yorumla)
function yerYaz() {
  const k = acikKisi()
  $("satir").placeholder = k ? "120 süt" : "Mehmet abi 250 ekmek"
}
const hareketsiz = () => matchMedia("(prefers-reduced-motion: reduce)").matches

// ---------- sesle yazma ----------

const Taniyici = window.SpeechRecognition ?? window.webkitSpeechRecognition
if (Taniyici && isSecureContext) { // mikrofon yalnız HTTPS'te açılır
  $("mik").hidden = false
  let dinleyen = null
  const birak = () => { dinleyen = null; $("mik").classList.remove("dinliyor"); $("mik").setAttribute("aria-label", "Söyleyerek yaz"); yerYaz() }
  $("mik").addEventListener("click", () => {
    if (dinleyen) return dinleyen.stop()
    if (!localStorage.getItem("ses-bilgi")) {
      return pencere("Söyleyerek yaz", [el("p", {}, "Sesini yazıya telefonunun ya da tarayıcının kendi servisi çevirir, bunun için sesin Google ya da Apple'a gidebilir. Defterin gitmez.")],
        [["Anladım", () => { localStorage.setItem("ses-bilgi", "1"); $("mik").click() }]])
    }
    const r = new Taniyici()
    Object.assign(r, { lang: "tr-TR", interimResults: true, maxAlternatives: 1 })
    r.onresult = (e) => { $("satir").value = [...e.results].map((x) => x[0].transcript).join(" ").trim(); yorumla() }
    r.onerror = (e) => {
      if (e.error === "aborted" || e.error === "no-speech") return
      haber(e.error === "not-allowed" ? "Mikrofon izni kapalı. Tarayıcı ayarından açabilirsin." : e.error === "network" ? "Sesle yazmak için internet gerekiyor. Elle yazabilirsin." : "Ses anlaşılamadı, elle yazabilirsin.", { hata: true })
    }
    r.onend = birak
    try { r.start() } catch { return birak() }
    dinleyen = r
    $("mik").classList.add("dinliyor")
    $("mik").setAttribute("aria-label", "Dinliyor, durdurmak için dokun")
    $("satir").placeholder = "Dinliyorum…"
  })
}

// ---------- pencereler ----------

// Düğme işi false dönerse pencere açık kalır.
function pencere(baslik, icerik, dugmeler, yazdir = true) {
  const p = $("pencere")
  $("haber").hidden = true // eski "Geri al" başka işin üstüne kalmasın
  p.replaceChildren(el("form", { method: "dialog" }, el("h2", {}, baslik), ...icerik,
    el("div", { class: "pencere__alt" }, dugmeler.map(([ad, is, sinif = "dugme"], i) => el("button", { type: i ? "button" : "submit", class: sinif, "data-i": i }, ad)),
      el("button", { type: "button", class: "dugme dugme--bos", onclick: () => p.close() }, dugmeler.length ? "Vazgeç" : "Kapat"))))
  const calis = async (i) => { if ((await dugmeler[i][1]()) !== false) p.close() }
  p.firstChild.addEventListener("submit", (e) => { e.preventDefault(); if (dugmeler.length) calis(0) })
  p.querySelectorAll("[data-i]").forEach((b) => +b.dataset.i && b.addEventListener("click", () => calis(+b.dataset.i)))
  if (!p.open) p.showModal()
  if (!yazdir) document.activeElement?.blur() // klavye boşuna açılmasın
}
$("pencere").addEventListener("click", (e) => { if (e.target === $("pencere")) $("pencere").close() })

const alan = (ad, oz) => el("label", {}, ad, el("input", { type: "text", ...oz }))
const hataYaz = (yazi) => { const e = $("pencere").querySelector(".form-hata") ?? el("p", { class: "form-hata", role: "alert" }); e.textContent = yazi; $("pencere").querySelector(".pencere__alt").before(e); return false }

function kayitPencere(k) {
  const satir = `${gunYaz(k.gun)}, ${k.aciklama || (k.tur === "odeme" ? "ödeme" : "alışveriş")}, ${tl(k.tutar)}`
  const cevir = () => kaydet({ kayitlar: [{ ...k, cizildi: k.cizildi ? null : Date.now() }] })
  pencere(k.cizildi ? "Üstü çizili satır" : "Bu satır", [el("p", {}, satir), el("p", { class: "not" }, k.cizildi ? "Bu satır hesaba girmiyor." : "Yanlışsa üstünü çiz, doğrusunu yeniden yaz. Çizilen satır defterde görünür ama hesaba girmez.")],
    [[k.cizildi ? "Çizgiyi kaldır" : "Üstünü çiz", cevir]])
}

function kisiPencere(kisi) {
  const bos = !kayitlari(kisi.id).length
  const kayit = async () => {
    const [ad, tel] = [...$("pencere").querySelectorAll("input")].map((i) => i.value.trim())
    if (!ad) return hataYaz("Adı boş bırakma.")
    if (d.kisiler.some((x) => x !== kisi && duz(x.ad) === duz(ad))) return hataYaz("Defterde bu adda biri var. Karışmasın diye farklı yaz.")
    const telefon = tel ? telefonOku(tel) : null
    if (tel && !telefon) return hataYaz("Cep numarasını 05xx xxx xx xx gibi yaz.")
    return kaydet({ kisiler: [{ ...kisi, ad, telefon, degisti: Date.now() }] })
  }
  pencere("Kişiyi düzenle", [alan("Adı", { value: kisi.ad, maxlength: 60 }), alan("Cep telefonu", { value: kisi.telefon ? "0" + kisi.telefon : "", type: "tel", inputmode: "tel", placeholder: "05xx xxx xx xx" })],
    [["Kaydet", kayit], ...(bos ? [["Defterden sil", async () => { const o = await kaydet({ sil: [["kisiler", kisi.id]] }); location.hash = ""; return o }, "dugme dugme--tehlike"]] : [])])
}

const indir = (ad, yazi, tur) => {
  const a = el("a", { href: URL.createObjectURL(new Blob([yazi], { type: tur })), download: ad })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

function yedekAl() {
  if (!sifreVar()) return yedekVer(null)
  pencere("Yedek al", [
    alan("Parola", { type: "password", autocomplete: "new-password", maxlength: 100, placeholder: "İstersen boş bırak" }),
    el("p", { class: "not" }, "Parola koyarsan dosyayı yalnız parolayı bilen açar. Parolayı unutursan o yedek bir daha açılmaz, biz de açamayız.")],
  [["Yedek al", () => { const p = $("pencere").querySelector("input").value; return p && p.length < 6 ? hataYaz("Parola en az 6 karakter olsun ya da boş bırak.") : yedekVer(p) }]], false)
}

async function yedekVer(parola) {
  const ad = `deftere-yaz-${gunu(new Date())}.json`, yazi = parola ? await sifrele(yedekYaz(d), parola) : yedekYaz(d)
  const dosya = new File([yazi], ad, { type: "application/json" })
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [dosya] })) {
    try { await navigator.share({ files: [dosya], title: "Defterin yedeği" }) } catch (h) { if (h.name === "AbortError") return false; indir(ad, yazi, "application/json") }
  } else indir(ad, yazi, "application/json")
  await kaydet({ ayar: { yedek: Date.now() } })
  haber("Yedek hazır. Dosyayı telefonun dışında bir yerde sakla.")
}

async function yedekYukle(dosya) {
  try {
    const yazi = await dosya.text(), kutu = sifreliMi(yazi)
    if (!kutu) return await yedekEkle(yazi)
    if (!sifreVar()) return hataYaz("Parolalı yedek yalnız https ile açılan adreste yüklenir.")
    pencere("Yedeğin parolası", [alan("Parola", { type: "password", autocomplete: "off", maxlength: 100 })],
      [["Yükle", async () => { try { await yedekEkle(await sifreCoz(kutu, $("pencere").querySelector("input").value)) } catch (h) { return hataYaz(h.message) } }]])
  } catch (h) { hataYaz(h.message) }
}

async function yedekEkle(yazi) {
  const gelen = yedekOku(yazi), s = birlestir(d, gelen)
  const yeni = s.kayitlar.length - d.kayitlar.length
  if (await kaydet({ kisiler: s.kisiler, kayitlar: s.kayitlar, ayar: d.ad ? {} : { ad: gelen.ad } })) haber(yeni ? `Yedekten ${yeni} satır eklendi.` : "Yedekteki her şey zaten defterde.")
  $("pencere").close()
}

const adPencere = () => pencere("Dükkânın adı", [alan("Adı", { value: d.ad, maxlength: 40, placeholder: "Ali Market" }), el("p", { class: "not" }, "WhatsApp'tan gönderdiğin hesapta bu ad yazar.")],
  [["Kaydet", () => kaydet({ ayar: { ad: $("pencere").querySelector("input").value.trim() } })]])

function ayarPencere() {
  const dosya = el("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: (e) => e.target.files[0] && yedekYukle(e.target.files[0]) })
  const ic = (simge, ad, not) => [ikon(simge), el("span", {}, el("b", {}, ad), not), ikon("ileri")]
  const satir = (simge, ad, not, is) => el("li", {}, el("button", { type: "button", onclick: is }, ic(simge, ad, not)))
  pencere("Ayarlar", [
    el("ul", { class: "isler" },
      satir("dukkan", "Dükkânın adı", d.ad || "Yazılmadı", adPencere),
      sifreVar() ? satir("kilit", "Şifre", d.kilit ? "Açık, defter açılırken sorulur" : "Kapalı, telefonu alan defteri görür", kilitAyari) : null,
      satir("yedek", "Yedek al", d.yedek ? `Son yedek ${gunYaz(gunu(new Date(d.yedek)))}` : "Hiç yedek alınmadı", yedekAl),
      satir("yukle", "Yedekten yükle", "Eldeki defterle birleştirir, satır silmez", () => dosya.click()),
      satir("tablo", "Excel'e aktar", "Bütün satırlar, CSV dosyası", () => indir(`defter-${gunu(new Date())}.csv`, csv(d.kisiler, d.kayitlar), "text/csv;charset=utf-8")),
      el("li", {}, el("a", { href: "/gizlilik" }, ic("bilgi", "Gizlilik", "Defterin nerede durduğu")))),
    dosya, el("p", { class: "not" }, "Defter yalnız bu cihazda durur. Telefon bozulursa defter de gider, arada yedek al.")],
  [], false)
}

// ---------- kilit ----------

function kilitAyari() {
  $("pencere").close()
  const bitir = async (kilit, m) => { if (await kaydet({ ayar: { kilit } })) haber(m) }
  const yeni = () => {
    let ilk = null
    const bas = "Yeni şifre", alt = "Defter açılırken sorulacak dört hane"
    sifreSor({ baslik: bas, alt, vazgec: () => {}, dene: async (pin) => {
      if (!ilk) { ilk = pin; return { baslik: "Bir kez daha yaz", alt: "Aynı dört hane" } }
      if (pin !== ilk) { ilk = null; return { baslik: bas, alt: "İkisi aynı değildi. Baştan yaz." } }
      await bitir(await kilitYap(pin), "Şifre konuldu. Unutursan defter ancak yedekten döner.")
      return true
    } })
  }
  if (!d.kilit) return yeni()
  sifreSor({ baslik: "Şimdiki şifren", alt: "Kapatmak ya da değiştirmek için", sayac: true, vazgec: () => {}, dene: async (pin) => {
    if (!(await kilitUyar(pin, d.kilit))) return "Şifre yanlış."
    setTimeout(() => pencere("Şifre", [el("p", { class: "not" }, "Şifre açıkken defter her açılışta ve bir dakikadan uzun arka planda kalınca sorar.")],
      [["Değiştir", () => { setTimeout(yeni) }], ["Kapat", () => bitir(null, "Şifre kapatıldı."), "dugme dugme--tehlike"]]))
    return true
  } })
}

function kilitle() {
  kilitli = true
  $("pencere").close()
  $("haber").hidden = true
  for (const x of ["dukkan", "toplam", "kisiler", "hesap"]) $(x).replaceChildren()
  document.title = "Deftere Yaz"
  sifreSor({ baslik: "Şifreni yaz", sayac: true, unuttum: sifreUnutuldu, dene: async (pin) => {
    if (!(await kilitUyar(pin, d.kilit))) return "Şifre yanlış."
    kilitli = false
    ciz()
    return true
  } })
}

function sifreUnutuldu(kapat) {
  pencere("Şifremi unuttum", [
    el("p", {}, "Şifre yalnız bu cihazda durur, başka yerden açılamaz. Tek yol defteri silip yedekten yüklemek."),
    el("p", { class: "not" }, "Yedeğin yoksa silme: defterdeki her şey gider."),
    alan("Silmek için SİL yaz", { autocomplete: "off", maxlength: 5 })],
  [["Defteri sil", async () => {
    if (duz($("pencere").querySelector("input").value.trim()) !== "sil") return hataYaz("Kutuya SİL yazmadan silinmez.")
    await depo.sifirla()
    d = await depo.oku()
    kilitli = false
    hataSil(); kapat(); ciz()
    haber("Defter silindi. Yedeğini ayarlardan yükleyebilirsin.")
  }, "dugme dugme--tehlike"]])
}

let gizlendi = 0
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { gizlendi = Date.now(); return }
  if (d.kilit && !kilitli && Date.now() - gizlendi > 60_000) return kilitle()
  if (d.kisiler.length) ciz() // gün dönmüş olabilir
})

// iPhone, ana ekrana eklenmeyen sitenin verisini 7 gün açılmazsa siler; ana ekrandaki uygulamanın defteri de ayrıdır.
// Bu yüzden uyarı ilk satırdan önce çıkar. Android'de tarayıcının kendi kurma penceresi açılır.
const kurulu = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
let kur = null
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); kur = e; seritler() })
addEventListener("appinstalled", () => { kur = null; seritler() })

function seritler() {
  document.querySelectorAll(".serit").forEach((s) => s.remove())
  const koy = (yazi, ad, is, simge = "bilgi") => $("liste").firstElementChild.after(el("div", { class: "serit" }, ikon(simge), el("span", {}, yazi), ad ? el("button", { type: "button", onclick: is }, ad) : null))
  if (!kurulu() && iphone) {
    if (d.kayitlar.length) koy("iPhone bu defteri 7 gün açmazsan silebilir. Yedek al, Paylaş'tan “Ana Ekrana Ekle”yi seç, oradan açıp yedeği yükle.", "Yedek al", yedekAl)
    else koy("Önce Paylaş düğmesinden “Ana Ekrana Ekle”yi seç ve defteri oradan aç. Yoksa iPhone 7 gün açılmayan defteri silebilir.")
    return
  }
  if (kur && d.kayitlar.length) return koy("Defteri telefona kur, internetsiz de açılsın.", "Kur", async () => { const k = kur; kur = null; await k.prompt(); seritler() }, "yedek")
  const son = d.yedek ?? Math.min(...d.kayitlar.map((k) => k.yazildi))
  const yeni = d.kayitlar.filter((k) => k.yazildi > (d.yedek ?? 0)).length
  if (yeni < 10 || Date.now() - son < 7 * 86_400_000) return
  koy(`${Math.floor((Date.now() - son) / 86_400_000)} gündür yedek almadın.`, "Yedek al", yedekAl, "yedek")
}

// ---------- başlangıç ----------

$("dukkan").addEventListener("click", adPencere)
$("ayar-ac").addEventListener("click", ayarPencere)
$("sira").addEventListener("change", (e) => { sira = e.target.value; localStorage.setItem("sira", sira); ciz() })
$("ara").addEventListener("input", () => { listeCiz(hesapla(d.kisiler, d.kayitlar).sort(SIRALAR[sira]), acikKisi()); $("liste").scrollTop = 0 })
addEventListener("hashchange", () => { $("haber").hidden = true; $("satir").value = ""; secim = {}; ciz(); $("hesap").scrollTop = 0 })
// iPhone'da klavye açılınca kalem satırı klavyenin üstünde kalsın.
const boy = () => {
  const k = document.documentElement.style
  k.setProperty("--boy", `${visualViewport.height}px`)
  k.setProperty("--klavye", `${Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop)}px`)
}
if (window.visualViewport) { visualViewport.addEventListener("resize", boy); visualViewport.addEventListener("scroll", boy); boy() }

depo.degisince(async () => { d = await depo.oku(); ciz() })
try {
  await depo.ac()
  d = await depo.oku()
  if (d.kilit) kilitle(); else ciz()
} catch (h) {
  console.error(h)
  haber("Defter açılamadı. Gizli sekmedeysen normal sekmede aç.", { hata: true })
}
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/defter/sw.js", { scope: "/defter/" }).catch(() => {})
