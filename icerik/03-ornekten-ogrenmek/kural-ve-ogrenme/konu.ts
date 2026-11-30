import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Alet, type Uretim } from '@/lib/konu.ts';
import { EKSEN, enKucukKareler, mae, noktaAletleri, veriGirdileri, veriOf } from '@/lib/veri.ts';

// Dondurmacının elle yazdığı kural: sıcaklık eşiğin altındaysa alt, değilse üst sayıda dondurma.
export const kural = (t: number, esik: number, alt: number, ust: number) => (t < esik ? alt : ust);
const SOL = 4;
const SAG = 35;

export function hesapla(g: Readonly<Record<string, number>>) {
  const { x, y } = veriOf(g);
  const [esik, alt, ust, yeni] = [g['esik'] ?? 21, g['alt'] ?? 28, g['ust'] ?? 47, g['yeni'] ?? 27];
  const k = (t: number) => kural(t, esik, alt, ust);
  const { w, b } = enKucukKareler(x, y);
  return { x, y, esik, alt, ust, yeni, w, b, k, kuralOrt: mae(x, y, k), cizgiOrt: mae(x, y, (t) => w * t + b) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const f = (t: number) => h.w * t + h.b;
  const noktalar: StatePatch = Object.fromEntries(h.x.map((a, i) => [`nokta-${i}`, { x: a, y: h.y[i] ?? 0 }]));
  const hatalar = (tahmin: (t: number) => number, renk: string): StatePatch =>
    Object.fromEntries(h.x.map((a, i) => [`parca-e${i}`, { x0: a, y0: h.y[i] ?? 0, x: a, y: tahmin(a), renk }]));
  const kuralCizimi = (opacity: number): StatePatch => ({
    'parca-alt': { x0: SOL, y0: h.alt, x: h.esik, y: h.alt, renk: 'pirinc', kesik: 0, kalin: 1, opacity },
    'parca-ust': { x0: h.esik, y0: h.ust, x: SAG, y: h.ust, renk: 'pirinc', kesik: 0, kalin: 1, opacity },
    'parca-esik': { x0: h.esik, y0: h.alt, x: h.esik, y: h.ust, renk: 'pirinc', opacity },
  });
  const deger = { esik: h.esik, w: h.w, b: h.b, tahmin: f(h.yeni) };
  const hesap = { alt: h.alt, ust: h.ust, kuralOrt: h.kuralOrt, cizgiOrt: h.cizgiOrt, yeni: h.yeni, kuralTahmin: h.k(h.yeni) };
  const steps: Step[] = [
    { id: 'kural', duration: 700, patch: kuralCizimi(1) },
    { id: 'gunler', duration: 700, patch: noktalar },
    { id: 'hata', duration: 800, patch: hatalar(h.k, 'pirinc') },
    { id: 'ogren', duration: 1000, patch: { ...kuralCizimi(0.25), ...Object.fromEntries(h.x.map((_, i) => [`parca-e${i}`, null])), 'cizgi-model': { w: h.w, b: h.b, renk: 'rota', etiket: 'model' } } },
    { id: 'cizgi-hata', duration: 800, patch: hatalar(f, 'rota') },
    {
      id: 'tahmin',
      duration: 900,
      patch: {
        ...Object.fromEntries(h.x.map((_, i) => [`parca-e${i}`, null])),
        'parca-yeni': { x0: h.yeni, y0: 0, x: h.yeni, y: Math.max(f(h.yeni), h.k(h.yeni)), renk: 'soluk' },
        'nokta-kural': { x: h.yeni, y: h.k(h.yeni), renk: 'pirinc', bos: 1 },
        'nokta-yeni': { x: h.yeni, y: f(h.yeni), renk: 'rota' },
      },
    },
    { id: 'degisir', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  const uyari = h.kuralOrt <= h.cizgiOrt ? 'kural-iyi' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

// Kuralın eşiği yatayda, iki sayısı dikeyde çekilir; yarının sıcaklığı da yatayda kaydırılır.
const kuralAletleri: readonly Alet[] = [
  {
    id: 'esik',
    girdiler: ['esik'],
    yon: 'x',
    yer: (g, f) => (f['parca-esik'] ? { x: g['esik'] ?? 21, y: ((g['alt'] ?? 28) + (g['ust'] ?? 47)) / 2 } : null),
    tasi: (n) => ({ esik: n.x }),
  },
  { id: 'alt', girdiler: ['alt'], yon: 'y', yer: (g, f) => (f['parca-alt'] ? { x: (SOL + (g['esik'] ?? 21)) / 2, y: g['alt'] ?? 28 } : null), tasi: (n) => ({ alt: n.y }) },
  { id: 'ust', girdiler: ['ust'], yon: 'y', yer: (g, f) => (f['parca-ust'] ? { x: ((g['esik'] ?? 21) + SAG) / 2, y: g['ust'] ?? 47 } : null), tasi: (n) => ({ ust: n.y }) },
  {
    id: 'yeni',
    girdiler: ['yeni'],
    yon: 'x',
    yer: (g, f) => {
      const e = f['nokta-yeni'];
      return typeof e?.['x'] === 'number' && typeof e['y'] === 'number' && e['x'] === (g['yeni'] ?? 27) ? { x: e['x'], y: Math.min(EKSEN.yMax, Math.max(EKSEN.yMin, e['y'])) } : null;
    },
    tasi: (n) => ({ yeni: n.x }),
  },
];

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'kural-ve-ogrenme',
  sira: 1,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['arama/ajan'],
  ilgili: ['ornekten-ogrenmek/veri', 'ornekten-ogrenmek/dogrusal-regresyon'],
  girdiler: [
    { id: 'esik', min: 14, max: 30, adim: 1, varsayilan: 21 },
    { id: 'alt', min: 10, max: 60, adim: 1, varsayilan: 28 },
    { id: 'ust', min: 10, max: 64, adim: 1, varsayilan: 47 },
    { id: 'yeni', min: 8, max: 34, adim: 1, varsayilan: 27 },
    ...veriGirdileri(),
  ],
  aletler: [...kuralAletleri, ...noktaAletleri],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.w, h.b, h.kuralOrt, h.cizgiOrt, h.k(h.yeni), h.w * h.yeni + h.b];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def kural(t):',
        '    if t < {esik:t}:',
        '        return {alt:t}',
        '    return {ust:t}',
        '',
        'x = [{x0:t}, {x1:t}, {x2:t}, {x3:t}, {x4:t}, {x5:t}, {x6:t}, {x7:t}]',
        'y = [{y0:t}, {y1:t}, {y2:t}, {y3:t}, {y4:t}, {y5:t}, {y6:t}, {y7:t}]',
        'n = len(x)',
        'xo = sum(x) / n',
        'yo = sum(y) / n',
        'pay = sum((a - xo) * (b - yo)',
        '          for a, b in zip(x, y))',
        'payda = sum((a - xo) ** 2 for a in x)',
        'w = pay / payda',
        'b = yo - w * xo',
        'print(kural({yeni:t}), w * {yeni:t} + b)',
      ],
      isaret: {
        kural: [1, 2, 3, 4],
        gunler: [6, 7],
        hata: [1, 2, 3, 4, 6, 7],
        ogren: [8, 9, 10, 11, 12, 13, 14, 15],
        'cizgi-hata': [14, 15],
        tahmin: [16],
        degisir: [6, 7, 11, 12, 13, 14, 15],
        ozet: [14, 15, 16],
      },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'import numpy as np',
        'from sklearn.linear_model import \\',
        '    LinearRegression',
        '',
        'x = np.array([{x0:t}, {x1:t}, {x2:t}, {x3:t},',
        '              {x4:t}, {x5:t}, {x6:t}, {x7:t}])',
        'y = np.array([{y0:t}, {y1:t}, {y2:t}, {y3:t},',
        '              {y4:t}, {y5:t}, {y6:t}, {y7:t}])',
        'kural = np.where(x < {esik:t}, {alt:t}, {ust:t})',
        'model = LinearRegression()',
        'model.fit(x.reshape(-1, 1), y)',
        'print(model.coef_, model.intercept_)',
        'print(model.predict([[{yeni:t}]]))',
      ],
      isaret: {
        kural: [9],
        gunler: [5, 6, 7, 8],
        hata: [9],
        ogren: [10, 11, 12],
        'cizgi-hata': [11, 12],
        tahmin: [13],
        degisir: [5, 6, 7, 8, 11],
        ozet: [10, 11, 13],
      },
    },
  },
});
