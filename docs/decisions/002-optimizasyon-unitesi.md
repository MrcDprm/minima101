# 002: Doğadan ilham alan optimizasyon ünitesinin yapısı

Durum: onaylandı, 2026-12-02.

## Sorun

6. ünitede 11 konu var: optimizasyon arazisi, tepe tırmanma, tavlama benzetimi, genetik algoritma, seçim yöntemleri, gezgin satıcı, ağı genetik algoritmayla eğitmek, parçacık sürüsü, karınca kolonisi, yapay arı kolonisi, gri kurt. Kod yazmadan dört şeyin kararlaştırılması gerekiyor:

1. Aramanın yönü: en yüksek noktayı mı arıyoruz, en alçağı mı?
2. Sürü algoritmaları iki boyutlu bir yüzey istiyor. Mevcut arazi sahnesi tek boyutlu bir kesit çiziyor.
3. Konuların hepsi rastgelelik kullanıyor. Geri düğmesi, testler ve defterler her seferinde aynı sonucu görmeli.
4. Yeni kodun hangi dosyalarda duracağı ve adları.

## 1. Arama yönü

**Seçenekler:** en küçüğü aramak, literatürdeki test fonksiyonlarının çoğu böyle; ya da en büyüğü aramak.

**Seçilen yol:** bütün ünite en büyüğü arar, değere uygunluk ya da yükseklik denir. Tepe tırmanma adı, atlas görselindeki tepeler ve genetik algoritmanın uygunluğu hep bu yönü anlatıyor; öğrenci iki yönü birden izlemek zorunda kalmaz. İlk konuda bir cümleyle şu söylenir: bir kaybı en küçük yapmak, eksisini en büyük yapmakla aynı şeydir. 3. ünitedeki gradyan inişi en küçüğü arıyordu, bu bağ da o cümleyle kurulur.

**Bedeli:** parçacık sürüsü ve gri kurt makalelerindeki formüller en küçüğü aramak üzere yazılmış; konularda karşılaştırma işaretleri ters çevrilir ve metinde bu söylenir.

## 2. Hangi konu hangi sahnede

- **Tek boyutlu arazi, mevcut sahne:** optimizasyon arazisi, tepe tırmanma, tavlama benzetimi, genetik algoritma. Kesitte komşuya adım atmak, bir yerel tepede takılmak ve tavlamanın aşağı inmeyi kabul etmesi tek bakışta görülüyor. Genetik algoritmada her birey 8 bitlik bir kromozomdur; bitler kesitte bir konuma çevrilir, nüfus arazinin üstünde noktalar olarak durur.
- **Seçim yöntemleri:** rulet çarkı, turnuva ve sıralama; mevcut grafik tahtasında çubuklarla. Gerekirse dilimli çark çizimi bu sahneye eklenir.
- **Düğüm ve kenar çizimi, mevcut ağ sahnesi:** gezgin satıcı, karınca kolonisi ve ağı genetik algoritmayla eğitmek. Gezgin satıcı ve karınca kolonisinde 10 Türkiye ili gerçek konumlarına yakın yerlerde düğüm olur; tur kenarlarla, karınca kolonisinde feromon kenar kalınlığıyla çizilir. Ağı genetik algoritmayla eğitmek konusu da ağ sahnesindedir: 5. ünitedeki küçük 2-2-1 ağı çizilir, nüfusun en iyi bireyinin ağırlıkları kenarlarda görünür.
- **Yeni iki boyutlu yüzey sahnesi:** parçacık sürüsü, yapay arı kolonisi, gri kurt. Kuşbakışı bir harita: yükseklik eş yükselti eğrileri ve toprak tonlarıyla boyanır, ajanlar pirinç rengi noktalar, izleri ince çizgiler.

### Eş yükselti eğrileri nasıl çizilir

**Seçenekler:**
1. `d3-contour`: ızgara üzerindeki değerlerden dolgulu yükseklik bantlarını hesaplar. Marching squares algoritması, ISC lisanslı, tek bağımlılığı `d3-array`. Plan dosyasındaki teknoloji listesinde zaten var.
2. Marching squares'i kendimiz yazmak. Bağımlılık yok, ama eyer noktası durumları ve bantların kapalı çokgene dönüştürülmesi hataya açık.
3. Eğri yok, yalnızca renkli kareler. Kolay, ama atlas kimliğine uymuyor ve kaba görünüyor.

