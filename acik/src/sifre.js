// Parolalı yedek ve kilit şifresi. Hepsi tarayıcının kendi WebCrypto'suyla yapılır, HTTPS ister.
const TUR = 600_000 // PBKDF2 adım sayısı
export const sifreVar = () => Boolean(globalThis.crypto?.subtle)

const rastgele = (n) => crypto.getRandomValues(new Uint8Array(n))
const metne = (b) => { let s = ""; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s) }
const bayta = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const ham = (parola) => crypto.subtle.importKey("raw", new TextEncoder().encode(parola.normalize("NFC")), "PBKDF2", false, ["deriveBits", "deriveKey"])
const turet = (tuz, tur) => ({ name: "PBKDF2", hash: "SHA-256", salt: tuz, iterations: tur })

async function anahtar(parola, tuz, tur, is) {
  return crypto.subtle.deriveKey(turet(tuz, tur), await ham(parola), { name: "AES-GCM", length: 256 }, false, [is])
}

export async function sifrele(yazi, parola) {
  const tuz = rastgele(16), iv = rastgele(12)
  const veri = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await anahtar(parola, tuz, TUR, "encrypt"), new TextEncoder().encode(yazi))
  return JSON.stringify({ uygulama: "deftere-yaz", sifreli: { tur: TUR, tuz: metne(tuz), iv: metne(iv), veri: metne(veri) } })
}

// Parolalı yedekse içindeki kutuyu verir, değilse null.
export function sifreliMi(yazi) {
  try { const y = JSON.parse(yazi); return y?.uygulama === "deftere-yaz" && typeof y.sifreli?.veri === "string" ? y.sifreli : null } catch { return null }
}

export async function coz({ tur, tuz, iv, veri }, parola) {
  if (!Number.isSafeInteger(tur) || tur < 1 || tur > 5_000_000) throw new Error("Yedek dosyası bozuk, hiçbir şey değiştirilmedi.")
  try {
    const acik = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bayta(iv) }, await anahtar(parola, bayta(tuz), tur, "decrypt"), bayta(veri))
    return new TextDecoder().decode(acik)
  } catch { throw new Error("Parola yanlış ya da dosya bozuk.") }
}

// Kilit: şifrenin kendisi değil, tuzlu özeti saklanır.
async function pinOzeti(pin, tuz, tur) {
  return metne(await crypto.subtle.deriveBits(turet(tuz, tur), await ham(pin), 256))
}
export async function kilitYap(pin) {
  const tuz = rastgele(16)
  return { tur: TUR, tuz: metne(tuz), ozet: await pinOzeti(pin, tuz, TUR) }
}
export const kilitUyar = async (pin, k) => (await pinOzeti(pin, bayta(k.tuz), k.tur)) === k.ozet
