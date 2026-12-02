# 001: CI'da lint ve main'in korunması

Durum: onaylandı, 2026-12-02.

## Sorun

Kural şu: CI her PR'da test, tip ve lint denetler; `main` korunur ve bu denetimler geçmeden birleştirme olmaz. Neuron 101'in CI'ı `.github/workflows/kontrol.yml` tip denetimi, birim ve defter testleri, derleme ve uçtan uca testleri tek bir işte çalıştırıyor. Eksikler:

- Lint yok. Tip denetimi şunları yakalamaz: React hook kurallarının çiğnenmesi, örneğin bir effect'in bağımlılık listesinde eksik değişken; kullanılmayan değişken ve içe aktarma; `==` gibi hataya açık yazımlar; boş `catch` blokları. Sahne bileşenleri çizim, sürükleme ve zamanlayıcı için çok sayıda effect kullanıyor.
- `main` korumasız: kırmızı CI ile de birleştirilebiliyor, force push yapılabiliyor.
- Her şey tek işte olduğu için hızlı bir tip hatası bile uçtan uca testlerin kurulumu bitene kadar görünmüyor.

## Seçenekler

1. **ESLint**, `typescript-eslint`, `eslint-plugin-astro` ve `eslint-plugin-react-hooks` ile. Sektörde en yaygın lint aracı; Astro, TypeScript ve React dosyalarını tek ayarla tarar.
2. **Biome.** Tek bir program, lint ve biçimlendirmeyi birlikte yapar, çok hızlı. Astro dosyalarında desteği kısmi, eklenti sistemi sınırlı.
3. **Lint yok, yalnızca TypeScript'in sıkı ayarları.** Kuralı karşılamaz, hook hatalarını yakalamaz.

## Seçilen yol ve nedeni

**ESLint.** İş ilanlarında ve hazır projelerde en çok karşılaşılan araç. `react-hooks` kuralları bu projede gerçek hata yakalar. Root 101'de de aynı araç seçildi; iki projenin ayarı aynı kalır. Bu boyutta hız sorun değil.

Ayar `eslint.config.js` dosyasında:
- `@eslint/js`, `typescript-eslint`, `eslint-plugin-astro` ve `react-hooks` önerilen kuralları.
- Tip bilgisi kullanan kurallar açılmaz: tipleri `astro check` zaten denetliyor, tip bilgili lint CI'ı birkaç kat yavaşlatır.
- Biçimlendirme kuralı yok, Prettier eklenmez.
- Derleme çıktıları, test raporları, ekran görüntüleri ve `vendor/` taranmaz.
- Komut `npm run lint`, yani `eslint . --max-warnings 0`: uyarı da CI'ı durdurur. Durdurmayan uyarı zamanla birikir ve okunmaz olur.
- Tarayıcı ve Node genel adları `globals` paketinden gelir.

**CI iki işe bölünür.** Tek dosyada kalır:
- `kontrol`: kurulum, lint, tip denetimi, birim ve defter testleri, derleme. Birkaç dakikada biter, hata varsa önce burada görünür.
- `uctan-uca`: derleme ve Playwright testleri, masaüstü ve telefon boyutunda.
- İşlere ayrıca görünen ad verilmez. GitHub zorunlu denetimi işin görünen adıyla eşleştirir; ad iş kimliğinden farklı olursa korumadaki denetim hiç gelmez ve PR sonsuza kadar bekler.
- Bir PR'a yeni push gelince o PR'ın eski çalışması iptal edilir. `main`'deki her commit kendi grubunda çalışır ve iptal edilmez; her birleştirme doğrulanmış olmalı.

**PR şablonu** `.github/pull_request_template.md` İngilizce başlıklarla yazılır: What changed, Why, How it was tested, Risk, Rollback. Repodaki PR başlıkları ve commit mesajları İngilizce; Root 101'de de aynı seçim yapıldı.

**Dal koruması**, komutlarını CI ilk kez iki işle geçince veririm:
- `main`'e yalnızca PR ile girilir.
- `kontrol` ve `uctan-uca` geçmeden birleştirme yok, branch `main`'in güncel haliyle sınanmış olmalı.
- Onay sayısı sıfır. Tek kişilik projede onay istemek kendi PR'ını birleştirmeyi imkansız kılar; onayın yerini bağımsız tarama ve savunma turu tutar.
- Force push ve `main`'in silinmesi kapalı.

## Bedeli

- Altı geliştirme bağımlılığı: `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-astro`, `eslint-plugin-react-hooks`, `globals`. Siteye giden koda hiçbiri girmez.
- İlk çalıştırmada 140 dosyada bulgu çıkmadı. Kuralların çalıştığı, bilerek hatalı yazılmış geçici bir bileşenle doğrulandı: koşullu hook, eksik effect bağımlılığı, kullanılmayan değişken ve boş `catch` yakalandı.
- `typescript-eslint` şu an TypeScript 6.1'den küçük sürümleri destekliyor. TypeScript 6.1 çıkınca bu destek gelene kadar TypeScript yükseltmesi bekler.
- İki iş, bağımlılıkları iki kez kurar; CI'ın toplam süresi biraz uzar, ama hızlı hata daha erken görünür.
- Koruma açıldıktan sonra küçük bir metin düzeltmesi de PR ve yeşil CI ister.
