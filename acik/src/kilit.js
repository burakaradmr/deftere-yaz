// Dört haneli şifre ekranı. Hem kilidi açarken hem yeni şifre koyarken kullanılır.
import { $, el, ikon } from "./dom.js"

const HANE = 4
const BEKLE = [0, 0, 0, 0, 30, 60, 300, 900] // art arda yanlışta saniye olarak bekleme

const hatalar = () => { try { return JSON.parse(localStorage.getItem("kilit-hata")) ?? { n: 0, son: 0 } } catch { return { n: 0, son: 0 } } }
export const hataSil = () => localStorage.removeItem("kilit-hata")
const hataEkle = () => { const n = hatalar().n + 1; localStorage.setItem("kilit-hata", JSON.stringify({ n, son: Date.now() + BEKLE[Math.min(n, BEKLE.length) - 1] * 1000 })) }

let tus = null

// dene(pin): true dönerse ekran kapanır, yazı dönerse o yazı gösterilir ve baştan sorulur.
export function sifreSor({ baslik, alt = "", dene, vazgec = null, unuttum = null, sayac = false }) {
  const yer = $("kilit")
  let pin = "", mesgul = false, saat = null
  const noktalar = el("div", { class: "kilit__nokta" }, Array.from({ length: HANE }, () => el("i")))
  const h = el("h2", {}, baslik), not = el("p", { class: "kilit__not", role: "status" }, alt)
  const ciz = () => [...noktalar.children].forEach((x, i) => x.classList.toggle("dolu", i < pin.length))
  const kapat = () => { clearInterval(saat); removeEventListener("keydown", tus); tus = null; yer.hidden = true; yer.replaceChildren(); document.body.classList.remove("kilitli") }

  const bekleyen = () => (sayac ? Math.ceil((hatalar().son - Date.now()) / 1000) : 0)
  const bekle = () => {
    const kalan = bekleyen()
    tuslar.classList.toggle("bekle", kalan > 0)
    if (kalan > 0) { not.textContent = `Çok kez yanlış yazıldı. ${kalan > 90 ? `${Math.ceil(kalan / 60)} dakika` : `${kalan} saniye`} sonra yeniden dene.`; saat ??= setInterval(bekle, 1000) }
    else if (saat) { clearInterval(saat); saat = null; not.textContent = alt }
  }
  const bas = async (r) => {
    if (mesgul || bekleyen() > 0) return
    pin = r === "sil" ? pin.slice(0, -1) : (pin + r).slice(0, HANE)
    ciz()
    if (pin.length < HANE) return
    mesgul = true
    const sonuc = await dene(pin)
    mesgul = false
    if (sonuc === true) { if (sayac) hataSil(); return kapat() }
    if (sayac) hataEkle()
    pin = ""; ciz()
    if (sonuc.baslik) { h.textContent = sonuc.baslik; not.textContent = sonuc.alt ?? ""; return }
    not.textContent = sonuc
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) noktalar.animate([{ transform: "none" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "none" }], { duration: 220 })
    bekle()
  }
  const dugme = (r) => el("button", { type: "button", onclick: () => bas(r), "aria-label": r === "sil" ? "Son haneyi sil" : null }, r === "sil" ? ikon("sil") : r)
  const tuslar = el("div", { class: "kilit__tus" }, [..."123456789"].map(dugme), el("span"), dugme("0"), dugme("sil"))

  if (tus) removeEventListener("keydown", tus)
  tus = (e) => { if ($("pencere").open) return; if (/^\d$/.test(e.key)) bas(e.key); else if (e.key === "Backspace") bas("sil"); else if (e.key === "Escape" && vazgec) { kapat(); vazgec() } }
  addEventListener("keydown", tus)
  yer.replaceChildren(el("div", { class: "kilit__ic" },
    el("img", { src: "/ikon/ikon.svg", alt: "", width: 60, height: 60 }), h, not, noktalar, tuslar,
    unuttum ? el("button", { type: "button", class: "kilit__alt", onclick: () => unuttum(kapat) }, "Şifremi unuttum") : null,
    vazgec ? el("button", { type: "button", class: "kilit__alt", onclick: () => { kapat(); vazgec() } }, "Vazgeç") : null))
  document.body.classList.add("kilitli")
  yer.hidden = false
  document.activeElement?.blur()
  bekle()
}
