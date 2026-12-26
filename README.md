# Deftere Yaz

Esnaf için veresiye defteri. Telefonda çalışır, hesap açmak ve internet gerekmez.

Tek satır yazılır ya da söylenir, uygulama kimin hesabına ne yazılacağını kendisi anlar:

| Yazılan | Deftere geçen |
|---|---|
| Mehmet abi 250 ekmek | Mehmet Abi, ekmek, 250 aldı |
| ayse teyze 500 odedi | Ayşe Teyze, 500 verdi |
| Ali 3 çuval yem 2.400 | Ali, 3 çuval yem, 2.400 aldı |
| Ali iki bin beş yüz yem | Ali, yem, 2.500 aldı |
| Ali dün 80 ekmek | Ali, dünün tarihiyle 80 aldı |
| Ali cuma verecek | Ali'nin sözü cumaya yazılır, günü gelince listede çıkar |
| Ali hesabı kapattı | kalan borcun tamamı ödendi |
| Ali 0532 111 22 33 | Ali'nin telefonu kaydedilir |

Anladığını yazmadan önce defter satırı olarak gösterir. Aynı adda iki kişi varsa sorar, tutar yoksa yazmaz.

## Kurallar

- Satır silinmez, üstü çizilir. Çizilen satır görünür ama hesaba girmez.
- Tutarlar kuruş olarak tam sayı tutulur.
- Ödeme en eski borçtan düşer, "kaç gündür açık" buna göre hesaplanır.
- WhatsApp düğmesi yalnız mesajı hazırlar, gönderen sensin.

## Veri

Defter yalnız cihazda, tarayıcının IndexedDB alanında durur. Sunucuya hiçbir kayıt gitmez. Telefon bozulursa defter de gider, bu yüzden yedek dosyası alınır; yedek başka telefonda yüklenince iki defter birleşir. iPhone ana ekrana eklenmeyen sitenin verisini 7 gün açılmazsa silebilir, uygulama bunu baştan söyler.

Sesle yazmada sesi yazıya tarayıcının kendi servisi çevirir ve sesi Google ya da Apple'a gönderebilir. İlk kullanımda bu da söylenir.

## Çalıştırma

Node 22 ya da üstü yeter, bağımlılık yok.

    npm start        # http://127.0.0.1:8177
    npm test

Tarayıcı denemesi için playwright-core gerekir:

    PLAYWRIGHT=/yol/playwright-core TARAYICI=/yol/chrome node test/tarayici.mjs chromium 390

Ana ekrana ekleme, çevrimdışı açılış ve mikrofon HTTPS ister. Dosya değişince `sw.js` içindeki SURUM artırılır.

## Bilinen eksikler

- Aynı kişi iki telefonda ayrı ayrı açılıp defterler birleştirilirse iki kişi olarak kalır.
- Uygulama kilidi yok; telefonu eline alan defteri görür.
- Yedek dosyası şifresizdir.
- Müşteri bilgisi kişisel veridir. Satılacaksa aydınlatma metni ve sorumluluk konusu bir hukukçuya sorulmalı.

Yazı tipleri: Atkinson Hyperlegible Next ve Figtree, ikisi de SIL Open Font License.
