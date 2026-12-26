import { ayristir, eksik, duz } from "./ayristir.js"
import * as depo from "./depo.js"
import { bakiye, birlestir, csv, gunu, hesapla, SIRALAR, sirala, toplamAlacak, yedekOku, yedekYaz } from "./defter.js"
import { gunKisa, gunYaz, hesapMesaji, sozYaz, telefonOku, whatsapp, yasYaz } from "./metin.js"
import { tl, yaz } from "./para.js"

const $ = (id) => document.getElementById(id)
let d = { kisiler: [], kayitlar: [], ad: "", yedek: null }
let sira = localStorage.getItem("sira") in SIRALAR ? localStorage.getItem("sira") : "son"
let yeniSatir = null // az önce yazılan; ekranda yazılır gibi belirir

// Metin her yerde textContent ile basılır, kullanıcı yazısı HTML olarak yorumlanmaz.
function el(ad, oz = {}, ...cocuk) {
  const e = document.createElement(ad)
  for (const [k, v] of Object.entries(oz)) {
    if (v === false || v === null || v === undefined) continue
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v)
    else if (k === "class") e.className = v
    else e.setAttribute(k, v === true ? "" : v)
  }
  e.append(...cocuk.flat().filter((c) => c !== null && c !== undefined && c !== false))
  return e
}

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
  const bugun = gunu(new Date())
  const ozet = hesapla(d.kisiler, d.kayitlar, bugun).sort(SIRALAR[sira])
  const acik = acikKisi()
  document.body.dataset.sayfa = acik ? "hesap" : "liste"
  $("dukkan").textContent = d.ad || "Dükkânının adını yaz"
  $("dukkan").classList.toggle("bos", !d.ad)
  const alacak = toplamAlacak(ozet)
  $("toplam").replaceChildren(el("b", {}, tl(alacak)), " alacağın var")
  document.title = acik ? `${acik.ad}, Deftere Yaz` : "Deftere Yaz"

  $("sirala").hidden = d.kisiler.length === 0
  $("sira").value = sira
  const gecen = ozet.filter((o) => o.soz && o.soz.kalan <= 0)
  $("uyari").hidden = !gecen.length
  $("uyari").textContent = `${gecen.length} kişinin sözü geldi`

  $("liste").style.setProperty("--sayi", genislik(ozet.map((o) => kalanYaz(o.bakiye)), matchMedia("(min-width: 900px)").matches ? [138, 11.6, 48] : [104, 11.6, 34]))
  $("kisiler").replaceChildren(...(ozet.length ? ozet.map((o) => kisiSatiri(o, acik)) : ilkSayfa()))
  hesapCiz(acik, ozet.find((o) => o.kisi === acik))
  seritler()
  yerYaz()
  yorumla()
  yeniSatir = null
}

function kisiSatiri(o, acik) {
  const alt = o.soz ? sozYaz(o.soz) : o.bakiye > 0 ? yasYaz(o.yas) : o.bakiye < 0 ? "alacağı var" : o.bos ? "henüz satırı yok" : "hesabı kapalı"
  return el("li", { class: yeniSatir?.kisi === o.kisi.id ? "yazildi" : null },
    el("a", { href: `#kisi=${o.kisi.id}`, "aria-current": o.kisi === acik ? "true" : null },
      el("span", { class: "ad" }, o.kisi.ad),
      el("span", { class: `alt${o.soz && o.soz.kalan <= 0 ? " gecti" : ""}` }, alt),
      el("span", { class: `tutar${o.bakiye <= 0 ? " sonuk" : ""}` }, kalanYaz(o.bakiye))))
}
const kalanYaz = (b) => (b < 0 ? `−${yaz(-b)}` : yaz(b))

function ilkSayfa() {
  const ornek = (m, a) => el("li", {}, el("button", { type: "button", onclick: () => { $("satir").value = m; $("satir").focus(); yorumla() } }, el("span", { class: "ad" }, m), el("span", { class: "alt" }, a)))
  return [
    el("li", { class: "bilgi" }, el("strong", {}, "Defter boş. Aşağıya ilk satırı yaz.")),
    ornek("Mehmet abi 250 ekmek", "borç yazar"),
    ornek("Mehmet abi 100 ödedi", "borcundan düşer"),
    ornek("Mehmet abi cuma verecek", "sözünü hatırlatır")
  ]
}

// ---------- kişinin hesabı ----------

