# Deftere Yaz

Esnaf için veresiye defteri. "Mehmet abi 250 ekmek" yazıyorsun, kimin hesabına ne yazılacağını kendisi anlıyor. Telefonda durur, internetsiz çalışır, üyelik istemez.

Denemek için: https://defter.burakkarademir.dev

<p><img src="acik/resim/liste.webp" width="270" alt="Kişi listesi: toplam alacak, sözünün günü gelenler ve diğer müşteriler"> <img src="acik/resim/hesap.webp" width="270" alt="Bir müşterinin hesabı: borcu, verdiği söz ve satırları"></p>

## Nasıl yazılır

| Sen yazarsın | Deftere geçen |
|---|---|
| Mehmet abi 250 ekmek | Mehmet Abi, ekmek, 250 aldı |
| ayse teyze 500 odedi | Ayşe Teyze, 500 verdi |
| Ali 3 çuval yem 2.400 | Ali, 3 çuval yem, 2.400 aldı |
| Ali iki bin beş yüz yem | Ali, yem, 2.500 aldı |
| Ali dün 80 ekmek | dünün tarihiyle 80 aldı |
| Ali cuma verecek | cuma günü Ali listenin başında |
| Ali hesabı kapattı | kalan borcun hepsi ödendi |
| Ali 0532 111 22 33 | Ali'nin telefonu kaydedilir |

Yazmadan önce ne anladığını gösterir. Aynı adda iki kişi varsa sorar, tutar yoksa yazmaz.

Ayrıştırma için yapay zeka modeli ya da dış servis yok. Kurallar [acik/src/ayristir.js](acik/src/ayristir.js) içinde, örnekleri de [test/ayristir.test.js](test/ayristir.test.js) içinde.

## Neler var

- Müşterinin hesabını WhatsApp'tan göndermek için hazır mesaj. Gönder tuşuna sen basarsın.
- Söz tarihi. Günü gelen en üste çıkar.
- Yanlış satır silinmez, üstü çizilir.
- Dört haneli şifre.
- Parolalı yedek ve Excel için CSV.
- İsim arama, borca ve süreye göre sıralama.

## Çalıştır

Node.js 22 veya üstü. Kurulacak bağımlılık yok.

```sh
git clone https://github.com/burakaradmr/deftere-yaz.git
cd deftere-yaz
npm start
```

Sonra http://127.0.0.1:8177 adresini aç. Ana ekrana ekleme, internetsiz açılış, mikrofon, şifre ve parolalı yedek HTTPS ya da localhost ister.

## Test

```sh
npm test
```

32 birim testi: ayrıştırıcı, hesap, yedek, şifre, sunucu.

Gerçek tarayıcıda uçtan uca deneme için playwright-core gerekir:

```sh
PLAYWRIGHT=/yol/playwright-core TARAYICI=/yol/chrome node test/tarayici.mjs chromium 390
```

Son sürümde Chromium'da telefon ve masaüstü genişliğinde, WebKit'te telefon genişliğinde geçti.

## Bilmen gerekenler

- Gerçek bir telefonda ve sesli yazmayla henüz denemedim.
- Defter yalnız cihazda durur. Telefon bozulursa ve yedek yoksa gider.
- Şifre ekranı kapatır ama veriyi cihazın içinde şifrelemez. Unutursan defter silinip yedekten yüklenir.
- iPhone, ana ekrana eklenmeyen sitenin verisini 7 gün açılmazsa silebilir. Uygulama bunu baştan söyler.
- Sesle yazmada sesi tarayıcının kendi servisi yazıya çevirir, ses Google ya da Apple'a gidebilir.
- Aynı kişi iki telefonda ayrı ayrı açılırsa, defterler birleşince iki kişi olarak kalır.
- Müşterinin adı, telefonu ve borcu kişisel veridir. Ticari kullanımdan önce bir hukukçuya sor.

## Dosyalar

| Yol | İçinde ne var |
|---|---|
| [acik/](acik) | yayındaki her şey: tanıtım sayfası, `defter/` uygulaması, `src/` ortak kod |
| [sunucu.mjs](sunucu.mjs) | yalnız `acik/` klasörünü veren küçük sunucu |
| [test/](test) | testler, ekran görüntüsü ve ikon üretimi |
| [yayinla.sh](yayinla.sh) | kendi sunucumda son commit'i yayına alan betik |

Yazı tipleri Atkinson Hyperlegible Next, Figtree ve Inter. Üçü de SIL Open Font License, metinleri [acik/font/](acik/font) içinde.
