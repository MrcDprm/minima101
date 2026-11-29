// Yolun bütün konuları, öğrenme sırasıyla. Levha numarası bu sıradan gelir: konunun yoldaki yeri.
// Bir konu yazıldıkça icerik klasörüne eklenir; buradaki ad ve adres sayfadaki bağlantılar için kullanılır.

export interface KonuKaydi {
  readonly slug: string;
  readonly ad: string;
}

export interface Unite {
  readonly no: number;
  readonly slug: string;
  readonly ad: string;
  readonly adEn: string;
  readonly konular: readonly KonuKaydi[];
}

const k = (slug: string, ad: string): KonuKaydi => ({ slug, ad });

export const UNITELER: readonly Unite[] = [
  {
    no: 1, slug: 'matematik', ad: 'Matematik temelleri', adEn: 'Math foundations',
    konular: [
      k('vektor', 'Vektör'), k('vektor-toplama', 'Vektör toplama ve ölçekleme'), k('nokta-carpim', 'Nokta çarpım'),
      k('matris-carpimi', 'Matris çarpımı'), k('matris-donusumu', 'Matris dönüşümü'), k('ozdeger', 'Özdeğer ve özvektör'),
      k('turev', 'Türev'), k('zincir-kurali', 'Zincir kuralı'), k('gradyan', 'Kısmi türev ve gradyan'),
      k('olasilik', 'Olasılık ve Bayes'), k('dagilimlar', 'Dağılımlar ve entropi'),
    ],
  },
  {
    no: 2, slug: 'arama', ad: 'Arama ile çözmek', adEn: 'Solving by search',
    konular: [
      k('ajan', 'Ajan ve ortam'), k('arama-problemi', 'Problemi arama olarak kurmak'), k('bfs', 'BFS'), k('dfs', 'DFS'),
      k('uniform-cost', 'Uniform cost search'), k('sezgisel', 'Sezgisel fonksiyon'), k('a-yildiz', 'A*'),
      k('minimax', 'Minimax'), k('alfa-beta', 'Alfa-beta budama'), k('kisit-saglama', 'Kısıt sağlama'),
    ],
  },
  {
    no: 3, slug: 'ornekten-ogrenmek', ad: 'Örnekten öğrenmek', adEn: 'Learning from examples',
    konular: [
      k('kural-ve-ogrenme', 'Kural yazmak ve örnekten öğrenmek'), k('veri', 'Veri, özellik ve etiket'),
      k('dogrusal-regresyon', 'Doğrusal regresyon'), k('kayip-fonksiyonu', 'Kayıp fonksiyonu'),
      k('en-kucuk-kareler', 'En küçük kareler'), k('gradyan-inisi', 'Gradyan inişi'), k('ogrenme-orani', 'Öğrenme oranı'),
      k('cok-degiskenli-regresyon', 'Çok değişkenli regresyon'), k('egitim-test', 'Eğitim, doğrulama ve test'),
      k('asiri-ogrenme', 'Aşırı ve eksik öğrenme'), k('regresyon-olcutleri', 'Regresyon ölçütleri'),
    ],
  },
  {
    no: 4, slug: 'siniflandirma', ad: 'Sınıflandırma', adEn: 'Classification',
    konular: [
      k('lojistik-regresyon', 'Lojistik regresyon'), k('ikili-capraz-entropi', 'İkili çapraz entropi'), k('knn', 'kNN'),
      k('naive-bayes', 'Naive Bayes'), k('karar-agaci', 'Karar ağacı'), k('topluluk', 'Topluluk yöntemleri'),
      k('svm', 'SVM'), k('kernel', 'Kernel hilesi'), k('karisiklik-matrisi', 'Karışıklık matrisi ve ölçütler'),
      k('roc', 'ROC eğrisi'),
    ],
  },
  {
    no: 5, slug: 'sinir-agi', ad: 'Sıfırdan sinir ağı', adEn: 'A neural network from scratch',
    konular: [
      k('noron', 'Nöron'), k('aktivasyon', 'Aktivasyon fonksiyonları'), k('perceptron', 'Perceptron öğrenme kuralı'),
      k('xor', 'Tek doğrunun sınırı'), k('gizli-katman', 'Gizli katman'), k('ileri-yayilim', 'İleri yayılım'),
      k('hesaplama-grafigi', 'Hesaplama grafiği'), k('geri-yayilim', 'Geri yayılım'),
      k('softmax', 'Softmax ve çapraz entropi'), k('egitim-dongusu', 'Eğitim döngüsü'),
      k('rakam-tanima', 'Rakam tanıyan ağ'), k('kendin-ciz', 'Kendin çiz'),
    ],
  },
  {
    no: 6, slug: 'optimizasyon', ad: 'Doğadan ilham alan optimizasyon', adEn: 'Nature-inspired optimization',
    konular: [
      k('optimizasyon-arazisi', 'Optimizasyon arazisi'), k('tepe-tirmanma', 'Tepe tırmanma'),
      k('tavlama', 'Tavlama benzetimi'), k('genetik-algoritma', 'Genetik algoritma'), k('secim', 'Seçim yöntemleri'),
      k('gezgin-satici', 'Gezgin satıcı'), k('ga-ile-ag', 'Ağı genetik algoritmayla eğitmek'),
      k('parcacik-surusu', 'Parçacık sürüsü'), k('karinca-kolonisi', 'Karınca kolonisi'),
      k('ari-kolonisi', 'Yapay arı kolonisi'), k('gri-kurt', 'Gri kurt'),
    ],
  },
  {
    no: 7, slug: 'etiketsiz', ad: 'Etiketsiz öğrenmek', adEn: 'Learning without labels',
    konular: [
      k('etiketsiz-veri', 'Etiketsiz veri'), k('k-means', 'k-means'), k('k-secimi', "k'yı seçmek"),
      k('hiyerarsik', 'Hiyerarşik kümeleme'), k('dbscan', 'DBSCAN'), k('pca', 'PCA'),
    ],
  },
  {
    no: 8, slug: 'derin-egitim', ad: 'Derin ağları eğitmek', adEn: 'Training deep networks',
    konular: [
      k('kaybolan-gradyan', 'Kaybolan ve patlayan gradyan'), k('baslangic-agirliklari', 'Başlangıç ağırlıkları'),
      k('momentum', 'Momentum'), k('adam', 'RMSProp ve Adam'), k('ogrenme-orani-plani', 'Öğrenme oranı planı'),
      k('duzenlilestirme', 'L1 ve L2 düzenlileştirme'), k('dropout', 'Dropout'),
      k('batch-normalization', 'Batch normalization'), k('erken-durdurma', 'Erken durdurma'),
    ],
  },
  {
    no: 9, slug: 'goruntu-isleme', ad: 'Görüntü işleme', adEn: 'Image processing',
    konular: [
      k('dijital-goruntu', 'Dijital görüntü'), k('ornekleme', 'Örnekleme ve niceleme'), k('renk-uzaylari', 'Renk uzayları'),
      k('geometrik-donusum', 'Geometrik dönüşümler'), k('nokta-islemleri', 'Nokta işlemleri'),
      k('histogram', 'Histogram ve eşitleme'), k('evrisim', 'Evrişim'), k('yumusatma', 'Yumuşatma filtreleri'),
      k('kenar-bulma', 'Kenar bulma'), k('canny', 'Canny'), k('fourier', 'Fourier dönüşümü'),
      k('esikleme', 'Eşikleme ve Otsu'), k('morfoloji', 'Morfoloji'), k('segmentasyon', 'Bölge tabanlı segmentasyon'),
    ],
  },
  {
    no: 10, slug: 'evrisimli-aglar', ad: 'Evrişimli ağlar', adEn: 'Convolutional networks',
    konular: [
      k('evrisim-katmani', 'Evrişim katmanı'), k('stride-padding', 'Stride ve padding'), k('pooling', 'Pooling'),
      k('kanallar', 'Kanallar'), k('katmanlar-ne-gorur', 'Ağ katman katman ne görür'), k('lenet-alexnet', 'LeNet ve AlexNet'),
      k('vgg-inception', 'VGG ve Inception'), k('resnet', 'ResNet'), k('transfer-ogrenme', 'Transfer öğrenme'),
      k('veri-artirma', 'Veri artırma'),
    ],
  },
  {
    no: 11, slug: 'bilgisayarli-goru', ad: 'Bilgisayarlı görü', adEn: 'Computer vision',
    konular: [
      k('arka-plan-cikarma', 'Arka plan çıkarma'), k('hog', 'HOG ile klasik tanıma'), k('iou', 'Sınırlayıcı kutu ve IoU'),
      k('nms', 'Non-maximum suppression'), k('iki-asamali-tespit', 'İki aşamalı tespit'),
      k('tek-asamali-tespit', 'Tek aşamalı tespit'), k('anlamsal-segmentasyon', 'Anlamsal segmentasyon'),
      k('nesne-takibi', 'Nesne takibi'),
    ],
  },
  {
    no: 12, slug: 'diziler', ad: 'Diziler', adEn: 'Sequences',
    konular: [
      k('dizi-verisi', 'Dizi verisi'), k('tokenizasyon', 'Tokenizasyon'), k('kelime-gommeleri', 'Kelime gömmeleri'),
      k('rnn', 'RNN'), k('zamanda-geri-yayilim', 'Zamanda geri yayılım'), k('lstm-gru', 'LSTM ve GRU'),
      k('kodlayici-cozucu', 'Kodlayıcı ve çözücü'), k('dikkat', 'Dikkat mekanizması'), k('self-attention', 'Self-attention'),
      k('transformer', 'Transformer bloğu'), k('dil-modeli', 'Dil modeli metni nasıl üretir'),
    ],
  },
  {
    no: 13, slug: 'uretici-modeller', ad: 'Üretici modeller', adEn: 'Generative models',
    konular: [
      k('autoencoder', 'Autoencoder'), k('gurultu-giderici', 'Gürültü giderici autoencoder'),
      k('vae', 'Varyasyonel autoencoder'), k('rbm', 'Kısıtlı Boltzmann makinesi'), k('dbn', 'Derin inanç ağları'),
      k('gan', 'GAN'), k('gan-sorunlari', 'GAN eğitim sorunları'),
    ],
  },
];

export const TOPLAM_KONU = UNITELER.reduce((t, u) => t + u.konular.length, 0);

// "unite/konu" adresinden konunun kaydı, ünitesi ve levha numarası.
export function konuBul(yol: string): { unite: Unite; konu: KonuKaydi; levha: number; sira: number } | null {
  const [uniteSlug, konuSlug] = yol.split('/');
  let levha = 0;
  for (const u of UNITELER) {
    for (let i = 0; i < u.konular.length; i++) {
      levha++;
      const konu = u.konular[i];
      if (konu && u.slug === uniteSlug && konu.slug === konuSlug) return { unite: u, konu, levha, sira: i + 1 };
    }
  }
  return null;
}

// Yoldaki bütün konular sırayla, "unite/konu" adresleriyle.
export const YOL: readonly string[] = UNITELER.flatMap((u) => u.konular.map((c) => `${u.slug}/${c.slug}`));