function hesapCiz(kisi, o) {
  const yer = $("hesap")
  if (!kisi) {
    yer.replaceChildren(el("div", { class: "bos-sayfa" }, d.kisiler.length ? "Hesabını görmek için soldan birini seç." : ""))
    return
  }
  const kay = sirala(kayitlari(kisi.id))
  const b = o.bakiye
  yer.replaceChildren(
    el("header", { class: "hesap__bas" },
      el("a", { href: "#", class: "geri" }, "Defter"),
      el("button", { type: "button", class: "hesap__duzen", onclick: () => kisiPencere(kisi) }, "Düzenle"),
      el("h2", {}, kisi.ad),
      el("p", { class: "hesap__durum" }, b > 0 ? [el("b", {}, tl(b)), " borcu var"] : b < 0 ? [el("b", {}, tl(-b)), " alacağı var"] : "Hesabı kapalı"),
      o.soz ? el("p", { class: `hesap__soz${o.soz.kalan <= 0 ? " gecti" : ""}` }, sozYaz(o.soz), o.soz.tutar ? `, ${tl(o.soz.tutar)}` : "", " ",
        el("button", { type: "button", onclick: () => kaydet({ kisiler: [{ ...kisi, soz: null, degisti: Date.now() }] }) }, "Sözü kaldır")) : null,
      el("div", { class: "hesap__is" },
        el("a", { class: "dugme", href: whatsapp(kisi.telefon, hesapMesaji(d.ad, kisi, kay)), target: "_blank", rel: "noopener" }, "WhatsApp'tan hesabını gönder"),
        b > 0 ? el("button", { type: "button", class: "dugme dugme--bos", onclick: () => { $("satir").value = "hesabı kapattı"; yorumla(); $("yaz").focus() } }, "Hepsini ödedi") : null,
        el("button", { type: "button", class: "dugme dugme--bos", onclick: () => window.print() }, "Yazdır"))),
    el("div", { class: "hesap__kap" }, el("table", {},
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Açıklama"), el("th", { scope: "col" }, "Aldı"), el("th", { scope: "col" }, "Verdi"))),
      el("tbody", {}, kay.length ? kay.map((k) => kayitSatiri(k)) : el("tr", {}, el("td", { colspan: "3", class: "bilgi" }, "Henüz satır yok."))))))
  for (const [sutun, tur] of [["--aldi", "borc"], ["--verdi", "odeme"]])
    yer.lastElementChild.style.setProperty(sutun, genislik(kay.filter((k) => k.tur === tur).map((k) => yaz(k.tutar)), matchMedia("(min-width: 900px)").matches ? [120, 10.2, 28] : [78, 10.2, 18]))
  if (yeniSatir) yer.querySelector(".yazildi")?.scrollIntoView({ block: "nearest" })
}

function kayitSatiri(k) {
  const ad = k.aciklama || (k.tur === "odeme" ? "ödeme" : "alışveriş")
  return el("tr", { class: [k.cizildi && "cizik", yeniSatir?.id === k.id && "yazildi"].filter(Boolean).join(" ") || null },
    el("td", {}, el("button", { type: "button", onclick: () => kayitPencere(k), "aria-label": `${gunYaz(k.gun)}, ${ad}, ${tl(k.tutar)}${k.cizildi ? ", üstü çizili" : ""}` },
      el("span", { class: "ne" }, ad), el("span", { class: "gun" }, gunKisa(k.gun)))),
    el("td", { class: "sayi" }, k.tur === "borc" ? yaz(k.tutar) : ""),
    el("td", { class: "sayi" }, k.tur === "odeme" ? yaz(k.tutar) : ""))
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

  kutu.replaceChildren(
    el("div", { class: "onizleme__satir" },
      el("span", { class: `ad${s.kisi || (s.yeniAd && !s.adaylar.length) ? "" : " eksik"}` }, ad, !s.kisi && s.yeniAd && !s.adaylar.length ? el("i", {}, "yeni") : null),
      el("span", { class: "alt" }, ne),
      s.tur === "soz" ? el("span", { class: "tutar" }, s.soz.tutar ? yaz(s.soz.tutar) : "söz")
        : el("button", { type: "button", class: "tutar tur", title: "Borç ile ödeme arasında değiştir", "aria-label": `${s.tutar ? tl(s.tutar) : "tutar yok"}, ${s.tur === "odeme" ? "ödeme" : "borç"}. Değiştirmek için dokun`,
          onclick: () => { secim.tur = s.tur === "odeme" ? "borc" : "odeme"; yorumla() } }, s.tutar ? yaz(s.tutar) : "?", el("small", {}, s.tur === "odeme" ? "verdi" : "aldı"))),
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
      el("button", { type: "button", class: "dugme dugme--bos", onclick: () => p.close() }, "Vazgeç"))))
  const calis = async (i) => { if ((await dugmeler[i][1]()) !== false) p.close() }
  p.firstChild.addEventListener("submit", (e) => { e.preventDefault(); calis(0) })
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

async function yedekAl() {
  const ad = `deftere-yaz-${gunu(new Date())}.json`, yazi = yedekYaz(d)
  const dosya = new File([yazi], ad, { type: "application/json" })
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [dosya] })) {
    try { await navigator.share({ files: [dosya], title: "Defterin yedeği" }) } catch (h) { if (h.name === "AbortError") return false; indir(ad, yazi, "application/json") }
  } else indir(ad, yazi, "application/json")
  await kaydet({ ayar: { yedek: Date.now() } })
  haber("Yedek dosyası hazırlandı. Telefonun dışında bir yerde sakla.")
}

