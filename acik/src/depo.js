// Defter bu cihazda, IndexedDB içinde durur. Her işlem tek harekette yazılır: ya hepsi ya hiçbiri.
const AD = "deftere-yaz"
let vt = null

const istek = (r) => new Promise((ok, ret) => { r.onsuccess = () => ok(r.result); r.onerror = () => ret(r.error) })

export async function ac() {
  const r = indexedDB.open(AD, 1)
  r.onupgradeneeded = () => {
    r.result.createObjectStore("kisiler", { keyPath: "id" })
    r.result.createObjectStore("kayitlar", { keyPath: "id" })
    r.result.createObjectStore("ayar")
  }
  vt = await istek(r)
  vt.onversionchange = () => vt.close()
}

export async function oku() {
  const t = vt.transaction(["kisiler", "kayitlar", "ayar"])
  const [kisiler, kayitlar, ad, yedek, kilit] = await Promise.all([
    istek(t.objectStore("kisiler").getAll()), istek(t.objectStore("kayitlar").getAll()),
    istek(t.objectStore("ayar").get("ad")), istek(t.objectStore("ayar").get("yedek")), istek(t.objectStore("ayar").get("kilit"))])
  return { kisiler, kayitlar, ad: ad ?? "", yedek: yedek ?? null, kilit: kilit ?? null }
}

// { kisiler: [], kayitlar: [], sil: [["kayitlar", id]], ayar: { ad } }
export function yaz({ kisiler = [], kayitlar = [], sil = [], ayar = {} }) {
  return new Promise((ok, ret) => {
    const t = vt.transaction(["kisiler", "kayitlar", "ayar"], "readwrite", { durability: "strict" })
    t.oncomplete = () => { kanal?.postMessage("degisti"); ok() }
    t.onerror = t.onabort = () => ret(t.error ?? new Error("Yazılamadı"))
    for (const k of kisiler) t.objectStore("kisiler").put(k)
    for (const k of kayitlar) t.objectStore("kayitlar").put(k)
    for (const [yer, id] of sil) t.objectStore(yer).delete(id)
    for (const [a, d] of Object.entries(ayar)) t.objectStore("ayar").put(d, a)
  })
}

export const sifirla = () => new Promise((ok, ret) => {
  const yerler = ["kisiler", "kayitlar", "ayar"], t = vt.transaction(yerler, "readwrite")
  t.oncomplete = () => { kanal?.postMessage("degisti"); ok() }
  t.onerror = t.onabort = () => ret(t.error ?? new Error("Silinemedi"))
  for (const y of yerler) t.objectStore(y).clear()
})

// Defter iki sekmede açıksa öbürü de yenilenir.
const kanal = "BroadcastChannel" in globalThis ? new BroadcastChannel(AD) : null
export const degisince = (f) => kanal?.addEventListener("message", f)

// Tarayıcı yer açmak için defteri silmesin.
export const kaliciYap = () => navigator.storage?.persist?.().catch(() => false)
