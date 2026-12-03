# 003: Etiketsiz öğrenmek ünitesinin yapısı

Durum: onaylandı, 2026-12-03.

## Sorun

7. ünitede 6 konu var: etiketsiz veri, k-means, k'yı seçmek, hiyerarşik kümeleme, DBSCAN, PCA. Kod yazmadan beş şeyin kararlaştırılması gerekiyor:

1. Hangi veriyle anlatılacağı.
2. İki eksenin ölçeği. Kümeleme uzaklığa dayanıyor, veri tahtası ise iki ekseni ayrı ölçekliyor.
3. Hiyerarşik kümelemenin ağacı, yani dendrogram, nereye çizilecek.
4. Rastgelelik.
5. Yeni kodun hangi dosyalarda duracağı ve adları.

## 1. Veri

**Seçenekler:**
1. Bilinen açık veri setleri, örneğin Iris ya da AVM müşterileri. Yüzlerce nokta sahnede kalabalık kalır, kümeler de konunun anlatmak istediği durumu her zaman göstermez.
2. Tohumla üretilen Gauss kümeleri. Esnek, ama bir hikayesi yok ve her tohumda başka bir resim çıkar.
3. Elle yazılmış, gerçek bir durumu anlatan küçük veri setleri.

**Seçilen yol:** elle yazılmış küçük setler. Sahne okunur kalır, testler ve defterler aynı sayıları görür, k-means'in yanıldığı ve DBSCAN'in ayırdığı durum bilerek kurulur. 3. ve 4. ünitedeki dondurma ve gün verileri de böyle.

- **Kafe:** bir kafenin 25 müşterisi, bir aydaki hafta içi ve hafta sonu ziyaret sayısı. Gözle üç grup seçiliyor: seyrek gelenler, hafta içi gelen çalışanlar, hafta sonu da gelenler. Üç grup birbirine yaklaşık eşit uzaklıkta durur, bir müşteri ise hepsinden uzakta tek başınadır. Böylece dirsek ve siluet aynı k'yı bulur, aykırı nokta da ayrıca anlatılır. Etiketsiz veri, k-means ve k'yı seçmek bu veriyi kullanır.
- **Kafe, 10 müşteri:** aynı setten A ile J arası harflenmiş 10 müşteri. Hiyerarşik kümeleme bunu kullanır; dendrogramın yaprakları okunur kalsın diye nokta sayısı 10'u geçmez.
- **Park:** bir parkta kaydedilen konumlar. Noktalar kıvrılan iki yürüyüş yolu boyunca diziliyor, birkaç nokta yolların dışında. DBSCAN bu veriyi kullanır: önce k-means'in yolları düz bir çizgiyle yanlış böldüğü gösterilir, sonra DBSCAN iki yolu ayırır ve dışarıdaki noktaları gürültü sayar.
- **Dondurma:** 3. ünitedeki sıcaklık ve satış verisi. PCA bunu kullanır; iki özellik birlikte artıyor, tek bir eksene indirgenebiliyor. Öğrenci veriyi önceki üniteden tanıyor.

**Bedeli:** veri sabit; öğrenci noktaları sürükleyerek veriyi değiştirebilir, 3. ünitedeki gibi, ama yeni bir veri seti üretemez.

## 2. Eksen ölçeği

Veri tahtası iki ekseni ayrı ölçekliyor. Kümelemede bu yanıltır: bir daire elips gibi görünür, gözle en yakın görünen merkez gerçekte en yakın olmayabilir.

**Seçilen yol:** 7. ünitedeki her sahnede iki eksenin bir birimi aynı sayıda piksel tutar. Grafik alanı 476 × 250 piksel, bu yüzden eksen aralıklarının oranı yaklaşık 1,9 seçilir. Kafe verisinde iki eksen de ziyaret sayısı olduğu için birimler zaten aynı. Dondurmada sıcaklık ve satış farklı birimli; PCA'nın ilk adımı veriyi standartlaştırmak, sahne standartlaşmış değerleri çizer ve bu adım metinde anlatılır. Bir test, ünitedeki her sahnede iki eksenin piksel başına biriminin eşit olduğunu denetler.

