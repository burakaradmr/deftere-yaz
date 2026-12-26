// Tanıtım sayfasındaki deneme defteri. Uygulamadaki ayrıştırıcının aynısı çalışır, yazılanlar hiçbir yere kaydedilmez.
import { ayristir, eksik } from "./src/ayristir.js"
import { bakiye } from "./src/defter.js"
import { $, el } from "./src/dom.js"
import { gunYaz } from "./src/metin.js"
import { tl, yaz } from "./src/para.js"

const kisiler = ["Hüseyin Kaya", "Ayşe Teyze"].map((ad, id) => ({ id: String(id), ad }))
const kayitlar = [["0", "borc", 185000], ["1", "borc", 8500], ["0", "odeme", 100000]].map(([kisi, tur, tutar]) => ({ kisi, tur, tutar }))
const bas = (m) => m.charAt(0).toLocaleUpperCase("tr") + m.slice(1)

function coz() {
  const s = ayristir($("d-yazi").value, { kisiler })
  if (s.hepsi && s.kisi) s.tutar = Math.max(0, bakiye(kayitlar.filter((k) => k.kisi === s.kisi.id))) || null
  return { s, ad: s.kisi?.ad ?? s.yeniAd, eks: eksik(s) || (s.hepsi && !s.tutar ? "borcsuz" : null) }
}

function goster() {
  const yer = $("d-anlasilan"), bos = !$("d-yazi").value.trim(), { s, ad, eks } = coz()
  yer.classList.toggle("tamam", !bos && !eks)
  yer.textContent = bos ? "Aşağıya bir satır yaz, defterin ne anladığını gör."
    : eks === "kim" ? (s.adaylar?.length > 1 ? `Hangisi: ${s.adaylar.map((k) => k.ad).join(", ")}?` : "Kimin hesabına yazılacak?")
    : eks === "gun" ? `${ad} hangi gün verecek?` : eks === "borcsuz" ? `${ad} adına borç yok.` : eks ? `${ad}, tutarı da yaz.`
    : s.tur === "soz" ? `${ad}, ${gunYaz(s.soz.tarih)} verecek.`
    : `${ad}${s.aciklama ? `, ${s.aciklama}` : ""}, ${tl(s.tutar)} ${s.tur === "odeme" ? "verdi" : "aldı"}.`
  return { s, ad, eks: bos || eks }
}

$("d-yazi").addEventListener("input", goster)
$("d-ornek").addEventListener("click", (e) => { if (e.target.closest("button")) { $("d-yazi").value = e.target.textContent; goster(); $("d-yazi").focus({ preventScroll: true }) } })
$("d-kalem").addEventListener("submit", (e) => {
  e.preventDefault()
  if (!$("d-yazi").value.trim()) { $("d-yazi").value = $("d-yazi").placeholder; goster(); return }
  const { s, ad, eks } = goster()
  if (eks) return
  let kisi = s.kisi
  if (!kisi) kisiler.push(kisi = { id: String(kisiler.length), ad })
  const soz = s.tur === "soz"
  if (!soz) kayitlar.push({ kisi: kisi.id, tur: s.tur, tutar: s.tutar })
  $("d-satirlar").append(el("li", { class: "d-yeni" }, el("span", {}, el("b", {}, kisi.ad), soz ? "Söz verdi" : bas(s.aciklama || (s.tur === "odeme" ? "ödeme" : "alışveriş"))),
    ...(soz ? [el("span", { class: "d-soz" }, gunYaz(s.soz.tarih))] : [el("span", { class: "d-aldi" }, s.tur === "borc" ? yaz(s.tutar) : ""), el("span", { class: "d-verdi" }, s.tur === "odeme" ? yaz(s.tutar) : "")])))
  while ($("d-satirlar").children.length > 6) $("d-satirlar").firstElementChild.remove()
  $("d-yazi").value = ""
  const o = soz ? null : bakiye(kayitlar.filter((k) => k.kisi === kisi.id))
  $("d-anlasilan").textContent = soz ? `Yazıldı. ${kisi.ad} o gün listenin başında durur.` : `Yazıldı. ${kisi.ad} ${o > 0 ? `şimdi ${tl(o)} borçlu.` : "borcunu kapattı."}`
})
