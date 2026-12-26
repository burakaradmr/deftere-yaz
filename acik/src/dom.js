// Ekran parçaları. Metin her yerde textContent ile basılır, kullanıcı yazısı HTML olarak yorumlanmaz.
import { yaz } from "./para.js"

export const $ = (id) => document.getElementById(id)

export function el(ad, oz = {}, ...cocuk) {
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

const CIZIM = {
  geri: "M15 5l-7 7 7 7", ileri: "M9 5l7 7-7 7", kapat: "M6 6l12 12M18 6L6 18", sil: "M20 6H9l-6 6 6 6h11zM12.500 9.500l5 5M17.500 9.500l-5 5",
  mesaj: "M4 20l1.400-4.100A8 8 0 1 1 8.300 19zM8.500 10.500h7M8.500 13.500h4.500", tamam: "M4.500 12.500l5 5L19.500 7", yazici: "M7 9V4h10v5M7 17H4.500V9h15v8H17M7 14h10v6H7z",
  kalem: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3", dukkan: "M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M10 20v-5h4v5",
  kilit: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3", yedek: "M12 4v11M7.500 10.500L12 15l4.500-4.500M4 19.500h16", yukle: "M12 15.500V4.500M7.500 9L12 4.500 16.500 9M4 19.500h16",
  tablo: "M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14", bilgi: "M12 11v5.500M12 7.500v.1M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z", saat: "M12 7v5l3.500 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z"
}
export function ikon(ad) {
  const U = "http://www.w3.org/2000/svg", s = document.createElementNS(U, "svg"), y = document.createElementNS(U, "path")
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ikon")
  y.setAttribute("d", CIZIM[ad]); s.append(y)
  return s
}

// Büyük tutar: ₺ sayıdan küçük durur, ikisi satırda ayrılmaz.
export const buyukTutar = (kurus) => el("b", { class: "buyuk" }, yaz(kurus), el("span", { class: "buyuk__tl" }, "\u00a0₺"))
