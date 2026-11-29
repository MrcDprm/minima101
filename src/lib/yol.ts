// Yolun üniteleri, öğrenme sırasıyla. Konular eklendikçe her ünitenin konu listesi buradan
// değil, icerik klasöründen okunacak; konu sayısı planı tutar ve testte kontrol edilir.

export interface Unite {
  no: number;
  slug: string;
  ad: string;
  adEn: string;
  konuSayisi: number;
}

export const UNITELER: readonly Unite[] = [
  { no: 1, slug: 'matematik', ad: 'Matematik temelleri', adEn: 'Math foundations', konuSayisi: 11 },
  { no: 2, slug: 'arama', ad: 'Arama ile çözmek', adEn: 'Solving by search', konuSayisi: 10 },
  { no: 3, slug: 'ornekten-ogrenmek', ad: 'Örnekten öğrenmek', adEn: 'Learning from examples', konuSayisi: 11 },
  { no: 4, slug: 'siniflandirma', ad: 'Sınıflandırma', adEn: 'Classification', konuSayisi: 10 },
  { no: 5, slug: 'sinir-agi', ad: 'Sıfırdan sinir ağı', adEn: 'A neural network from scratch', konuSayisi: 12 },
  { no: 6, slug: 'optimizasyon', ad: 'Doğadan ilham alan optimizasyon', adEn: 'Nature-inspired optimization', konuSayisi: 11 },
  { no: 7, slug: 'etiketsiz', ad: 'Etiketsiz öğrenmek', adEn: 'Learning without labels', konuSayisi: 6 },
  { no: 8, slug: 'derin-egitim', ad: 'Derin ağları eğitmek', adEn: 'Training deep networks', konuSayisi: 9 },
  { no: 9, slug: 'goruntu-isleme', ad: 'Görüntü işleme', adEn: 'Image processing', konuSayisi: 14 },
  { no: 10, slug: 'evrisimli-aglar', ad: 'Evrişimli ağlar', adEn: 'Convolutional networks', konuSayisi: 10 },
  { no: 11, slug: 'bilgisayarli-goru', ad: 'Bilgisayarlı görü', adEn: 'Computer vision', konuSayisi: 8 },
  { no: 12, slug: 'diziler', ad: 'Diziler', adEn: 'Sequences', konuSayisi: 11 },
  { no: 13, slug: 'uretici-modeller', ad: 'Üretici modeller', adEn: 'Generative models', konuSayisi: 7 },
];

export const TOPLAM_KONU = UNITELER.reduce((t, u) => t + u.konuSayisi, 0);
