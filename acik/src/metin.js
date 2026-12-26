// Müşteriye giden yazılar ve ekrandaki tarih sözleri.
import { tl } from "./para.js"
import { bakiye, gecerli, sirala } from "./defter.js"

const tarih = (g) => { const [y, a, d] = g.split("-").map(Number); return new Date(y, a - 1, d) }
const gunAy = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" })
const kisaTarih = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" })
const haftaGunu = new Intl.DateTimeFormat("tr-TR", { weekday: "long" })

export const gunYaz = (g) => gunAy.format(tarih(g))
export const gunKisa = (g) => kisaTarih.format(tarih(g))

export function sozYaz({ tarih: g, kalan }) {
  if (kalan < -1) return `sözü ${-kalan} gün geçti`
  if (kalan === -1) return "sözü dün geçti"
  if (kalan === 0) return "bugün verecek"
  if (kalan === 1) return "yarın verecek"
  return kalan < 7 ? `${haftaGunu.format(tarih(g)).toLocaleLowerCase("tr")} verecek` : `${gunYaz(g)} verecek`
}

export function yasYaz(gun) {
  if (gun === null) return ""
  if (gun === 0) return "bugün yazıldı"
  if (gun < 60) return `${gun} gündür açık`
  return `${Math.floor(gun / 30)} aydır açık`
}

// Kibar ve kısa; borcu olmayana borç mesajı yazılmaz.
export function hesapMesaji(dukkan, kisi, kayitlar) {
  const b = bakiye(kayitlar)
  const son = sirala(kayitlar.filter(gecerli)).slice(-8)
  const satirlar = son.map((k) => `${gunKisa(k.gun)}  ${k.tur === "borc" ? k.aciklama || "alışveriş" : "ödeme"}  ${k.tur === "borc" ? "" : "-"}${tl(k.tutar)}`)
  const durum = b > 0 ? `hesabınız ${tl(b)}.` : b < 0 ? `bizde ${tl(-b)} alacağınız var.` : "hesabınız kapalı, borcunuz yok."
  return [`Merhaba ${kisi.ad}, ${dukkan ? `${dukkan} defterinde ` : ""}${durum}`, son.length ? `\nSon yazılanlar:\n${satirlar.join("\n")}` : "", b > 0 ? "\nMüsait olduğunuzda uğrarsanız sevinirim." : ""].filter(Boolean).join("\n")
}

export const whatsapp = (telefon, yazi) => `https://wa.me/${telefon ? "90" + telefon : ""}?text=${encodeURIComponent(yazi)}`

export function telefonOku(s) {
  const r = s.replace(/\D/g, "").replace(/^(0090|90|0)/, "")
  return /^5\d{9}$/.test(r) ? r : null
}