async function yedekYukle(dosya) {
  try {
    const gelen = yedekOku(await dosya.text())
    const s = birlestir(d, gelen)
    const yeni = s.kayitlar.length - d.kayitlar.length
    if (await kaydet({ kisiler: s.kisiler, kayitlar: s.kayitlar, ayar: d.ad ? {} : { ad: gelen.ad } })) haber(yeni ? `Yedekten ${yeni} satır eklendi.` : "Yedekteki her şey zaten defterde.")
    $("pencere").close()
  } catch (h) { hataYaz(h.message) }
}

function ayarPencere() {
  const dosya = el("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: (e) => e.target.files[0] && yedekYukle(e.target.files[0]) })
  const satir = (ad, not, is) => el("li", {}, el("button", { type: "button", onclick: is }, el("b", {}, ad), el("span", {}, not)))
  pencere("Defter", [
    alan("Dükkânın adı", { value: d.ad, maxlength: 40, placeholder: "Ali Market" }),
    el("ul", { class: "isler" },
      satir("Yedek al", d.yedek ? `Son yedek ${gunYaz(gunu(new Date(d.yedek)))}` : "Hiç yedek alınmadı", yedekAl),
      satir("Yedekten yükle", "Defterdekilerle birleştirir, hiçbir şeyi silmez", () => dosya.click()),
      satir("Excel'e aktar", "Bütün satırlar, CSV dosyası", () => indir(`defter-${gunu(new Date())}.csv`, csv(d.kisiler, d.kayitlar), "text/csv;charset=utf-8"))),
    dosya, el("p", { class: "not" }, "Defter yalnız bu telefonda durur, hiçbir yere gönderilmez. Telefon bozulursa ya da tarayıcı verisi silinirse defter de gider; arada yedek al.")],
    [["Kaydet", () => kaydet({ ayar: { ad: $("pencere").querySelector("input").value.trim() } })]], false)
}

// iPhone, ana ekrana eklenmeyen sitenin verisini 7 gün açılmazsa siler; ana ekrandaki uygulamanın defteri de ayrıdır.
// Bu yüzden uyarı ilk satırdan önce çıkar. Android'de tarayıcının kendi kurma penceresi açılır.
const kurulu = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
let kur = null
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); kur = e; seritler() })
addEventListener("appinstalled", () => { kur = null; seritler() })

function seritler() {
  document.querySelectorAll(".serit").forEach((s) => s.remove())
  const koy = (...ic) => $("sirala").after(el("p", { class: "serit" }, ...ic))
  if (!kurulu() && iphone) {
    koy(d.kayitlar.length ? "iPhone bu defteri 7 gün açmazsan silebilir. Yedek al, Paylaş düğmesinden “Ana Ekrana Ekle”yi seç, oradan açıp yedeği yükle. " : "Önce Paylaş düğmesinden “Ana Ekrana Ekle”yi seç ve defteri oradan aç. Yoksa iPhone 7 gün açılmayan defteri silebilir.",
      d.kayitlar.length ? el("button", { type: "button", onclick: yedekAl }, "Yedek al") : "")
    return
  }
  if (kur && d.kayitlar.length) koy("İnternetsiz de açılması için telefona kur. ", el("button", { type: "button", onclick: async () => { const k = kur; kur = null; await k.prompt(); seritler() } }, "Kur"))
  const son = d.yedek ?? Math.min(...d.kayitlar.map((k) => k.yazildi))
  const yeni = d.kayitlar.filter((k) => k.yazildi > (d.yedek ?? 0)).length
  if (yeni < 10 || Date.now() - son < 7 * 86_400_000) return
  koy(`${Math.floor((Date.now() - son) / 86_400_000)} gündür yedek yok. `, el("button", { type: "button", onclick: yedekAl }, "Yedek al"))
}

// ---------- başlangıç ----------

$("dukkan").addEventListener("click", () => { ayarPencere(); $("pencere").querySelector("input").focus() })
$("ayar-ac").addEventListener("click", ayarPencere)
$("sira").addEventListener("change", (e) => { sira = e.target.value; localStorage.setItem("sira", sira); ciz() })
$("uyari").addEventListener("click", () => {
  const ilk = hesapla(d.kisiler, d.kayitlar).filter((o) => o.soz && o.soz.kalan <= 0).sort((a, b) => a.soz.kalan - b.soz.kalan)[0]
  if (ilk) location.hash = `kisi=${ilk.kisi.id}`
})
addEventListener("hashchange", () => { $("haber").hidden = true; $("satir").value = ""; secim = {}; ciz(); if (!matchMedia("(min-width: 900px)").matches) $("hesap").scrollTop = 0 })
document.addEventListener("visibilitychange", () => { if (!document.hidden && d.kisiler.length) ciz() }) // gün dönmüş olabilir
// iPhone'da klavye açılınca kalem satırı klavyenin üstünde kalsın.
const boy = () => document.documentElement.style.setProperty("--boy", `${visualViewport.height}px`)
if (window.visualViewport) { visualViewport.addEventListener("resize", boy); boy() }

depo.degisince(async () => { d = await depo.oku(); ciz() })
try {
  await depo.ac()
  d = await depo.oku()
  ciz()
} catch (h) {
  console.error(h)
  haber("Defter açılamadı. Gizli sekmedeysen normal sekmede aç.", { hata: true })
}
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {})
