import { konuTanimla } from '@/lib/konu.ts';
import { EKSEN_KAPI, hesapla, kapiBoya, kapiGirdileri, kapiUyarla, perceptronUret } from '@/lib/perceptron-konusu.ts';
import { adim, ayrilabilirMi } from '@/lib/sinir.ts';
import { zeminOf } from '@/lib/siniflandirma.ts';

// Varsayılan kapı özel veya, XOR. Perceptron denendikten sonra iki doğruyla çözüm gösterilir: x + y = 0,5 ve
// x + y = 1,5 doğrularının arası 1, dışı 0.
const VARSAYILAN = 3;

const uret = perceptronUret(VARSAYILAN, (h) => [
  // Öğrenemedi ise iki neden olabilir: kapı ayrılamaz ya da ayrılabilir ama 10 epok yetmedi.
  { id: h.ogrendi ? 'ayrilabilir' : ayrilabilirMi(h.y) ? 'yavas' : 'imkansiz', duration: 500 },
  {
    id: 'iki-dogru',
    duration: 1000,
    patch: {
      'cizgi-sinir': null,
      'parca-sinir': null,
      'cizgi-h1': { w: -1, b: 0.5, renk: 'gol', kesik: 1 },
      'cizgi-h2': { w: -1, b: 1.5, renk: 'pirinc', kesik: 1 },
      zemin: zeminOf(EKSEN_KAPI, (x, y) => adim(x + y - 0.5) - adim(x + y - 1.5)),
    },
  },
]);

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'xor',
  sira: 4,
  sahne: { tur: 'veri', veri: EKSEN_KAPI },
  onKosul: ['sinir-agi/perceptron'],
  ilgili: ['sinir-agi/gizli-katman', 'siniflandirma/kernel'],
  girdiler: kapiGirdileri(VARSAYILAN),
  kalemler: ['cevir'],
  boya: kapiBoya,
  uyarla: kapiUyarla,
  uret,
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
        'print(hata)',
      ],
      isaret: { kapi: [1, 2], baslangic: [3], guncelle: [7, 8, 9, 10, 11, 12, 13, 14], ogrendi: [15, 16], ogrenemedi: [5, 17], ayrilabilir: [15, 16], yavas: [5], imkansiz: [17], 'iki-dogru': [8], ozet: [5, 17] },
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
        'print(model.score(X, Y))',
      ],
      isaret: { kapi: [6], baslangic: [4, 5], guncelle: [6], ogrendi: [7], ogrenemedi: [7], ayrilabilir: [7], yavas: [7], imkansiz: [7], 'iki-dogru': [7], ozet: [6, 7] },
    },
  },
});
