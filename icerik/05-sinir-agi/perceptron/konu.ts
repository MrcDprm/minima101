import { konuTanimla } from '@/lib/konu.ts';
import { EKSEN_KAPI, hesapla, kapiBoya, kapiGirdileri, kapiUyarla, perceptronUret } from '@/lib/perceptron-konusu.ts';

// Varsayılan kapı VE.
const VARSAYILAN = 1;

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'perceptron',
  sira: 3,
  sahne: { tur: 'veri', veri: EKSEN_KAPI },
  onKosul: ['sinir-agi/noron', 'sinir-agi/aktivasyon'],
  ilgili: ['sinir-agi/xor', 'siniflandirma/svm'],
  girdiler: kapiGirdileri(VARSAYILAN),
  kalemler: ['cevir'],
  boya: kapiBoya,
  uyarla: kapiUyarla,
  uret: perceptronUret(VARSAYILAN),
  defter: {
    hesapla: (g) => {
      const h = hesapla(g, VARSAYILAN);
      return [h.son.w1, h.son.w2, h.son.b, h.guncellemeler.length, h.ogrendi ? 1 : 0, h.epok];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'X = [(0, 0), (0, 1), (1, 0), (1, 1)]',
        'Y = [{y0:t}, {y1:t}, {y2:t}, {y3:t}]',
        'w1, w2, b, lr = {w1}, {w2}, {b}, {lr}',
        '',
        'for epok in range(10):',
        '    hata = 0',
        '    for (a, c), y in zip(X, Y):',
        '        z = w1 * a + w2 * c + b',
        '        fark = y - (z >= 0)',
        '        if fark:',
        '            hata += 1',
        '            w1 += lr * fark * a',
        '            w2 += lr * fark * c',
        '            b += lr * fark',
        '    if hata == 0:',
        '        break',
      ],
      isaret: { kapi: [1, 2], baslangic: [3], guncelle: [7, 8, 9, 10, 11, 12, 13, 14], ogrendi: [15, 16], ogrenemedi: [5], ozet: [5, 12, 13, 14] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.linear_model import \\',
        '    Perceptron',
        '',
        'model = Perceptron(eta0={lr},',
        '                   max_iter=10)',
        'model.fit(X, Y)',
        'print(model.coef_, model.intercept_)',
        'print(model.score(X, Y))',
      ],
      isaret: { kapi: [6], baslangic: [4, 5], guncelle: [6], ogrendi: [8], ogrenemedi: [8], ozet: [6, 7, 8] },
    },
  },
});
