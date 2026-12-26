// Ekran görüntüsü ve deneme için uydurma defter. Kişilerin hepsi hayalidir.
import { gunu } from "../acik/src/defter.js"
import { ayristir } from "../acik/src/ayristir.js"

const SATIR = [
  [38, "Kahveci Osman 1.240 çay şeker"], [31, "Nurten Hanım 480 deterjan"], [26, "Kahveci Osman 600 ödedi"], [24, "Hüseyin Kaya 2 çuval yem 1.850"],
  [21, "Mehmet Usta 1.240,50 boya"], [17, "Zeynep Abla 320 süt peynir"], [15, "Nurten Hanım 480 ödedi"], [12, "Mehmet Usta 500 ödedi"], [11, "Selim Berber 275 havlu"],
  [9, "Mehmet Usta 180 fırça"], [8, "Kahveci Osman 415 çay"], [6, "Emine Teyze 145 un yağ"], [5, "Mehmet Usta 360 tiner"], [4, "Hüseyin Kaya 1.000 ödedi"],
  [3, "Ayşe Teyze 85 süt yumurta"], [2, "Selim Berber 60 kolonya"], [1, "Mehmet Usta 95 zımpara"], [0, "Zeynep Abla 140 ekmek zeytin"]
]
export function ornekDefter(simdi = new Date()) {
  const kisiler = [], kayitlar = []
  const gun = (n) => { const g = new Date(simdi); g.setDate(g.getDate() + n); return g }
  SATIR.forEach(([once, m], i) => {
    const s = ayristir(m, { kisiler }), t = +gun(-once) + i
    let k = s.kisi
    if (!k) kisiler.push(k = { id: `k${i}`, ad: s.yeniAd, telefon: null, soz: null, acildi: t, degisti: t })
    kayitlar.push({ id: `s${i}`, kisi: k.id, tur: s.tur, tutar: s.tutar, aciklama: s.aciklama, gun: gunu(gun(-once)), yazildi: t, cizildi: null })
  })
  const soz = (ad, n) => { kisiler.find((k) => k.ad === ad).soz = { tarih: gunu(gun(n)), tutar: null } }
  soz("Kahveci Osman", 0); soz("Mehmet Usta", 3)
  return { ad: "Çınar Market", kisiler, kayitlar }
}
