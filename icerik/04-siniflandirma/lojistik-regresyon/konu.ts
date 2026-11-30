import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Alet, type Uretim } from '@/lib/konu.ts';
import { EKSEN_P, gunAletleri, gunGirdileri, gunlerOf, gunYamasi, lojistikUydur, sigmoid, sigmoidAletleri, SINIR2 } from '@/lib/siniflandirma.ts';
import { enKucukKareler } from '@/lib/veri.ts';

export function hesapla(g: Readonly<Record<string, number>>) {
  const d = gunlerOf(g);
  const [w, b, esik, qx] = [g['w'] ?? 0.3, g['b'] ?? -6.6, g['esik'] ?? 0.5, g['qx'] ?? 25];
  const z = w * qx + b;
  const p = sigmoid(z);
  // Karar sınırı: olasılığın eşiğe eşit olduğu sıcaklık.
  const xs = (Math.log(esik / (1 - esik)) - b) / w;
  const lin = enKucukKareler(d.x, d.s);
  const ogr = lojistikUydur(d.x, d.s);
  return { d, w, b, esik, qx, z, p, sinif: p >= esik ? 1 : 0, xs, lin, ogr };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const deger = { w: h.w, b: h.b, p: h.p, sinif: h.sinif };
  const hesap = { qx: h.qx, z: h.z, esik: h.esik, xs: h.xs, linW: h.lin.w, linB: h.lin.b, ogrW: h.ogr.w, ogrB: h.ogr.b };
  const icinde = h.xs >= EKSEN_P.xMin && h.xs <= EKSEN_P.xMax;
  const steps: Step[] = [
    { id: 'gunler', duration: 800, patch: gunYamasi(h.d, true) },
    { id: 'dogru', duration: 900, patch: { 'cizgi-lin': { w: h.lin.w, b: h.lin.b, renk: 'soluk', etiket: 'dogru' } } },
    {
      id: 'sigmoid',
      duration: 1000,
      patch: { 'cizgi-lin': { opacity: 0.2, etiket: '' }, 'egri-model': { sigmoid: 1, w: h.w, b: h.b, renk: 'murekkep' } },
    },
    {
      id: 'olasilik',
      duration: 900,
      patch: {
        'parca-q': { x0: h.qx, y0: 0, x: h.qx, y: h.p, renk: 'soluk' },
        'nokta-q': { x: h.qx, y: h.p, renk: 'pirinc', etiket: 'p', yer: h.p > 0.85 ? 'alt' : 'ust' },
      },
    },
    { id: 'esik', duration: 800, patch: { 'parca-esik': { x0: EKSEN_P.xMin, y0: h.esik, x: EKSEN_P.xMax, y: h.esik, renk: 'rota' } } },
    {
      id: icinde ? 'sinir' : 'sinir-yok',
      duration: 900,
      patch: icinde ? { 'parca-sinir': { x0: h.xs, y0: 0, x: h.xs, y: 1, renk: 'rota', kesik: 0, kalin: 1 } } : {},
    },
    {
      id: 'ogrenilen',
      duration: 1000,
      patch: { 'parca-q': null, 'nokta-q': null, 'egri-ogr': { sigmoid: 1, w: h.ogr.w, b: h.ogr.b, renk: 'gol' } },
    },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

// Yeni günün sıcaklığı yatayda kayar; nokta eğrinin üstünde kalır.
const qAleti: Alet = {
  id: 'q',
  girdiler: ['qx'],
  yon: 'x',
  yer: (g, f) => (f['nokta-q'] ? { x: g['qx'] ?? 25, y: hesapla(g).p } : null),
  tasi: (n) => ({ qx: n.x }),
};
// Eşik çizgisi dikeyde çekilir.
const esikAleti: Alet = {
  id: 'esik',
  girdiler: ['esik'],
  yon: 'y',
  yer: (g, f) => (f['parca-esik'] ? { x: EKSEN_P.xMin + 2, y: g['esik'] ?? 0.5 } : null),
  tasi: (n) => ({ esik: n.y }),
};

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'lojistik-regresyon',
  sira: 1,
  sahne: { tur: 'veri', veri: EKSEN_P },
  onKosul: ['ornekten-ogrenmek/dogrusal-regresyon', 'matematik/olasilik'],
  ilgili: ['siniflandirma/ikili-capraz-entropi', 'siniflandirma/roc', 'sinir-agi/aktivasyon'],
  girdiler: [
    { id: 'w', min: 0.05, max: 3, adim: 0.05, varsayilan: 0.3 },
    { id: 'b', min: -60, max: 10, adim: 0.1, varsayilan: -6.6 },
    { id: 'esik', min: 0.1, max: 0.9, adim: 0.05, varsayilan: 0.5 },
    { id: 'qx', min: SINIR2.xMin, max: SINIR2.xMax, adim: 0.5, varsayilan: 25 },
    ...gunGirdileri(false),
  ],
  aletler: [...sigmoidAletleri('egri-model'), qAleti, esikAleti, ...gunAletleri(true)],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.p, h.sinif, h.xs, h.ogr.w, h.ogr.b];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'def sigmoid(z):',
        '    return 1 / (1 + math.exp(-z))',
        '',
        'w, b = {w}, {b}',
        'x = {qx}',
        'p = sigmoid(w * x + b)',
        'tukenir = p >= {esik}',
        'print(p, tukenir)',
      ],
      isaret: { gunler: [6], dogru: [6], sigmoid: [3, 4], olasilik: [7, 8], esik: [9], sinir: [9], 'sinir-yok': [9], ogrenilen: [6], ozet: [8, 9, 10] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.linear_model import \\',
        '    LogisticRegression',
        '',
        'model = LogisticRegression()',
        'model.fit(X, y)',
        'p = model.predict_proba([[{qx}]])',
        'print(p[0, 1])',
      ],
      isaret: { gunler: [5], dogru: [4], sigmoid: [4], olasilik: [6], esik: [7], sinir: [7], 'sinir-yok': [7], ogrenilen: [4, 5], ozet: [5, 6, 7] },
    },
  },
});
