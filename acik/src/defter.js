// Defterin hesabı. Saf işlevler: ekranı ve depoyu bilmez.
// Kayıt silinmez, üstü çizilir; çizilen satır görünür ama hesaba girmez.
import { yaz } from "./para.js"

export const gunu = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`
const gunSay = (a, b) => Math.round((Date.UTC(...bol(b)) - Date.UTC(...bol(a))) / 86_400_000)
const bol = (g) => { const [y, a, d] = g.split("-").map(Number); return [y, a - 1, d] }

export const gecerli = (k) => !k.cizildi
const isaret = (k) => (k.tur === "borc" ? k.tutar : -k.tutar)
export const sirala = (kayitlar) => [...kayitlar].sort((a, b) => a.gun.localeCompare(b.gun) || a.yazildi - b.yazildi)

export const bakiye = (kayitlar) => kayitlar.filter(gecerli).reduce((t, k) => t + isaret(k), 0)

// Ödeme en eski borçtan düşer. Kapanmamış ilk borcun gününü verir; borç yoksa null.
export function enEskiBorc(kayitlar) {
  let odenen = kayitlar.filter((k) => gecerli(k) && k.tur === "odeme").reduce((t, k) => t + k.tutar, 0)
  for (const k of sirala(kayitlar.filter((k) => gecerli(k) && k.tur === "borc"))) {
    if (odenen < k.tutar) return k.gun
    odenen -= k.tutar
  }
  return null
}

// Kişi listesi için özet.
export function hesapla(kisiler, kayitlar, bugun = gunu(new Date())) {
  const gruplar = new Map() // Map.groupBy eski telefonlarda yok
  for (const k of kayitlar) gruplar.has(k.kisi) ? gruplar.get(k.kisi).push(k) : gruplar.set(k.kisi, [k])
  return kisiler.map((kisi) => {
    const onun = gruplar.get(kisi.id) ?? []
    const b = bakiye(onun), eski = enEskiBorc(onun)
    // Söz, borç bitince kendiliğinden düşer.
    const soz = b > 0 && kisi.soz ? { ...kisi.soz, kalan: gunSay(bugun, kisi.soz.tarih) } : null
    return { kisi, bos: !onun.length, bakiye: b, yas: eski === null ? null : gunSay(eski, bugun), soz, son: onun.reduce((m, k) => Math.max(m, k.yazildi), kisi.acildi) }
  })
}

export function toplamAlacak(ozetler) {
  return ozetler.reduce((t, o) => t + Math.max(0, o.bakiye), 0)
}

export const SIRALAR = {
  son: (a, b) => b.son - a.son,
  cok: (a, b) => b.bakiye - a.bakiye,
  eski: (a, b) => (b.yas ?? -1) - (a.yas ?? -1),
  ad: (a, b) => a.kisi.ad.localeCompare(b.kisi.ad, "tr")
}

// İki defteri birleştirir: aynı kayıt bir kez durur, üstü çizilen çizili kalır, kişide son değişiklik geçerlidir.
export function birlestir(a, b) {
  const kisiler = new Map(a.kisiler.map((k) => [k.id, k]))
  for (const k of b.kisiler) {
    const v = kisiler.get(k.id)
    if (!v || (k.degisti ?? 0) > (v.degisti ?? 0)) kisiler.set(k.id, k)
  }
  const kayitlar = new Map(a.kayitlar.map((k) => [k.id, k]))
  for (const k of b.kayitlar) {
    const v = kayitlar.get(k.id)
    kayitlar.set(k.id, v ? { ...v, cizildi: v.cizildi && k.cizildi ? Math.min(v.cizildi, k.cizildi) : v.cizildi || k.cizildi || null } : k)
  }
  return { kisiler: [...kisiler.values()], kayitlar: [...kayitlar.values()] }
}

const GUN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const metin = (x, n) => (typeof x === "string" ? x.slice(0, n) : "")
const zaman = (x) => (Number.isSafeInteger(x) && x > 0 ? x : null)

// Dışarıdan gelen yedeğe güvenilmez: her alan denetlenir, yalnız bilinen alanlar alınır.
export function yedekOku(yazi) {
  let y
  try { y = JSON.parse(yazi) } catch { throw new Error("Bu dosya bir Deftere Yaz yedeği değil.") }
  if (y?.uygulama !== "deftere-yaz" || !Array.isArray(y.kisiler) || !Array.isArray(y.kayitlar)) throw new Error("Bu dosya bir Deftere Yaz yedeği değil.")
  if (y.surum !== 1) throw new Error("Bu yedek daha yeni bir sürümden. Önce uygulamayı güncelle.")
  const bozuk = () => { throw new Error("Yedek dosyası bozuk, hiçbir şey değiştirilmedi.") }
  const kimlik = (x) => (typeof x === "string" && /^[\w-]{1,64}$/.test(x) ? x : bozuk())
  const kisiler = y.kisiler.map((k) => ({
    id: kimlik(k?.id), ad: metin(k.ad, 60).trim() || bozuk(), telefon: /^5\d{9}$/.test(k.telefon) ? k.telefon : null,
    soz: k.soz && GUN.test(k.soz.tarih) ? { tarih: k.soz.tarih, tutar: Number.isSafeInteger(k.soz.tutar) && k.soz.tutar > 0 ? k.soz.tutar : null } : null,
    acildi: zaman(k.acildi) ?? bozuk(), degisti: zaman(k.degisti) ?? 0
  }))
  const var_ = new Set(kisiler.map((k) => k.id))
  const kayitlar = y.kayitlar.map((k) => ({
    id: kimlik(k?.id), kisi: var_.has(k.kisi) ? k.kisi : bozuk(), tur: k.tur === "borc" || k.tur === "odeme" ? k.tur : bozuk(),
    tutar: Number.isSafeInteger(k.tutar) && k.tutar > 0 ? k.tutar : bozuk(), aciklama: metin(k.aciklama, 120),
    gun: GUN.test(k.gun) ? k.gun : bozuk(), yazildi: zaman(k.yazildi) ?? bozuk(), cizildi: zaman(k.cizildi)
  }))
  return { ad: metin(y.ad, 40), kisiler, kayitlar }
}

export const yedekYaz = ({ ad, kisiler, kayitlar }) =>
  JSON.stringify({ uygulama: "deftere-yaz", surum: 1, tarih: new Date().toISOString(), ad, kisiler, kayitlar }, null, 1)

// Excel için: noktalı virgül ve BOM Türkçe Excel'de doğrudan açılır. =, +, -, @ ile başlayan hücre formül sayılmasın diye korunur.
export function csv(kisiler, kayitlar) {
  const ad = new Map(kisiler.map((k) => [k.id, k.ad]))
  const h = (x) => `"${String(x).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`
  const satir = sirala(kayitlar).map((k) => [k.gun.split("-").reverse().join("."), ad.get(k.kisi) ?? "", k.aciklama,
    k.tur === "borc" ? yaz(k.tutar) : "", k.tur === "odeme" ? yaz(k.tutar) : "", k.cizildi ? "üstü çizili" : ""].map(h).join(";"))
  return "\ufeff" + [["Tarih", "Kişi", "Açıklama", "Aldı", "Verdi", "Durum"].map(h).join(";"), ...satir].join("\r\n")
}