**Seçilen yol:** `d3-contour`. Bantlar sayfa derlenirken hesaplanır, tarayıcıya yalnızca hazır SVG yolları gider; kütüphane siteye giden JavaScript'e girmez. Mevcut arazi sahnesinde fonksiyon zaten derleme sırasında örnekleniyor, aynı yol izlenir.

**Yüzey fonksiyonu:** Gauss tepelerinin toplamı, tanım bölgesi iki eksende de −5 ile 5 arası. Üç hazır yüzey: tek tepe; iki tepe, alçağı başlangıca yakın ve aldatıcı; çok tepe, Rastrigin benzeri düzenli dizilmiş tepeler. Tepeler üst üste binince toplam 1'i aşabilir; bu yüzden her yüzey en büyük değerine bölünerek 0 ile 1 arasına getirilir. En büyük değer önce kaba bir ızgarada aranır, sonra bulunan noktanın çevresinde gittikçe incelen ızgaralarla yeri daraltılır; yalnızca ızgara değeri kullanılsaydı iki ızgara noktası arasındaki değer 1'i biraz aşabilirdi. Hesap yüzey ilk kullanıldığında bir kez yapılır. Nedeni: en yüksek noktanın yeri ve değeri kesin bilinir, testlerde algoritmanın buraya ulaştığı denetlenebilir; değerler 0 ile 1 arasında kaldığı için renk bantları her yüzeyde aynı anlamı taşır. Rastrigin ve Ackley gibi bilinen test fonksiyonlarının adları metinde anılır.

**Bedeli:** iki yeni bağımlılık, `d3-contour` ve `d3-array`, ikisi de yalnızca derlemede. Yeni bir sahne türü, onun çakışma testi ve uçtan uca testleri. Üç konu bu sahneye bağlı.

## 3. Rastgelelik

Mevcut `tohumluUretec`, yani mulberry32, kullanılır. Rastgelelik kullanan her konunun panelinde bir **tohum** girdisi olur; başka bir tohum aynı algoritmanın başka bir denemesidir. Varsayılan tohum, konunun anlattığı durumu gösteren bir denemeye ayarlanır; örneğin tepe tırmanmada yerel tepede takılma. Defterler aynı üreteci Python'da yeniden kurar; 2. ve 4. ünitedeki defterlerde bu zaten yapılıyor.

**Bedeli:** her konuda bir girdi daha. Bir algoritma rastgele sayıları başka bir sırayla çekerse TypeScript ve Python sonuçları ayrışır; defter testi bunu yakalar.

## 4. Dosyalar ve adlar

Mevcut düzen bozulmaz: hesap `src/lib/` altında, sahne `src/components/sahneler/` altında, içerik `icerik/06-optimizasyon/` altında.

| Dosya | İçerik |
|---|---|
| `src/lib/yerel-arama.ts` | tepe tırmanma, rastgele yeniden başlatma, tavlama benzetimi |
| `src/lib/genetik.ts` | kromozom, çaprazlama, mutasyon, seçim yöntemleri |
| `src/lib/gezgin.ts` | şehirler, tur uzunluğu, en yakın komşu, 2-opt, karınca kolonisi |
| `src/lib/yuzey.ts` | iki boyutlu yüzeyler, normalleştirme ve en yüksek nokta; tarayıcıya da gider |
| `src/lib/yuzey-bant.ts` | derlemede `d3-contour` ile bant hesabı; tarayıcıya gitmez |
| `src/lib/suru.ts` | parçacık sürüsü, yapay arı kolonisi, gri kurt |
| `src/components/sahneler/YuzeySahnesi.tsx` | yeni sahne, türü `yuzey` |

Sahne varlıklarının adları: ajanlar `ajan-*`, izler `iz-*`, şimdiye kadarki en iyi nokta `en-iyi`, yazılar `yazi-*`.

## Ünitenin bölümleri

Her bölüm kendi branch'inde:
1. Optimizasyon arazisi, tepe tırmanma, tavlama benzetimi, genetik algoritma, seçim yöntemleri. Tek PR.
2. Gezgin satıcı, karınca kolonisi, ağı genetik algoritmayla eğitmek. Tek PR.
3. İki PR: önce yüzey sahnesi ve `d3-contour`, sonra parçacık sürüsü, yapay arı kolonisi ve gri kurt konuları.