**Bedeli:** eksen aralıkları serbestçe seçilemez, veri bu orana göre yerleştirilir.

## 3. Dendrogram

**Seçenekler:**
1. Yeni bir dendrogram sahnesi. Ağaç tek başına durur, noktalarla bağı görünmez.
2. Veri tahtasının solunda bir dendrogram paneli, 3. ünitedeki örnek tablosunun durduğu yerde. Sağda noktalar birleştikçe solda ağacın dalları birleşir; iki görüntü aynı adımda okunur.
3. 2. ünitedeki oyun ağacı sahnesi. Düzeni minimax ağacına göre sabit; dendrogramın dal yükseklikleri uzaklık gösterdiği için uymaz.

**Seçilen yol:** 2. Dalların yüksekliği birleşen iki kümenin uzaklığıdır, eksende çentiklerle okunur. Bağlantı türü bir girdidir: tek, tam ve ortalama bağlantı.

**Bedeli:** veri tahtası büyür; dendrogram dalları ve yaprak yazıları çakışma testine girer.

## 4. Rastgelelik

Yalnızca k-means rastgelelik kullanır: ilk merkezler. Panelde bir **tohum** ve bir **başlangıç** girdisi olur: rastgele ya da k-means++. Varsayılan tohum iyi bir sonuca ayarlanır; kötü bir yerel çözüme düşen tohumlar ölçülür ve uyarıda söylenir, 6. ünitedeki gibi. Hiyerarşik kümeleme, DBSCAN ve PCA rastgelelik kullanmaz. Defterler mulberry32'yi Python'da yeniden kurar.

## 5. Dosyalar ve adlar

Mevcut düzen bozulmaz: hesap `src/lib/` altında, içerik `icerik/07-etiketsiz/` altında. Yeni sahne türü yok.

| Dosya | İçerik |
|---|---|
| `src/lib/etiketsiz-veri.ts` | kafe, park ve dondurma verileri, eksen tanımları |
| `src/lib/kumeleme.ts` | k-means, k-means++, küme içi kareler toplamı, siluet, hiyerarşik kümeleme, DBSCAN |
| `src/lib/pca.ts` | standartlaştırma, kovaryans matrisi, izdüşüm |
| `src/lib/ozdeger.ts` | 1. ünitedeki `ozdegerler` fonksiyonu buraya taşınır; özdeğer konusu ve PCA ortak kullanır |
| `src/components/sahneler/VeriSahnesi.tsx` | dendrogram paneli |

Sahnelerde k'yı seçmek grafik tahtasını kullanır: her k için bir çubuk, önce küme içi kareler toplamı ve dirsek, sonra siluet. Dirsek, ilk ve son çubuğun tepesini birleştiren doğrunun en çok altında kalan k olarak seçilir; ikinci farka bakan kural düzgün azalan eğrilerde hep k = 2 verdiği için bırakıldı. DBSCAN'in ε çemberleri mevcut `elips-*` varlığıyla, iki yarıçap eşit verilerek çizilir; eşit eksen ölçeği sayesinde daire görünür. Küme merkezleri kare noktalarla çizilir; noktaya eklenen `merkez` alanı kareyi büyütür ve çerçevesini kalınlaştırır, böylece merkez müşterilerden ayrılır. Yeni varlık adları: dendrogram dalları `dal-*`, yaprak yazıları `yaprak-*`. Kütüphane panellerinde scikit-learn kullanılır: `KMeans`, `silhouette_score`, `AgglomerativeClustering` ile SciPy'nin `dendrogram` fonksiyonu, `DBSCAN`, `PCA`.

## Ünitenin bölümleri

Her bölüm kendi branch'inde:
1. Etiketsiz veri, k-means, k'yı seçmek, DBSCAN. Hepsi mevcut sahnelerle. Tek PR.
2. Dendrogram paneli, hiyerarşik kümeleme ve PCA. Tek PR.
