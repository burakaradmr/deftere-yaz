// Bütün tutarlar kuruş olarak tam sayıdır; kesirli sayıyla toplama yapılmaz.
const tam = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 })
const kurusla = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const EN_COK = 1_000_000_000_00 // bir milyar lira; üstü yazım hatasıdır

export function yaz(kurus) {
  return (kurus % 100 === 0 ? tam : kurusla).format(kurus / 100)
}

export const tl = (kurus) => `${yaz(kurus)}\u00a0₺` // sayı ile ₺ ayrı satıra düşmesin

// "2.400" bin ayırıcıdır, "2.50" ve "2,5" ondalık. Sayı değilse null.
export function rakamOku(s) {
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) return Number(s.replaceAll(".", "").replace(",", "."))
  if (/^\d+([.,]\d{1,2})?$/.test(s)) return Number(s.replace(",", "."))
  return null
}

export const kurusa = (lira) => Math.round(lira * 100)
